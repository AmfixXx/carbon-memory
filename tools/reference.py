#!/usr/bin/env python3
"""Offline exhaustive reference for Carbon Memory point search across segments."""
import argparse
from collections import Counter
import csv
import io
import json
import math
from pathlib import Path
import sys

import numpy as np
from scipy.spatial.distance import cdist

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "library" / "atlas" / "geo"))
import rebuild_rows as source  # noqa: E402

BENCHMARK_SHA = "c5a972fed779d97716441860d3351eab66215d8dd1aff4f973aabf98b650b874"
SEED = 20261231
BLOCK = 16384
require = source.require


def queries(rows, shape, um, grand):
    """Emit every known node and one offset in a safe part of its volume."""
    lower = np.zeros(3)
    if grand:
        lower[2] = shape[2] / 3
    targets, adjusted = [], 0
    for j, entry in rows:
        center = np.array([float(entry["query_" + a]) for a in "xyz"])
        require(np.all(center >= lower) and np.all(center < shape)
                and (not grand or center[2] > lower[2]), "Invalid original query")
        rng = np.random.Generator(np.random.PCG64([SEED, j]))
        direction = rng.standard_normal(3)
        direction /= np.linalg.norm(direction)
        step = 250.0 * np.cbrt(rng.random()) / um  # voxels
        reflect = (center == lower) & (direction < 0)
        direction[reflect] *= -1
        limit = min(((hi if delta > 0 else lo) - x) / delta
                    for x, delta, hi, lo in zip(center, direction, shape, lower) if delta)
        adjusted += int(bool(reflect.any()) or step >= limit)
        other = center + direction * (limit / 2 if step >= limit else step)
        require(np.all(other >= lower) and np.all(other < shape)
                and (not grand or other[2] > lower[2])
                and 0 < math.dist(center, other) * um / 1000 <= .25, "Invalid offset query")
        targets.extend((center, other))
    return np.array(targets, dtype=np.float64), adjusted


def minima(targets, indices, points):
    """Visit every (target, candidate) pair. Keep the first ID among ties."""
    require(len(indices) > 0, "Empty candidate set")
    count = len(targets)
    best = np.full(count, np.inf)
    winner = np.full(count, -1, dtype=np.int64)
    ties = np.zeros(count, dtype=np.int64)
    positions = np.zeros((count, 3), dtype=np.float64)
    for start in range(0, len(indices), BLOCK):
        ids = indices[start:start + BLOCK]
        coords = np.ascontiguousarray(points(ids), dtype=np.float64)
        squared = cdist(targets, coords, metric="sqeuclidean")
        local = squared.argmin(axis=1)
        values = squared[np.arange(count), local]
        multiplicity = np.count_nonzero(squared == values[:, None], axis=1)
        better = values < best
        ties[better] = 0
        ties += multiplicity * (values <= best)
        best[better] = values[better]
        winner[better] = ids[local[better]]
        positions[better] = coords[local[better]]
        del squared
    require(np.isfinite(best).all() and (winner >= 0).all(), "Invalid distance")
    return best, winner, positions, ties


def read_grid(cache, obj, shape, seg, ref):
    """Only local, pinned originals. Build the mask independently of verify_point."""
    folder = cache / obj / seg["key"].split("/")[-2]
    grand = obj in source.GRAND
    require(ref["folder"] == seg["folder"] and ref["grand"] == grand, "Grid identity mismatch")

    def raw(name, filename, limit):
        path = folder / filename
        require(path.stat().st_size <= limit, f"Oversized file: {path}")
        data = path.read_bytes()
        require(source.sha(data) == ref["sha256"][name], f"Wrong SHA-256: {path}")
        return data

    if grand:
        require(source.GRAND_META_SHA.get(ref["folder"]) == ref["sha256"]["meta"],
                "Unreviewed Grand metadata")
    meta = json.loads(raw("meta", "meta.json", 10000))
    box = np.array(meta["bbox"], dtype=np.float64)
    require(meta["format"] == "tifxyz" and meta["type"] == "seg"
            and box.shape == (2, 3) and np.isfinite(box).all() and (box[1] > box[0]).all(),
            "Invalid bounding box")
    require(not grand or box[0, 2] > shape[2] / 3, "Excluded Z in metadata")
    planes = []
    for axis in "xyz":
        plane = source.read_plane(raw(axis, axis + ".tif", source.MAX_BYTES))
        require(plane.shape == (ref["height"], ref["width"]), "Wrong grid dimensions")
        planes.append(plane.ravel(order="C"))
    x, y, z = planes
    nonzero = (x > 0) | (y > 0) | (z > 0)
    if grand:
        require(not np.any(nonzero & (z >= 0) & (z <= shape[2] / 3)), "Excluded Grand Z")
    valid = nonzero
    for a, v in enumerate(planes):
        valid &= np.isfinite(v) & (v >= 0) & (v < shape[a])
        valid &= (v >= box[0, a] - 1) & (v <= box[1, a] + 1)
    ids = np.flatnonzero(valid)
    require(len(ids) == ref["valid"], "Valid node count mismatch")
    return ids, planes


