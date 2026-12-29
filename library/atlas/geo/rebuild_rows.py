#!/usr/bin/env python3
"""Reproduce the atlas' zero-based TIFXYZ [column, row] lookup tables.

Use python rebuild_rows.py --help. See ROWS.md for the pinned data edition,
output layout, licensing, costs and independent verification instructions.
"""
import argparse
import concurrent.futures
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import sys
import threading
import time

import numpy as np
from PIL import Image
import requests
import tifffile


HERE = Path(__file__).resolve().parent
BASE = "https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/"
SEED = 20261229
MAX_BYTES = 25_000_000  # Per coordinate TIFF.
MAX_NODES = 6_250_000
GRAND = {"PHerc0211", "PHerc0800", "PHerc1447"}
PRIORITY = ("PHerc1667", "PHerc0139", "PHerc0172", "PHerc0814")
EXCLUDED = re.compile(r"w\d*[-_]*0?58(?:\D|$)|(?:^|[-_])g\d+|label|annot", re.I)
LOCAL = threading.local()

# This tool may only replay these exact atlas inputs. Text hashes use LF.
MANIFEST_SHA = "f3cc178740e59ab2610f31e1c535303b81b298e08795860328e58240d57a6252"
CSV_SHA = "53ceb0c173d5dde917dfee632d6f938edd955872320907c729bbf17a2420ed64"
XYZ_SHA = {
    "PHerc0009B": "3c1edef068de47a2ab0f20eccf3b5ba85ff5ed4d2716e19f8c26855367c2a676",
    "PHerc0139": "240ca9018763843ae58c098940b614cb514637ad75853a2b39f42a6f18259cda",
    "PHerc0172": "f096ed1b956232cc4ff422a03d7165a254387ac91bc515e79a793e7f1a3e3be0",
    "PHerc0211": "983dd0dd88761c2833539f6a408bbe274c318360cdfff3c57cd20851f08c5f58",
    "PHerc0306B": "1171123fc1f53d4dc6b6e2410e9956a1de9c85634aac22dccec55c3294c76c73",
    "PHerc0343": "fe847b01498c2168c6164eaa78c4cf3d74128e45d955679bf543c5725ee567d5",
    "PHerc0343P": "1256d1597164dc46c6d211af714ad30f32ab283cf383e7ac76ca9db921283433",
    "PHerc0500P2": "90b16238f9b48a6164bb1878ab1d9ba9fa20e4ac764d0475859561863bffc7e7",
    "PHerc0800": "47d7d790a6540a8a30df2fe8afceb895e01304656969421a4b481e26a14ddf4b",
    "PHerc0814": "498ed2161328ae744216349dfd51e93bb59a251a67ec99b5b7dfc24af5d9be5c",
    "PHerc0841": "269957436b8a8735f67576af7ab965d8db7f7c544e473ef381e5917c3a4dec30",
    "PHerc1447": "f019f212a0d4547e021f47cadee0367be2bc1435a1b2fc3a78b3896394d26e9e",
    "PHerc1667": "067af85d594834105ce30f4a8136a7660afbdea959277e0660f4a48ba952ef22"
}
ROWS_SHA = "f7e76ba07b5019ae72a5514db4dd2d390d8aec0988757a520967a692ab308c9b"
UV_SHA = {
    "PHerc0009B": "fe4a25ac7f241a5124ef4655db48e539d5e9abfbc45f17e6c44cf31855d0691f",
    "PHerc0139": "806fd521380f2d2e862ebbad065c33ff874388c345b5f123c3899f1c72b87f51",
    "PHerc0172": "d80eb1ce9bcd9b153f4a3aec5573652b5b59beebf79a1056c6bf989c6663bc9f",
    "PHerc0211": "fabc15871166def487da03197aa4a32ea0de9cecf3613d82f8a92a4331ba4eee",
    "PHerc0306B": "5df44fa04c7f41f7f2445972143ccdee107ba4110d201206561bbcd565f8bdef",
    "PHerc0343": "9d82ddc9610a88f1cb79c02721ab8b27e5bab7ddadb13c5f6e256c9c743480bb",
    "PHerc0343P": "77e1a6bcbc820e0fcb113d659acc7fe96f0dd5bb9436f829cfe66d82524aa2f9",
    "PHerc0500P2": "ffcb0569601f78acb15e1ae2b3cf74e0a6bca976f18420ccd51e5241aa61c993",
    "PHerc0800": "f698d2e04028d5e84340cf0d2c46e69bc5dece249e41331cc95f8dff6365a0fd",
    "PHerc0814": "9a8c379ebe09aa8b4cda5e10c3d07efdd0409666b8faa124276cad5bc40636e5",
    "PHerc0841": "6715367f524cf1bc7de3bd59cdbee53775764c1a7601e04c2e6c6fe4ec71c38d",
    "PHerc1447": "2d8d7fabd55945d0fa7208d3e1a28daa43e4a76b36a2ed7927d360c990ae3b2d",
    "PHerc1667": "37d8f690a80aa0052669e625e1aa40a0cac0ecda5bb434bb3fc74bb709142fc7"
}
# Require the reviewed bounding boxes before requesting a Grand coordinate TIFF.
GRAND_META_SHA = {
    "20261028201525-crop1711-lines123-v9": "226a79efac5de59e45f21eba9488d70d98ca58881c05a6e64a6f7a104468ac20",
    "20251029010146-auto_grown_20251029010146642": "ebdbef59fd5dd1dbe581b06e1cb8dc918ef5a544fe24fa446be078a3802f5dbd",
    "20251028213516-auto_grown_20251028213516907": "fd8b3e2e2cd4241a58044af00bd802734159e4188d5613b8e5339483d7c63e61",
    "20251028220042-auto_grown_20251028220042762": "a11639703aaa4d0ff24f8331b4a84ea95f923ae81e19f886c0d6de8177427309",
    "20251028220955-auto_grown_20251028220955262": "1dd2bafe483b52ec1fc9c5317b4b1b61fdd6022288b78eec762a74dfbc514fb5",
    "20251028222030-auto_grown_20251028222030940": "f7c101ec939bc37cc888e3c4990e85cac4fbfebeba51b2c18b0ded523b1138ef",
    "20251028225813-auto_grown_20251028225813045": "09580efea0064ad67c8a7fa272c55e9bde069cc613ff11ffeb11b0597e978f66",
    "20260928183145-w062": "d95bd4a59525ad55ac15bcf0203723645a075b4aaf5c988af0644e6852f04338",
    "20250502183138-auto_grown_20250502162038685": "ccef2b007701fa79ebb82b66e9b37cbd41d3db46af0b22b6139bb55367b367b1",
    "20250702235910-auto_grown_20250702235910292": "d19882afbecf635fd378e8b3f44dc3c167a48f19c3309febc855e1a999810e28",
    "20260928183144-w060": "0d3fae14ff9bd548556f4cd014dc66c5b2703aa62b39f49ffc76825b35f01fbb",
    "20250502182142-auto_grown_20250502161324419": "fbe5c5bb6b9fb21cc9428efd4d01022c7c98766cbfd5d6d166784db30ff191b2",
    "20250502205333-auto_grown_20250502181030065": "50e9e645e53319f36605c8b2ca23db55edbffe9739d8cac95c832a6a8f6a385c"
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read_input(name, digest, text=False):
    data = (HERE / name).read_bytes()
    if text:
        data = data.replace(b"\r\n", b"\n")
    require(sha(data) == digest, f"Unexpected input hash: {name}")
    return data


def inputs():
    manifest = json.loads(read_input("manifest.json", MANIFEST_SHA, True))
    maps = {key: obj["map"] for key, obj in manifest.items() if "map" in obj}
    require(maps.keys() == XYZ_SHA.keys(), "Unexpected objects in manifest")
    raw = read_input("coordinates.csv", CSV_SHA, True)
    source = list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
    require(len(source) == sum(len(m["segments"]) for m in maps.values()),
            "Unexpected CSV length")
    plans = {}
    for key, grid in maps.items():
        data = read_input(key + ".xyz", XYZ_SHA[key])
        rows = [r for r in source if r["object"] == key]
        require(key != "PHercParis4" and len(rows) == len(grid["segments"]),
                f"Invalid object or segment count: {key}")
        offset = 0
        plans[key] = []
        for source_row, segment in zip(rows, grid["segments"]):
            folder, count = segment["folder"], segment["count"]
            require(not EXCLUDED.search(folder), "Excluded segment")
            require(source_row["segment"] == folder
                    and int(source_row["vertices_sampled"]) == count > 0
                    and grid["vol"] == source_row["volume"]
                    and float(grid["um"]) == float(source_row["voxel_um"])
                    and grid["shape"] == [int(source_row[a + "_size"]) for a in "xyz"],
                    f"Source mismatch: {key}/{folder}")
            path = segment["key"]
            require(path.startswith(f"{key}/segments/{folder}/mesh/")
                    and path.endswith(".tifxyz/") and ".." not in path, "Unexpected path")
            for name in ("meta", "x", "y", "z"):
                filename = "meta.json" if name == "meta" else name + ".tif"
                field = "metadata" if name == "meta" else name + "_tiff"
                require(BASE + path + filename == source_row[field], "URL mismatch")
            end = offset + 6 * count
            plans[key].append((grid, segment, data[offset:end]))
            volume_url = source_row["volume_metadata"]
            require(volume_url.startswith(BASE + key + "/volumes/" + grid["vol"] + "-")
                    and volume_url.endswith(".zarr/0/.zarray"), "Unexpected volume URL")
            segment["zarr"] = volume_url.removesuffix("/0/.zarray")
            offset = end
        require(offset == len(data), "Invalid XYZ length")
    return plans


def fetch(url, limit):
    if not hasattr(LOCAL, "session"):
        LOCAL.session = requests.Session()
    for attempt in range(2):
        try:
            with LOCAL.session.get(url, timeout=(10, 30), stream=True,
                                   allow_redirects=False) as response:
                response.raise_for_status()
                require(response.status_code == 200, "Unexpected response")
                length = int(response.headers.get("Content-Length", 0))
                require(length <= limit, "Oversized response")
                buf = bytearray()
                for chunk in response.iter_content(128 * 1024):
                    require(len(buf) + len(chunk) <= limit, "Exceeded byte limit")
                    buf.extend(chunk)
                require(not length or len(buf) == length, "Truncated response")
                return bytes(buf)
        except requests.RequestException:
            if attempt:
                raise
            time.sleep(0.5)


def read_plane(raw):
    with tifffile.TiffFile(io.BytesIO(raw)) as tif:
        page = tif.pages[0]
        require(len(tif.pages) == 1 and len(page.shape) == 2
                and page.dtype.kind == "f" and page.dtype.itemsize == 4,
                "Expected one floating-point TIFF plane")
        height, width = page.shape
        require(0 < max(height, width) <= 65535 and 0 < height * width <= MAX_NODES,
                "Unsupported TIFF dimensions")
        require(page.tags.valueof("Orientation", 1) == 1, "Unsupported TIFF orientation")
        try:
            values = page.asarray(maxworkers=1)
        except ValueError:
            with Image.open(io.BytesIO(raw)) as img:
                values = np.asarray(img)
    require(values.shape == (height, width) and values.dtype.kind == "f",
            "Incorrect decoded plane")
    return values


def encode(planes, shape, box, grand, count, expected):
    """Repeat the atlas mask and stratified draw, then compare every byte."""
    height, width = planes[0].shape
    require(all(p.shape == (height, width) for p in planes), "Unequal plane shapes")
    x, y, z = [p.ravel(order="C") for p in planes]
    if grand:
        require(not np.any((z >= 0) & (z < shape[2] / 3) & ((x > 0) | (y > 0) | (z > 0))),
                "Excluded low-Z third in atlas")
    mask = (x > 0) | (y > 0) | (z > 0)
    for i, values in enumerate((x, y, z)):
        mask &= (values >= 0) & (values < shape[i])
        mask &= (values >= box[0, i] - 1) & (values <= box[1, i] + 1)
    valid = np.flatnonzero(mask)
    require(0 < count <= len(valid), "Insufficient valid nodes")
    rng = np.random.Generator(np.random.PCG64(SEED))
    offsets = ((np.arange(count) + rng.random(count)) * len(valid) / count).astype(np.int64)
    selected = valid[offsets]
    # Adjacent fractional strata can select the same node. Keep duplicates.
    require(np.all(np.diff(selected) >= 0), "Unordered indices")
    points = np.column_stack([a[selected] for a in (x, y, z)])
    payload = np.round(points / shape * 65535).astype("<u2").tobytes()
    require(payload == expected, "XYZ bytes differ from the atlas sample")
    rows, cols = np.divmod(selected, width)
    uv = np.column_stack([cols, rows]).astype("<u2").tobytes()
    return uv, len(valid)


def rebuild(key, job, reference):
    grid, segment, expected = job
    folder = segment["folder"]
    url = BASE + segment["key"]
    raw = fetch(url + "meta.json", 10_000)
    digests = {"meta": sha(raw)}
    if reference:
        require(digests["meta"] == reference["sha256"]["meta"], "Metadata hash changed")
    grand = key in GRAND
    if grand:
        require(GRAND_META_SHA.get(folder) == digests["meta"], "Unreviewed Grand metadata")
    meta = json.loads(raw)
    require(meta["format"] == "tifxyz" and meta["type"] == "seg", "Unsupported metadata")
    shape = np.array(grid["shape"], dtype=np.int64)
    box = np.array(meta["bbox"], dtype=np.float64)
    require(box.shape == (2, 3) and np.isfinite(box).all() and (box[1] > box[0]).all(),
            "Invalid bounding box")
    require(not grand or box[0, 2] > shape[2] / 3, "Excluded Z in bounding box")
    planes = []
    for axis in "xyz":
        raw = fetch(url + axis + ".tif", MAX_BYTES)
        digests[axis] = sha(raw)
        if reference:
            require(digests[axis] == reference["sha256"][axis], f"Changed {axis}.tif")
        planes.append(read_plane(raw))
    uv, valid = encode(planes, shape, box, grand, segment["count"], expected)
    height, width = planes[0].shape
    result = dict(folder=folder, width=width, height=height, valid=valid, grand=grand,
                  zarr=segment["zarr"], sha256=digests)
    require(reference is None or result == reference, "Reference row mismatch")
    return uv, result


def save(path, data):
    with path.open("xb") as handle:
        handle.write(data)
    print(sha(data), path.name, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--out", type=Path, help="rebuild into new files only")
    mode.add_argument("--check", action="store_true", help="check this package offline")
    parser.add_argument("--object", choices=sorted(XYZ_SHA), action="append",
                        help="repeat to select objects; defaults to all")
    parser.add_argument("--workers", type=int, default=5, choices=range(1, 7))
    args = parser.parse_args()
    plans = inputs()
    order = list(dict.fromkeys(args.object or [*PRIORITY, *plans]))
    ref_path = HERE / "rows.json"
    reference = {}
    if ref_path.exists() or args.check:
        reference = json.loads(read_input("rows.json", ROWS_SHA, True))
    if args.check:
        for key in order:
            data = read_input(key + ".uv", UV_SHA[key])
            print(sha(data), key + ".uv")
        print(ROWS_SHA, "rows.json")
        print(f"Verified package hashes for {len(order)} objects offline.")
        return 0
    args.out.mkdir(parents=True, exist_ok=True)
    for name in ["rows.json"] + [k + ".uv" for k in order]:
        require(not (args.out / name).exists(), f"Output exists: {name}")
    total = failures = 0
    results = {}
    with concurrent.futures.ThreadPoolExecutor(args.workers) as pool:
        for key in order:
            jobs = plans[key]
            refs = reference[key] if reference else [None] * len(jobs)
            require(len(refs) == len(jobs), f"Invalid reference length: {key}")
            pending = [pool.submit(rebuild, key, job, ref) for job, ref in zip(jobs, refs)]
            data = bytearray()
            rows = []
            for job, future in zip(jobs, pending):
                try:
                    uv, result = future.result()
                except Exception as exc:
                    failures += 1
                    uv = b"\xff" * (job[1]["count"] * 4)
                    result = None
                    print("REJECT", key, job[1]["folder"], repr(exc), file=sys.stderr, flush=True)
                data.extend(uv)
                rows.append(result)
                total += 1
            require(len(data) == 4 * sum(j[1]["count"] for j in jobs), "Unexpected UV length")
            if all(rows):
                require(sha(data) == UV_SHA[key], f"Rebuilt UV digest differs: {key}")
            results[key] = rows
            print(f"{key}: {sum(r is not None for r in rows)}/{len(rows)} segments verified",
                  flush=True)
            save(args.out / (key + ".uv"), data)
    encoded = json.dumps(results, sort_keys=True, separators=(",", ":")).encode("ascii") + b"\n"
    if not failures and results.keys() == plans.keys():
        require(sha(encoded) == ROWS_SHA, "Rebuilt row digest differs")
    save(args.out / "rows.json", encoded)
    print(f"{total - failures}/{total} verified, {failures} rejected")
    return int(failures > 0)


if __name__ == "__main__":
    sys.exit(main())
