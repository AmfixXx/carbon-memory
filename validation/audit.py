#!/usr/bin/env python3
"""Offline consistency checks for one Carbon Memory atlas edition. Python 3.10+."""
import argparse
from collections import Counter
import csv
import hashlib
import io
import json
from pathlib import Path
import re
from struct import iter_unpack
from urllib.request import build_opener, HTTPRedirectHandler

HERE = Path(__file__).resolve().parent
LIBRARY = HERE.parent / "library"
GEO = LIBRARY / "atlas" / "geo"
AWS = "https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/"
VC = "https://scrollprize.org/data_browser/"
REFERENCE = json.loads((HERE / "w035.json").read_text(encoding="utf-8"))


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def unique(rows, key):
    result = {}
    for item in rows:
        k = key(item)
        require(k not in result, f"Duplicate source key {k}")
        result[k] = item
    return result


def read_catalog(text):
    # Parse the literal only. Never run site JS or source-supplied code.
    match = re.fullmatch(r"\s*window\.ARCHIWUM\s*=\s*(\{.*\})\s*;?\s*", text, re.S)
    require(match, "Unknown catalogue format")
    return json.loads(match[1])["cards"]


def preview_id(obj, segment):
    prefix, _, folder, local, url = segment
    require(not local or url, f"Missing preview provenance {folder}")
    if not url:
        return ""
    base = f"{AWS}{obj}/segments/{folder}/ink-detection/downsampled/{obj}-{prefix}-"
    require(url.startswith(base), f"Object or segment mismatch in {url}")
    name = url[len(base):]
    ids = re.findall(r"-volume-(\d{14})(?=-)", name)
    require("/" not in name and len(ids) == 1, f"Ambiguous volume in {url}")
    return ids[0]


def classify(mesh_volume, ink_volume):
    if not mesh_volume:
        return "preview_only" if ink_volume else "neither"
    if not ink_volume:
        return "mesh_only"
    return "same_volume" if mesh_volume == ink_volume else "different_volumes"


def sample_bounds(code, size):
    """Approximate rounding envelope in voxel coordinates. Volume upper edge is open."""
    return max(0, code - 0.5) * size / 65535, min(65535, code + 0.5) * size / 65535


def check_points(uv, xyz, info, count, label):
    width, height = info["width"], info["height"]
    require(0 < width <= 65535 and 0 < height <= 65535, f"Dimensions {label}")
    require(0 < count <= info["valid"] <= width * height, f"Sample count {label}")
    require(len(uv) == 4 * count and len(xyz) == 6 * count, f"Length {label}")
    previous, last_xyz = -1, None
    repeats, upper = 0, []
    for i, ((col, row), point) in enumerate(zip(iter_unpack("<HH", uv), iter_unpack("<HHH", xyz))):
        if col >= width or row >= height:
            raise ValueError(f"{label} sample {i} outside grid")
        slot = row * width + col
        if slot < previous:
            raise ValueError(f"{label} sample {i} UV order")
        if slot == previous:
            repeats += 1
            require(point == last_xyz, f"{label} conflicting XYZ for one UV at {i}")
        if point == (0, 0, 0):
            raise ValueError(f"{label} sample {i} empty XYZ")
        if info["grand"] and point[2] <= 21845:
            raise ValueError(f"{label} sample {i} touches excluded Z third")
        # A packed code of 65535 can represent an in-bounds point rounded up.
        # Flag it for exact lookup. Never turn its decoded centre into an index.
        if 65535 in point:
            upper.append(i)
        previous, last_xyz = slot, point
    return repeats, upper