def search_object(cache, obj, jobs, refs, rows):
    atlas = jobs[0][0]
    shape = np.array(atlas["shape"], dtype=np.float64)
    um = atlas["um"]
    grand = obj in source.GRAND
    q, adjusted = queries(rows, shape, um, grand)
    require(len(jobs) == len(refs) == len(rows), "Segment count mismatch")
    codes = np.frombuffer(b"".join(job[2] for job in jobs), "<u2").reshape(-1, 3)
    decoded = codes.astype(np.float64) * shape / 65535
    safe = np.all(decoded < shape, axis=1)
    if grand:
        safe &= decoded[:, 2] > shape[2] / 3
    d_sample, sample_ids, _, _ = minima(q, np.flatnonzero(safe), lambda ix: decoded[ix])
    ends = np.cumsum([job[1]["count"] for job in jobs])
    selected = np.searchsorted(ends, sample_ids, side="right")

    results = []
    for (_, seg, _), ref in zip(jobs, refs):
        indices, planes = read_grid(cache, obj, shape, seg, ref)
        results.append(minima(q, indices, lambda ix: np.column_stack([v[ix] for v in planes])))
        del indices, planes
    distances = np.stack([r[0] for r in results])
    winners = distances.argmin(axis=0)
    best = distances[winners, np.arange(len(q))]
    multiplicities = np.stack([r[3] for r in results])
    ties = np.sum(multiplicities * (distances == best), axis=0)
    require(np.all(best[::2] == 0), "Original target missing from full grid search")

    def address(i, segment):
        row, col = divmod(int(results[segment][1][i]), refs[segment]["width"])
        return row, col, results[segment][2][i]

    records = []
    for i, query in enumerate(q):
        j, source_row = rows[i // 2]
        slot, pick = int(winners[i]), int(selected[i])
        segment = jobs[slot][1]
        r, c, xyz = address(i, slot)
        rr, rc, refined = address(i, pick)
        distance = math.sqrt(best[i]) * um / 1000
        restricted = math.sqrt(distances[pick, i]) * um / 1000
        require(restricted >= distance and ties[i] >= 1, "Invalid reference result")
        offset = math.dist(query, q[i - i % 2]) * um / 1000
        require(distance <= offset + 1e-12, "Nearest node farther away than the origin")
        records.append(dict(
            case_index=2*j + i % 2, benchmark_index=j, kind="offset" if i % 2 else "node",
            object=obj, volume=atlas["vol"], source_segment=source_row["segment"],
            query_x=query[0], query_y=query[1], query_z=query[2], offset_mm=offset,
            segment_index=slot, segment=segment["folder"], key=segment["key"],
            nearest_row=r, nearest_col=c, nearest_x=xyz[0], nearest_y=xyz[1], nearest_z=xyz[2],
            distance_mm=distance, tie_count=ties[i], sample_index=sample_ids[i],
            sample_segment_index=pick, sample_segment=jobs[pick][1]["folder"],
            sampled_distance_mm=math.sqrt(d_sample[i]) * um / 1000,
            refined_row=rr, refined_col=rc, refined_x=refined[0], refined_y=refined[1],
            refined_z=refined[2], refined_distance_mm=restricted, loss_mm=restricted - distance,
            same_segment=int(slot == pick), same_node=int((slot, r, c) == (pick, rr, rc))))
    return records, adjusted


def describe(rows):
    for kind in ("node", "offset", "all"):
        group = [r for r in rows if kind == "all" or r["kind"] == kind]
        losses = [r["loss_mm"] for r in group]
        positive = [loss for loss in losses if loss > 0]
        counts = Counter({k: sum(r[k] for r in group) for k in ("same_segment", "same_node")})
        print(kind, len(group), dict(counts), "positive losses", len(positive),
              "ties", sum(r["tie_count"] > 1 for r in group), "zero-loss disagreements",
              sum(not r["same_node"] and not r["loss_mm"] for r in group),
              "loss median/p95/max", np.percentile(losses, [50, 95, 100], method="linear").tolist(),
              file=sys.stderr)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, help="directory with the original TIFXYZ grids")
    parser.add_argument("--out", type=Path, help="new CSV file (default stdout)")
    args = parser.parse_args()
    require(args.out is None or not args.out.exists(), "Use a new output file")
    benchmark = (HERE / "benchmark.csv").read_bytes().replace(b"\r\n", b"\n")
    require(source.sha(benchmark) == BENCHMARK_SHA, "Unexpected benchmark input")
    cases = list(csv.DictReader(io.StringIO(benchmark.decode("utf-8"))))
    plans = source.inputs()
    refs = json.loads(source.read_input("rows.json", source.ROWS_SHA, True))
    require(len(cases) == sum(map(len, plans.values())) == 218, "Unexpected benchmark length")
    output, changes = [], 0
    for obj, jobs in plans.items():
        rows = [(j, row) for j, row in enumerate(cases) if row["object"] == obj]
        require([row["key"] for _, row in rows] == [job[1]["key"] for job in jobs],
                "Mismatched benchmark input")
        records, adjustments = search_object(args.cache, obj, jobs, refs[obj], rows)
        output.extend(records)
        changes += adjustments
        print(obj, len(records), "queries completed", file=sys.stderr, flush=True)
    require([r["case_index"] for r in output] == list(range(436)), "Incomplete output")
    print("Safety adjustments", changes, file=sys.stderr)
    describe(output)
    handle = args.out.open("x", encoding="utf-8", newline="") if args.out else sys.stdout
    try:
        writer = csv.DictWriter(handle, fieldnames=list(output[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(output)
    finally:
        if args.out:
            handle.close()


if __name__ == "__main__":
    main()
