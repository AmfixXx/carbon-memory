"""Offline checks. All data, including Atlas records, are synthetic."""
import csv
import hashlib
import io
import json
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest

import numpy as np
import tifffile

import verify_point as cli


class PointTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="cli4-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.geo = self.root / "geo"
        self.geo.mkdir()
        self.folder = self.root / "demo-on-123-10um.tifxyz"
        self.folder.mkdir()
        self.grid = np.array([
            [[-1, -1, -1], [6, 8, 24], [0, 0, 0], [100, 8, 24]],
            [[np.nan, 3, 5], [21, 12, 14], [12.125, 10, 22], [15, 8, 24]],
            [[2, 8, 24], [9, 8, 24], [25, 30, 55], [81, 8, 24]],
        ], dtype=np.float32)
        # 81 lies inside the volume but beyond bbox + 1. Negative, NaN,
        # all-zero and at-volume-end nodes are also intentionally invalid.
        self.meta = {"type": "seg", "format": "tifxyz", "bbox": [[0, 0, 0], [79, 45, 80]],
                     "scale": [0.05, 0.05], "uuid": "output_tifxyz"}
        self.point = dict(schema=cli.POINT_SCHEMA, object="PHercDemo", volume="123",
                          shape_xyz=[100, 120, 150], voxel_um=10, segment="demo",
                          key=f"PHercDemo/segments/demo/mesh/{self.folder.name}/",
                          width=4, height=3, sample_index=1, row=1, col=2,
                          query_xyz=[9, 8, 25])
        self.populate()

    def populate(self, orientation=1, grand=False, valid=7, transpose=False):
        p = self.point
        (self.folder / "meta.json").write_text(json.dumps(self.meta), encoding="utf-8")
        for i, axis in enumerate("xyz"):
            data = self.grid[:, :, i]
            tifffile.imwrite(self.folder / (axis + ".tif"), data.T if transpose else data,
                             extratags=[(274, "H", 1, orientation, False)])
        p["sha256"] = {name: hashlib.sha256((self.folder / filename).read_bytes()).hexdigest()
                       for name, filename in cli.FILES.items()}
        ref = dict(folder="demo", width=4, height=3, valid=valid, grand=grand, sha256=p["sha256"])
        segments = [{"folder": "previous", "count": 1},
                    {"folder": "demo", "count": 1, "key": p["key"]}]
        atlas = dict(shape=p["shape_xyz"], um=10, vol="123", segments=segments)
        (self.geo / "manifest.json").write_text(json.dumps({"PHercDemo": {"map": atlas}}))
        (self.geo / "rows.json").write_text(json.dumps({"PHercDemo": [{}, ref]}))
        code = np.rint(self.grid[1, 2] / np.array(p["shape_xyz"]) * 65535).astype(int).tolist()
        self.write_codes(code)
        (self.geo / "PHercDemo.uv").write_bytes(b"\0" * 4 + struct.pack("<HH", 2, 1))

    def write_codes(self, code):
        self.point["xyz_u16"] = code
        self.point["xyz"] = [q * s / 65535 for q, s in zip(code, self.point["shape_xyz"])]
        (self.geo / "PHercDemo.xyz").write_bytes(b"\0" * 6 + struct.pack("<HHH", *code))

    def check(self, **edits):
        return cli.verify(dict(self.point, **edits), self.folder, self.geo)

    def invoke(self, fmt):
        path = self.root / "export.json"
        path.write_text(json.dumps(self.point))
        return subprocess.run([sys.executable, "-B", cli.__file__, str(path), str(self.folder),
                               "--geo", str(self.geo), "--format", fmt],
                              text=True, capture_output=True, check=False)

    def test_refine_to_unsampled_node_and_report_units(self):
        report = self.check(sources={"x": "unused"}, projection="xy", link="unused",
                            zarr="unused", prediction_volume="unused", ignored_extra_field="ok")
        self.assertNotIn("unused", report.values())
        self.assertEqual((report["nearest_row"], report["nearest_col"]), (2, 1))
        self.assertAlmostEqual(report["distance_mm"], .01)
        self.assertGreater(report["sample_distance_mm"], report["distance_mm"])
        self.assertEqual(report["sample_x"], 12.125)
        self.assertEqual(report["invalid_nodes"], 5)
        self.assertTrue(report["grid_edge"])
        self.assertLessEqual(report["quantization_error_mm"], report["quantization_bound_mm"])

    def test_holes_tie_and_extrapolation(self):
        tie = self.check(query_xyz=[7.5, 8, 24])
        self.assertEqual(tie["tie_count"], 2)
        self.assertEqual(tie["nearest_row"], 0)
        anchor = self.check(query_xyz=[12.125, 10, 22])
        self.assertFalse(anchor["grid_edge"])
        self.assertTrue(anchor["next_to_invalid"])
        self.assertEqual(anchor["distance_mm"], 0)
        outside = self.check(query_xyz=[81, 8, 24])
        self.assertEqual(outside["nearest_x"], 21)

    def test_tie_across_search_blocks(self):
        mask = np.zeros((1, 131073), dtype=bool)
        mask[0, [0, -1]] = True
        grid = np.ones((*mask.shape, 3))
        self.assertEqual(cli.nearest_node(grid, mask, np.ones(3)), (0, 0, 0., 2))

    def test_invalid_export_fields(self):
        for edits in [dict(volume="999"), dict(shape_xyz=[120, 100, 150]), dict(voxel_um=9),
                      dict(segment="other"), dict(key="other/path"), dict(object="PHercParis4"),
                      dict(segment="test-w058"), dict(segment="G5"), dict(object="../bad"),
                      dict(width=3), dict(height=4), dict(row=True), dict(row=3),
                      dict(col=-1), dict(row=2, col=1), dict(sample_index=0),
                      dict(xyz=[0, 0, 0]), dict(xyz_u16=[0, 0, 0]), dict(query_xyz=[0, 0, 150]),
                      dict(query_xyz=[1, 2, np.nan]), dict(query_xyz=[0, 1, -1]),
                      dict(sha256=dict(self.point["sha256"], x="0" * 64))]:
            with self.subTest(edits=edits), self.assertRaises(ValueError):
                self.check(**edits)
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            cli.read_json(b'{"row": 1, "row": 2}')

    def test_original_folder_and_byte_changes(self):
        with self.assertRaisesRegex(ValueError, "folder"):
            cli.verify(self.point, self.root / "renamed.tifxyz", self.geo)
        for file in cli.FILES.values():
            path = self.folder / file
            raw = path.read_bytes()
            path.write_bytes(raw + b"bad")
            with self.subTest(file=file), self.assertRaisesRegex(ValueError, "SHA-256"):
                self.check()
            path.write_bytes(raw)

    def test_consistent_but_incorrect_atlas(self):
        self.write_codes([28238, 39955, 65535])
        with self.assertRaisesRegex(ValueError, "sample outside volume"):
            self.check()
        self.populate()
        self.write_codes(self.point["xyz_u16"][::-1])
        with self.assertRaisesRegex(ValueError, "quantization"):
            self.check()
        (self.geo / "PHercDemo.xyz").write_bytes(b"bad")
        with self.assertRaisesRegex(ValueError, "length"):
            self.check()

    def test_wrong_grid_conventions(self):
        self.populate(orientation=4)
        with self.assertRaisesRegex(ValueError, "orientation"):
            self.check()
        self.populate(transpose=True)
        with self.assertRaisesRegex(ValueError, "floating-point"):
            self.check()

    def test_empty_or_invalid_grid(self):
        self.grid[1, 2, :] = 0
        self.populate(valid=6)
        with self.assertRaisesRegex(ValueError, "invalid source node"):
            self.check()
        self.grid.fill(0)
        self.populate(valid=0)
        with self.assertRaisesRegex(ValueError, "No valid"):
            self.check()

    def test_grand_boundaries(self):
        self.populate(grand=True)
        with self.assertRaisesRegex(ValueError, "Query in excluded"):
            self.check()
        with self.assertRaisesRegex(ValueError, "Query in excluded"):
            self.check(query_xyz=[1, 2, 50])
        with self.assertRaisesRegex(ValueError, "Sample in excluded"):
            self.check(query_xyz=[1, 2, 90])
        self.grid[1, 2, 2] = 60
        self.populate(grand=True)
        with self.assertRaisesRegex(ValueError, "Metadata intersects"):
            self.check(query_xyz=[1, 2, 90])
        self.meta["bbox"] = [[0, 0, 51], [79, 45, 149]]
        self.populate(grand=True, valid=2)
        self.assertEqual(self.check(query_xyz=[12.125, 10, 60])["distance_mm"], 0)

    def test_cli_json_csv_and_failure(self):
        output = self.invoke("json")
        self.assertEqual(output.returncode, 0, output.stderr)
        report = json.loads(output.stdout)
        output = self.invoke("csv")
        self.assertEqual(output.returncode, 0, output.stderr)
        rows = list(csv.DictReader(io.StringIO(output.stdout)))
        self.assertEqual(len(rows), 1)
        self.assertEqual(set(report), set(rows[0]))
        self.assertEqual(float(rows[0]["distance_mm"]), report["distance_mm"])
        del self.point["sha256"]["meta"]
        output = self.invoke("csv")
        self.assertEqual(output.returncode, 2)
        self.assertEqual(output.stdout, "")
        self.assertEqual(json.loads(output.stderr)["status"], "error")


if __name__ == "__main__":
    unittest.main()