def check_mesh(obj, m, part, index, sources, grand):
    folder, key = part["folder"], part["key"]
    s = sources[obj, folder]
    volume = m["vol"]
    prefix = f"{obj}/segments/{folder}/mesh/{folder.split('-')[0]}-on-{volume}-"
    require(key.startswith(prefix) and key.endswith(".tifxyz/"), f"Wrong grid identity {key}")
    require(index["folder"] == folder and index["grand"] is grand, f"Grid order {key}")
    require(s["volume"] == volume and float(s["voxel_um"]) == m["um"], f"Volume {key}")
    require([int(s[f"{axis}_size"]) for axis in "xyz"] == m["shape"], f"Shape {key}")
    require(int(s["vertices_sampled"]) == part["count"], f"Vertex count {key}")
    require(s["source"] == VC + obj, f"Source {key}")
    for field in ("meta", "x", "y", "z"):
        file = "meta.json" if field == "meta" else field + ".tif"
        column = "metadata" if field == "meta" else field + "_tiff"
        require(s[column] == AWS + key + file, f"Source {file} {key}")
        require(re.fullmatch(r"[a-f0-9]{64}", index["sha256"][field]), f"Hash format {key}")
    require(index["zarr"].startswith(f"{AWS}{obj}/volumes/{volume}-")
            and index["zarr"] + "/0/.zarray" == s["volume_metadata"], f"Zarr path {key}")


def inspect_maps(maps, grids, cards, sources, read):
    require(set(grids) == set(maps), "Orphan grid or map")
    totals = {}
    for obj, m in maps.items():
        require(re.fullmatch(r"[A-Za-z0-9]+", obj), f"Unexpected identifier {obj}")
        uv = memoryview(read(GEO / (obj + ".uv")))
        xyz = memoryview(read(GEO / (obj + ".xyz")))
        offset = 0
        for part, grid in zip(m["segments"], grids[obj], strict=True):
            tag = (obj, part["folder"])
            require(tag not in totals, f"Repeated map segment {tag}")
            check_mesh(obj, m, part, grid, sources, cards[obj]["grand"])
            end = offset + part["count"]
            repeats, upper = check_points(uv[4*offset:4*end], xyz[6*offset:6*end],
                                          grid, part["count"], tag)
            totals[tag] = dict(sample_start=offset, samples=end - offset,
                               repeat_uv=repeats, boundary_codes=len(upper),
                               boundary_indices=" ".join(str(offset+i) for i in upper))
            offset = end
        require(offset * 4 == len(uv) and offset * 6 == len(xyz), f"Trailing bytes {obj}")
    require(totals.keys() == sources.keys(), "CSV and atlas maps cover different segments")
    return totals


def scan_index(card):
    fields = ((volume, scan[0], scan[1]) for scan in card["scans"] for volume in scan[4])
    return unique(fields, lambda entry: entry[0])


def report_rows(cards, maps, meshes, counts):
    rows = []
    for obj, card in cards.items():
        scans = scan_index(card)
        segments = unique(card["seg"], lambda s: s[2])
        for folder, seg in segments.items():
            entry = meshes.get((obj, folder), {})
            mv, pv = entry.get("volume", ""), preview_id(obj, seg)
            ms, mp = scans[mv][1:] if mv else ("", "")
            ps, pp = scans[pv][1:] if pv else ("", "")
            if mv:
                require(mp == maps[obj]["um"], f"Pitch {obj} {mv}")
            outcome = classify(mv, pv)
            pair = bool(mv and pv)
            rows.append(dict(object=obj, folder=folder, result=outcome,
                             by_folder="accept" if pair else "skip",
                             by_volume=("accept" if mv == pv else "reject") if pair else "skip",
                             mesh_volume=mv, preview_volume=pv, mesh_scan=ms, preview_scan=ps,
                             mesh_um=mp, preview_um=pp, **counts.get((obj, folder), {
                                 "sample_start": "", "samples": "", "repeat_uv": "",
                                 "boundary_codes": "", "boundary_indices": ""}),
                             catalog=VC + obj, mesh_metadata=entry.get("metadata", ""),
                             volume_metadata=entry.get("volume_metadata", ""),
                             preview_local=seg[3], preview_source=seg[4]))
    require(sum(bool(r["mesh_volume"]) for r in rows) == len(meshes), "Orphan mesh")
    return sorted(rows, key=lambda r: (r["object"], r["folder"]))


