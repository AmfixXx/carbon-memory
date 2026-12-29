#!/usr/bin/env python3
"""Build or verify the 8 by 8 source-grid bounds for this Atlas release."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

import numpy as np

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parents[2] / "tools"))
from verify_point import load_grid, require

SIDE = 8
INPUTS = {
    "manifest.json": "f3cc178740e59ab2610f31e1c535303b81b298e08795860328e58240d57a6252",
    "rows.json": "f7e76ba07b5019ae72a5514db4dd2d390d8aec0988757a520967a692ab308c9b",
}


def pinned(name):
    raw = (HERE / name).read_bytes().replace(b"\r\n", b"\n")
    require(sha256(raw).hexdigest() == INPUTS[name], f"Wrong Atlas edition: {name}")
    return json.loads(raw)


def bounds(grid, valid):
    """Emit occupied blocks in row-major order. Include partial edges."""
    height, width = valid.shape
    row_starts = np.arange(0, height, SIDE)
    col_starts = np.arange(0, width, SIDE)

    def reduce_blocks(op, values):
        by_row = op.reduceat(values, row_starts, axis=0)
        return op.reduceat(by_row, col_starts, axis=1)

    occupied = reduce_blocks(np.logical_or, valid)
    count = int(occupied.sum())
    boxes = np.empty((count, 6), dtype="<u2")
    for axis in range(3):
        data = grid[:, :, axis]
        lo = reduce_blocks(np.minimum, np.where(valid, data, np.inf))[occupied]
        hi = reduce_blocks(np.maximum, np.where(valid, data, -np.inf))[occupied]
        require(np.all((lo >= 0) & (lo <= hi) & (hi <= 65535)), "Unsafe uint16 bounds")
        boxes[:, axis] = np.floor(lo)
        boxes[:, axis + 3] = np.ceil(hi)

    # Independently map each valid source position into the compact output.
    # Check the final integer bounds, after conversion to the on-disk type.
    lookup = np.full(occupied.shape, -1, dtype=np.int64)
    lookup[occupied] = np.arange(count)
    hits = np.zeros(count, dtype=np.int64)
    for start in range(0, height, 32):
        r, c = np.nonzero(valid[start:start + 32])
        r += start
        index = lookup[r // SIDE, c // SIDE]
        require(np.all(index >= 0), "Valid node omitted from index")
        selected = boxes[index]
        xyz = grid[r, c]
        require(np.all((selected[:, :3] <= xyz) & (xyz <= selected[:, 3:])),
                "Source node outside packed box")
        np.add.at(hits, index, 1)
    require(np.all((hits >= 1) & (hits <= SIDE * SIDE)), "Invalid occupancy")
    require(hits.sum() == valid.sum(), "Source node count mismatch")
    return boxes


def build(root):
    manifest, rows = pinned("manifest.json"), pinned("rows.json")
    maps = {key: obj["map"] for key, obj in manifest.items() if "map" in obj}
    require(rows.keys() == maps.keys(), "Object mismatch")
    counts, files = {}, {}
    total = 0
    for obj, refs in rows.items():
        volume = maps[obj]
        shape = np.array(volume["shape"], dtype=np.int64)
        require(len(refs) == len(volume["segments"]), "Segment count mismatch")
        offsets, parts = [], []
        for seg, ref in zip(volume["segments"], refs):
            require(ref and seg["folder"] == ref["folder"], "Segment order mismatch")
            folder = root / obj / Path(seg["key"]).name
            # Verify all four digests and the same mask as the point verifier.
            grid, valid = load_grid(folder, ref, shape)
            boxes = bounds(grid, valid)
            total += int(valid.sum())
            offsets.append(len(boxes))
            parts.append(boxes.tobytes())
            del grid, valid, boxes
        counts[obj] = offsets
        files[obj + ".box"] = b"".join(parts)
        print(f"{obj}: {len(refs)} segments, {sum(offsets)} boxes", flush=True)
    require(total == 46_140_571 and sum(map(len, counts.values())) == 218,
            "Incomplete source set")
    files["boxes.json"] = json.dumps(counts, separators=(",", ":"), sort_keys=True).encode() + b"\n"
    print(f"Checked {total} source nodes in {sum(map(sum, counts.values()))} boxes")
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("grids", type=Path, help="directory with <object>/<name>.tifxyz folders")
    parser.add_argument("--out", type=Path, help="create files here, otherwise compare to this package")
    args = parser.parse_args()
    files = build(args.grids)
    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
        require(not any((args.out / key).exists() for key in files), "Output already exists")
    for name, data in files.items():
        if args.out:
            with (args.out / name).open("xb") as stream:
                stream.write(data)
        else:
            actual = (HERE / name).read_bytes()
            if name == "boxes.json":
                actual = actual.replace(b"\r\n", b"\n")
            require(actual == data, f"Index mismatch: {name}")
        print(sha256(data).hexdigest(), name)


if __name__ == "__main__":
    main()
