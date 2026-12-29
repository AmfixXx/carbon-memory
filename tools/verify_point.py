#!/usr/bin/env python3
"""Verify a Carbon Memory sample and locate a query on its original TIFXYZ grid."""
import argparse
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import re
import struct
import sys

try:
    import numpy as np
    import tifffile
except ImportError as exc:
    raise SystemExit(f"{exc}. Install the packages in tools/requirements.txt.") from exc

DEFAULT_GEO = Path(__file__).resolve().parents[1] / "library" / "atlas" / "geo"
POINT_SCHEMA = "carbon-memory/point-v1"
REPORT_SCHEMA = "carbon-memory/verified-point-v1"
FILES = {"meta": "meta.json", "x": "x.tif", "y": "y.tif", "z": "z.tif"}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def unique_pairs(items):
    result = {}
    for key, value in items:
        require(key not in result, f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def read_json(raw):
    result = json.loads(raw, object_pairs_hook=unique_pairs)
    require(isinstance(result, dict), "Expected a JSON object")
    return result


def number(value):
    return type(value) in (float, int) and math.isfinite(value)


def integer(value, name, minimum=0):
    require(type(value) is int and value >= minimum, f"Invalid {name}")
    return value


def triple(value, name, integers=False):
    require(isinstance(value, list) and len(value) == 3 and all(
        type(x) is int if integers else number(x) for x in value
    ), f"Expected three finite {name} values")
    return np.array(value, dtype=np.int64 if integers else np.float64)


def sample_file(path, fmt, total, index):
    with path.open("rb") as stream:
        stride = struct.calcsize(fmt)
        require(stream.seek(0, 2) == total * stride, f"Unexpected length of {path.name}")
        stream.seek(stride * index)
        return struct.unpack(fmt, stream.read(stride))


def check_atlas(point, folder, geo):
    """Match the export against a trusted, same-release Atlas data directory."""
    require(point["schema"] == POINT_SCHEMA, f"Expected {POINT_SCHEMA}")
    obj, seg = point["object"], point["segment"]
    require(isinstance(obj, str) and re.fullmatch(r"PHerc[A-Za-z0-9]+", obj)
            and obj.lower() != "phercparis4", "Unsupported object")
    require(isinstance(seg, str) and re.fullmatch(r"[a-zA-Z0-9_.-]+", seg)
            and not re.search(r"w\d*[-_]*0?58(?:\D|$)|(?:^|[-_])g\d+|label|annot", seg, re.I),
            "Unsupported segment")
    atlas = read_json((geo / "manifest.json").read_bytes()).get(obj, {}).get("map")
    require(atlas, "Object has no coordinates in this Atlas")
    shape = triple(point["shape_xyz"], "shape_xyz", integers=True)
    require(np.all(shape > 0) and shape.tolist() == atlas["shape"], "Wrong volume shape")
    require(point["volume"] == atlas["vol"], "Wrong volume ID")
    um = point["voxel_um"]
    require(number(um) and um > 0 and um == atlas["um"], "Wrong voxel size")
    segments = atlas["segments"]
    refs = read_json((geo / "rows.json").read_bytes())[obj]
    require(len(refs) == len(segments), "Inconsistent Atlas segment tables")
    matches = [i for i, record in enumerate(segments) if record["folder"] == seg]
    require(len(matches) == 1, "Segment missing or ambiguous in this Atlas")
    k = matches[0]
    ref = refs[k]
    require(ref["folder"] == seg, "Atlas rows and manifest disagree")
    key = segments[k]["key"]
    require(point["key"] == key and key == f"{obj}/segments/{seg}/mesh/{folder.name}/"
            and f"-on-{atlas['vol']}-" in folder.name
            and folder.name.endswith(".tifxyz"), "Wrong source key or original folder name")
    require(isinstance(ref["grand"], bool), "Missing Grand status")
    for name in ("width", "height"):
        require(integer(point[name], name, 1) == ref[name], f"Wrong grid {name}")
    for name in FILES:
        digest = point["sha256"][name]
        require(isinstance(digest, str) and re.fullmatch(r"[0-9a-f]{64}", digest)
                and digest == ref["sha256"][name], f"Atlas SHA-256 mismatch for {FILES[name]}")

    index = integer(point["sample_index"], "sample_index")
    offsets = [r["count"] for r in segments]
    start, total = sum(offsets[:k]), sum(offsets)
    require(start <= index < start + offsets[k], "Sample index outside selected segment")
    row, col = (integer(point[name], name) for name in ("row", "col"))
    require(row < point["height"] and col < point["width"] and 65535 not in (row, col),
            "Grid index out of bounds")
    uv = sample_file(geo / (obj + ".uv"), "<HH", total, index)
    require((col, row) == uv, "Grid index disagrees with Atlas (expected col, row in .uv)")
    encoded = triple(point["xyz_u16"], "xyz_u16", integers=True)
    xyz = sample_file(geo / (obj + ".xyz"), "<HHH", total, index)
    require(encoded.tolist() == list(xyz), "xyz_u16 disagrees with Atlas")
    require(np.all(encoded < 65535), "Decoded Atlas sample outside volume")
    decoded = encoded * shape.astype(np.float64) / 65535
    exported = triple(point["xyz"], "xyz")
    require(np.allclose(decoded, exported, rtol=0, atol=1e-8), "Incorrectly decoded xyz")
    query = triple(point["query_xyz"], "query_xyz")
    require(np.all((query >= 0) & (query < shape)), "Query outside volume")
    if ref["grand"]:
        require(query[2] > shape[2] / 3, "Query in excluded Grand range")
        require(decoded[2] > shape[2] / 3, "Sample in excluded Grand range")
    return ref, shape, decoded, query


def original_bytes(folder, name, ref):
    path = folder / FILES[name]
    raw = path.read_bytes()
    require(hashlib.sha256(raw).hexdigest() == ref["sha256"][name],
            f"Local SHA-256 mismatch for {path.name}")
    return raw


def load_grid(folder, ref, shape):
    meta = read_json(original_bytes(folder, "meta", ref))
    require(meta["format"] == "tifxyz" and meta["type"] == "seg", "Not TIFXYZ segment metadata")
    lo, hi = (triple(p, "bbox") for p in meta["bbox"])
    require(np.all(hi >= lo), "Inverted bounding box")
    if ref["grand"]:
        require(lo[2] > shape[2] / 3, "Metadata intersects excluded Grand range")
    dimensions = (ref["height"], ref["width"])
    grid = np.empty((*dimensions, 3), dtype=np.float64)
    valid = np.ones(dimensions, dtype=bool)
    for i, axis in enumerate("xyz"):
        raw = original_bytes(folder, axis, ref)
        with tifffile.TiffFile(io.BytesIO(raw)) as tif:
            require(len(tif.pages) == 1, f"{axis}.tif must have one page")
            page = tif.pages[0]
            orient = page.tags.get("Orientation")
            require(orient is None or orient.value == 1, f"Unexpected orientation of {axis}.tif")
            require(page.shape == dimensions and page.dtype.kind == "f",
                    f"Expected a {dimensions[0]} × {dimensions[1]} floating-point {axis}.tif")
            try:
                grid[:, :, i] = page.asarray(maxworkers=1)
            except ValueError as exc:
                raise ValueError(f"{axis}.tif decoding failed. Check imagecodecs. {exc}") from exc
        v = grid[:, :, i]
        # Match the Atlas mask. Some source bounding boxes extend beyond the volume.
        valid &= np.isfinite(v) & (v >= 0) & (v < shape[i]) & (v >= lo[i] - 1) & (v <= hi[i] + 1)
    valid &= (grid[:, :, 0] > 0) | (grid[:, :, 1] > 0) | (grid[:, :, 2] > 0)
    if ref["grand"]:
        require(not np.any(valid & (grid[:, :, 2] <= shape[2] / 3)),
                "Grid intersects excluded Grand range")
    require(valid.any(), "No valid source nodes")
    require(np.count_nonzero(valid) == ref["valid"], "Valid node count disagrees with Atlas")
    return grid, valid


def nearest_node(grid, valid, query):
    """Use row-major order to resolve exact ties. Bound the scratch space."""
    width = grid.shape[1]
    best, pos, ties = math.inf, None, 0
    block = 131072
    xyz, mask = grid.reshape(-1, 3), valid.ravel()
    for start in range(0, len(mask), block):
        ids = np.flatnonzero(mask[start:start + block]) + start
        if not len(ids):
            continue
        delta = xyz[ids] - query
        distance2 = np.sum(delta * delta, axis=1)
        j = int(distance2.argmin())
        d = float(distance2[j])
        if d < best:
            best, pos, ties = d, int(ids[j]), 0
        if d == best:
            ties += int(np.count_nonzero(distance2 == d))
    row, col = divmod(pos, width)
    return row, col, math.sqrt(best), ties


def verify(point, folder, geo=DEFAULT_GEO):
    ref, shape, decoded, query = check_atlas(point, folder, geo)
    grid, valid = load_grid(folder, ref, shape)
    r, c = point["row"], point["col"]
    require(valid[r, c], "Atlas sample points to an invalid source node")
    anchor = grid[r, c]
    encoded = np.rint(anchor / shape * 65535).astype(np.int64)
    require(encoded.tolist() == point["xyz_u16"], "Original XYZ fails Atlas quantization check")

    row, col, distance, ties = nearest_node(grid, valid, query)
    nearest = grid[row, col]
    edge = row in (0, valid.shape[0] - 1) or col in (0, valid.shape[1] - 1)
    hole = any(0 <= y < valid.shape[0] and 0 <= x < valid.shape[1] and not valid[y, x]
               for y, x in ((row-1, col), (row+1, col), (row, col-1), (row, col+1)))
    mm = point["voxel_um"] / 1000
    result = {
        "schema": REPORT_SCHEMA, "status": "verified",
        **{key: point[key] for key in ("object", "volume", "segment", "key", "voxel_um",
                                      "width", "height", "sample_index")},
        "sample_row": r, "sample_col": c, "nearest_row": row, "nearest_col": col,
        "distance_mm": distance * mm,
        "sample_distance_mm": math.dist(anchor, query) * mm,
        "quantization_error_mm": math.dist(anchor, decoded) * mm,
        "quantization_bound_mm": math.hypot(*shape) * mm / (2 * 65535),
        "tie_count": ties, "grid_edge": edge, "next_to_invalid": hole,
        "near_boundary": edge or hole,
        "valid_nodes": ref["valid"], "invalid_nodes": valid.size - ref["valid"],
    }
    if "zarr" in ref:
        result["zarr"] = ref["zarr"]
    for prefix, vec in (("query", query), ("sample", anchor), ("nearest", nearest)):
        result.update({f"{prefix}_{axis}": float(v) for axis, v in zip("xyz", vec)})
    for i, axis in enumerate("xyz"):
        result["shape_" + axis] = int(shape[i])
        result["xyz_u16_" + axis] = int(encoded[i])
    for name, digest in ref["sha256"].items():
        if name in FILES:
            result["sha256_" + name] = digest
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("point", type=Path, help="Atlas point-v1 JSON export")
    parser.add_argument("folder", type=Path, help="original local .tifxyz directory")
    parser.add_argument("--geo", type=Path, default=DEFAULT_GEO,
                        help="trusted Atlas library/atlas/geo directory from the matching release")
    parser.add_argument("--format", choices=("json", "csv"), default="json")
    args = parser.parse_args()
    try:
        result = verify(read_json(args.point.read_bytes()), args.folder, args.geo)
    except (OSError, ValueError, TypeError, KeyError, IndexError, AttributeError,
            OverflowError, struct.error, RuntimeError) as exc:
        reason = f"Missing required field {exc}" if isinstance(exc, KeyError) else str(exc)
        print(json.dumps({"status": "error", "error": reason}), file=sys.stderr)
        return 2
    if args.format == "csv":
        writer = csv.DictWriter(sys.stdout, fieldnames=result, lineterminator="\n")
        writer.writeheader()
        writer.writerow(result)
    else:
        print(json.dumps(result, indent=2, allow_nan=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