def w035(rows, maps, grids):
    obj = REFERENCE["object"]
    sample, = [r for r in rows if r["object"] == obj and r["folder"] == REFERENCE["folder"]]
    entry, = [v for v in grids[obj] if v["folder"] == sample["folder"]]
    a, b = REFERENCE["tutorial_mesh"], REFERENCE["atlas_mesh"]
    require(a["url"].replace(".tifxyz/", "-t2.tifxyz/") == b["url"] == sample["mesh_metadata"],
            "w035 variant path changed")
    require(b["sha256"] == entry["sha256"]["meta"] and a["sha256"] != b["sha256"],
            "w035 variant digest")
    require(a["scale"] != b["scale"] and a["bbox_z"] != b["bbox_z"], "w035 comparison")
    require(REFERENCE["shape_zyx"][::-1] == maps[obj]["shape"], "w035 axes")
    require(sample["volume_metadata"] == REFERENCE["volume_metadata"]
            and sample["mesh_volume"] == REFERENCE["volume"]
            and sample["preview_volume"] == "20260102150214", "w035 reconstruction")


def audit():
    hashes = {}
    def read(path):
        data = path.read_bytes()
        if path.suffix not in (".xyz", ".uv"):
            data = data.replace(b"\r\n", b"\n")
        hashes[path.relative_to(LIBRARY.parent).as_posix()] = digest(data)
        return data

    cards = unique(read_catalog(read(LIBRARY / "catalog.js").decode("utf-8-sig")), lambda d: d["id"])
    geo = json.loads(read(GEO / "manifest.json"))
    maps = {obj: m["map"] for obj, m in geo.items() if m.get("map")}
    grids = json.loads(read(GEO / "rows.json"))
    data = read(GEO / "coordinates.csv").decode("utf-8-sig")
    sources = unique(csv.DictReader(io.StringIO(data)), lambda s: (s["object"], s["segment"]))
    read(HERE / "w035.json")
    counts = inspect_maps(maps, grids, cards, sources, read)
    rows = report_rows(cards, maps, sources, counts)
    w035(rows, maps, grids)
    return rows, hashes

def outputs(rows, hashes):
    stream = io.StringIO(newline="")
    writer = csv.DictWriter(stream, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return {"segments.csv": stream.getvalue(),
            "inputs.sha256": "".join(f"{h}  {p}\n" for p, h in sorted(hashes.items()))}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def verify_metadata():
    # Fixed allowlist of three small public JSON records. No CT or TIFF requests.
    opener = build_opener(NoRedirect)
    def retrieve(url, expected):
        require(url.startswith(AWS + "PHerc0139/") and url.endswith(("/meta.json", "/0/.zarray")),
                "Unexpected metadata URL")
        with opener.open(url, timeout=15) as response:
            data = response.read(65537)
        require(len(data) <= 65536 and digest(data) == expected, f"Source bytes changed {url}")
        return json.loads(data)
    for name in ("tutorial_mesh", "atlas_mesh"):
        ref = REFERENCE[name]
        obj = retrieve(ref["url"], ref["sha256"])
        require(obj["format"] == "tifxyz" and obj["scale"] == ref["scale"]
                and [v[2] for v in obj["bbox"]] == ref["bbox_z"], name)
    shape = retrieve(REFERENCE["volume_metadata"], REFERENCE["volume_sha256"])["shape"]
    require(shape == REFERENCE["shape_zyx"], "Zarr shape changed")
    print("Three public w035 metadata records match the saved values and byte digests.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Regenerate segments.csv and inputs.sha256")
    parser.add_argument("--online", action="store_true", help="Also compare three w035 JSON sources")
    args = parser.parse_args()
    rows, hashes = audit()
    for name, content in outputs(rows, hashes).items():
        target = HERE / name
        if args.write:
            target.write_bytes(content.encode("utf-8"))
        else:
            require(target.read_text(encoding="utf-8") == content, f"Snapshot drift in {name}")
    print(f"{len(rows)} segment records", dict(Counter(r["result"] for r in rows)))
    print("Different volume IDs", dict(Counter(
        r["object"] for r in rows if r["result"] == "different_volumes")))
    for field in ("samples", "repeat_uv", "boundary_codes"):
        print(field, sum(row[field] or 0 for row in rows))
    if args.online:
        verify_metadata()


if __name__ == "__main__":
    main()
