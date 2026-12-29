#!/usr/bin/env python3
"""Replay one deterministic known-node query on each grid of the public Atlas."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import csv
import json
from pathlib import Path
import sys

import numpy as np
import tifffile

import verify_point as cli

sys.path.insert(0, str(cli.DEFAULT_GEO))
import rebuild_rows as source  # noqa: E402

SEED = 20261230
require = cli.require


def jobs(cache):
    # Validate the entire local release and every source URL before any network I/O.
    plans = source.inputs()
    refs = json.loads(source.read_input("rows.json", source.ROWS_SHA, True))
    result = []
    for obj, plan in plans.items():
        raw = source.read_input(obj + ".uv", source.UV_SHA[obj])
        uv = np.frombuffer(raw, "<u2").reshape(-1, 2)
        require(len(plan) == len(refs[obj]), "Unexpected number of row records")
        start = 0
        for (atlas, seg, xyz), ref in zip(plan, refs[obj]):
            require(ref["folder"] == seg["folder"] and ref["grand"] == (obj in source.GRAND),
                    "Grid identity or Grand status mismatch")
            end = start + seg["count"]
            folder = cache / obj / seg["key"].split("/")[-2]
            result.append((obj, atlas, seg, ref, folder, start, xyz, uv[start:end]))
            start = end
        require(start == len(uv), "Inconsistent .uv length")
    require(len(result) == len({job[4] for job in result}) == 218, "Unexpected grid set")
    return result


def cache_grid(job, download):
    obj, atlas, seg, ref, folder, *_ = job

    def checked_file(name, limit):
        path = folder / cli.FILES[name]
        missing = not path.exists()
        if missing:
            require(download, f"Missing {path}. Supply the files or opt in with --download.")
            data = source.fetch(source.BASE + seg["key"] + path.name, limit)
        else:
            require(path.stat().st_size <= limit, f"Oversized file: {path}")
            data = path.read_bytes()
        require(source.sha(data) == ref["sha256"][name], f"SHA-256 mismatch: {path}")
        if missing:
            folder.mkdir(exist_ok=True, parents=True)
            with path.open("xb") as file:
                file.write(data)
        return data

    if obj in source.GRAND:
        require(source.GRAND_META_SHA.get(ref["folder"]) == ref["sha256"]["meta"],
                "Unreviewed Grand metadata")
    meta = json.loads(checked_file("meta", 10000))
    box = np.array(meta["bbox"], dtype=np.float64)
    require(meta["format"] == "tifxyz" and meta["type"] == "seg"
            and box.shape == (2, 3) and np.isfinite(box).all() and (box[1] > box[0]).all(),
            "Invalid metadata")
    require(not ref["grand"] or box[0, 2] > atlas["shape"][2] / 3, "Excluded Z range")
    compression = []
    for axis in "xyz":
        checked_file(axis, source.MAX_BYTES)
        with tifffile.TiffFile(folder / cli.FILES[axis]) as tif:
            page = tif.pages[0]
            require(len(tif.pages) == 1 and page.shape == (ref["height"], ref["width"])
                    and ref["height"] * ref["width"] <= source.MAX_NODES
                    and page.dtype.kind == "f" and page.dtype.itemsize == 4
                    and page.tags.valueof("Orientation", 1) == 1, "Unsupported TIFF layout")
            compression.append(page.compression.name)
    return compression


def prepare(items, download):
    with ThreadPoolExecutor(max_workers=5) as pool:
        futures = [pool.submit(cache_grid, job, download) for job in items]
        codecs = Counter()
        for i, future in enumerate(futures):
            codecs.update(future.result())
            if (i + 1) % 25 == 0 or i == len(items) - 1:
                print(f"{i + 1} grids authenticated, TIFF codecs {dict(codecs)}",
                      file=sys.stderr, flush=True)
    return [task.result() for task in futures]


def choose_target(j, folder, ref, shape):
    grid, valid = cli.load_grid(folder, ref, shape)
    if ref["grand"]:
        z = grid[:, :, 2]
        require(not np.any((z >= 0) & (z <= shape[2] / 3) & (grid > 0).any(axis=2)),
                "Excluded low-Z third in source")
    rng = np.random.Generator(np.random.PCG64([SEED, j]))
    position = int(rng.integers(0, ref["valid"]))
    row, col = divmod(int(np.flatnonzero(valid)[position]), ref["width"])
    target = grid[row, col].copy()
    # Independent exact-coordinate oracle, including duplicate XYZ locations.
    same = valid.copy()
    for i in range(3):
        same &= grid[:, :, i] == target[i]
    hits = np.flatnonzero(same)
    first = divmod(int(hits[0]), ref["width"])
    return target, row, col, first, len(hits)


def measure(j, job, compression):
    obj, atlas, seg, ref, folder, start, xyz, uv = job
    shape = np.array(atlas["shape"], dtype=np.int64)
    query, row, col, first, ties = choose_target(j, folder, ref, shape)
    codes = np.frombuffer(xyz, "<u2").reshape(-1, 3)
    decoded = codes.astype(np.float64) * shape / 65535
    safe = (decoded < shape).all(axis=1)
    if ref["grand"]:
        safe &= decoded[:, 2] > shape[2] / 3
    dist2 = ((decoded - query) ** 2).sum(axis=1)
    dist2[~safe] = np.inf
    k = int(dist2.argmin())
    require(np.isfinite(dist2[k]), f"No eligible Atlas sample: {obj}/{seg['folder']}")
    sample_col, sample_row = map(int, uv[k])
    point = dict(schema=cli.POINT_SCHEMA, object=obj, volume=atlas["vol"],
                 segment=seg["folder"], key=seg["key"], width=ref["width"], height=ref["height"],
                 shape_xyz=atlas["shape"], voxel_um=atlas["um"], sample_index=start + k,
                 row=sample_row, col=sample_col, xyz_u16=codes[k].tolist(), xyz=decoded[k].tolist(),
                 query_xyz=query.tolist(), sha256=ref["sha256"])
    report = cli.verify(point, folder)
    require(report["distance_mm"] == 0 and report["tie_count"] == ties and
            (report["nearest_row"], report["nearest_col"]) == first and
            all(report["nearest_" + a] == value for a, value in zip("xyz", query)),
            f"Full-grid lookup disagrees with known node: {obj}/{seg['folder']}")
    sampled = np.any((uv[:, 0] == col) & (uv[:, 1] == row))
    return dict(object=obj, volume=atlas["vol"], segment=seg["folder"], key=seg["key"],
                width=ref["width"], height=ref["height"], voxel_um=atlas["um"],
                valid_nodes=ref["valid"], sampled_nodes=seg["count"],
                query_x=query[0], query_y=query[1], query_z=query[2], target_row=row,
                target_col=col, target_sampled=int(sampled), sample_index=start + k,
                sample_row=sample_row, sample_col=sample_col,
                sampled_distance_mm=float(np.sqrt(dist2[k])) * atlas["um"] / 1000,
                sample_distance_mm=report["sample_distance_mm"],
                nearest_row=report["nearest_row"], nearest_col=report["nearest_col"],
                nearest_x=report["nearest_x"], nearest_y=report["nearest_y"],
                nearest_z=report["nearest_z"], distance_mm=report["distance_mm"],
                tie_count=ties, near_boundary=int(report["near_boundary"]),
                **dict(zip(("compression_x", "compression_y", "compression_z"), compression)))


def summary(rows):
    for name in ("sampled_distance_mm", "sample_distance_mm", "distance_mm"):
        values = [r[name] for r in rows]
        print(name, "exact", values.count(0), "median/p95/max",
              np.percentile(values, [50, 95, 100], method="linear").tolist(), file=sys.stderr)
    print("Grids", len(rows), "sampled targets", sum(r["target_sampled"] for r in rows),
          "strict improvements", sum(r["sample_distance_mm"] > r["distance_mm"] for r in rows),
          "ties", sum(r["tie_count"] > 1 for r in rows), file=sys.stderr)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, help="directory outside the site for original grids")
    parser.add_argument("--download", action="store_true",
                        help="fetch missing, pinned public TIFXYZ files only (about 535 MB)")
    parser.add_argument("--out", type=Path, help="write to a new CSV file instead of stdout")
    args = parser.parse_args()
    require(not args.cache.resolve().is_relative_to(cli.DEFAULT_GEO.parents[2]),
            "Keep the original grids outside the website")
    require(args.out is None or not args.out.exists(), "Use a new output file")
    items = jobs(args.cache)
    codecs = prepare(items, args.download)
    rows = []
    for j, (job, compression) in enumerate(zip(items, codecs)):
        rows.append(measure(j, job, compression))
        if len(rows) % 25 == 0:
            print(f"{len(rows)} known-node checks passed", file=sys.stderr, flush=True)
    summary(rows)
    stream = args.out.open("x", encoding="utf-8", newline="") if args.out else sys.stdout
    try:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    finally:
        if args.out:
            stream.close()


if __name__ == "__main__":
    main()
