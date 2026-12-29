"""Run with python -B validation/test_audit.py. Uses only release files and RAM."""
from collections import Counter
from struct import pack, unpack_from
import unittest
from unittest.mock import patch

import audit


class Edition(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with patch("socket.socket.connect", side_effect=AssertionError("network call")):
            cls.rows, cls.hashes = audit.audit()

    def test_committed_results(self):
        for name, result in audit.outputs(self.rows, self.hashes).items():
            self.assertTrue((audit.HERE / name).read_text(encoding="utf-8") == result, name)

    def test_nonoverlapping_denominators(self):
        self.assertEqual(len(self.rows), 330)
        self.assertEqual(Counter(r["result"] for r in self.rows), {
            "mesh_only": 1, "preview_only": 94, "neither": 18,
            "different_volumes": 90, "same_volume": 127})
        self.assertEqual(sum(bool(r["preview_source"]) for r in self.rows), 311)
        self.assertEqual(sum(bool(r["preview_local"]) for r in self.rows), 230)
        self.assertEqual(sum(bool(r["mesh_metadata"]) for r in self.rows), 218)
        self.assertEqual(len({r["object"] for r in self.rows if r["samples"]}), 13)

    def test_two_rules_and_scan_ids(self):
        paired = [r for r in self.rows if r["by_folder"] == "accept"]
        self.assertEqual(len(paired), 217)
        self.assertTrue(all(r["preview_local"] and r["mesh_metadata"] for r in paired))
        self.assertEqual(sum(r["by_volume"] == "accept" for r in paired), 127)
        different = [r for r in paired if r["by_volume"] == "reject"]
        self.assertEqual(Counter(r["object"] for r in different), {
            "PHerc0139": 37, "PHerc0500P2": 46, "PHerc0814": 7})
        self.assertTrue(all(r["mesh_scan"] != r["preview_scan"] for r in different))
        self.assertTrue(all(r["mesh_um"] != r["preview_um"] for r in different))
        self.assertTrue(all(r["by_volume"] == "skip" for r in self.rows
                            if r["by_folder"] == "skip"))

    def test_no_pherc_suffix_folding(self):
        for obj, volume, expected in (("PHerc0343", "20250521140437", 1),
                                     ("PHerc0343P", "20250521134555", 8)):
            rows = [r for r in self.rows if r["object"] == obj]
            self.assertEqual(len(rows), expected)
            self.assertEqual({r["mesh_volume"] for r in rows}, {volume})
            self.assertEqual({r["preview_volume"] for r in rows}, {volume})
            self.assertTrue(all(r["mesh_metadata"].startswith(audit.AWS + obj + "/") for r in rows))

    def test_exact_tutorial_and_atlas_variants(self):
        row, = [r for r in self.rows if r["object"] == "PHerc0139"
                and r["folder"] == "20260317000000-w035_2026031718"]
        self.assertTrue(row["mesh_metadata"].endswith("-9.362um-t2.tifxyz/meta.json"))
        self.assertEqual((row["mesh_volume"], row["preview_volume"]),
                         ("20250728140407", "20260102150214"))
        ref = audit.REFERENCE
        self.assertEqual(ref["tutorial_mesh"]["url"],
                         row["mesh_metadata"].replace("-t2.tifxyz/", ".tifxyz/"))
        self.assertEqual(audit.classify(row["mesh_volume"], ref["volume"]), "same_volume")
        self.assertNotEqual(ref["tutorial_mesh"]["scale"], ref["atlas_mesh"]["scale"])

    def test_global_point_counts_and_boundary(self):
        self.assertEqual(sum(r["samples"] or 0 for r in self.rows), 1558834)
        self.assertEqual(sum(r["repeat_uv"] or 0 for r in self.rows), 9077)
        boundary, = [r for r in self.rows if r["boundary_codes"]]
        self.assertEqual((boundary["object"], boundary["boundary_indices"]),
                         ("PHerc1667", "48749"))
        self.assertEqual(audit.sample_bounds(65535, 37076)[1], 37076)
        self.assertGreater(audit.sample_bounds(65535, 37076)[0], 37075)

    def test_reference_offsets_independent_of_ui(self):
        for obj, index, col, row, xyz in [
                ("PHerc0139", 144925, 137, 139, (39267, 40152, 16997)),
                ("PHerc1667", 190125, 69, 320, (27956, 36613, 34880)),
                ("PHerc1667", 48749, 454, 565, (28238, 39955, 65535))]:
            uv_data = (audit.GEO / (obj + ".uv")).read_bytes()
            xyz_data = (audit.GEO / (obj + ".xyz")).read_bytes()
            self.assertEqual(unpack_from("<HH", uv_data, 4*index), (col, row))
            self.assertEqual(unpack_from("<HHH", xyz_data, 6*index), xyz)
            segment, = [r for r in self.rows if r["object"] == obj and r["samples"]
                        and r["sample_start"] <= index < r["sample_start"] + r["samples"]]
            self.assertIn(("w035" if obj == "PHerc0139" else "w031" if index == 48749 else "w011"),
                          segment["folder"])


class NegativeControls(unittest.TestCase):
    def test_source_mismatch_ambiguous_volume_and_duplicate_key(self):
        folder = "20250902171202--2_b2"
        name = "PHerc0343P-20250902171202-8.64um-volume-20250521134555-ds8.jpg"
        url = audit.AWS + f"PHerc0343P/segments/{folder}/ink-detection/downsampled/{name}"
        segment = ["20250902171202", "-2_b2", folder, "thumb.webp", url]
        with self.assertRaises(ValueError):
            audit.preview_id("PHerc0343", segment)
        with self.assertRaises(ValueError):
            audit.preview_id("PHerc0343P", segment[:-1] + [url+"-volume-20250521134555-x"])
        with self.assertRaises(ValueError):
            audit.unique([segment, segment], lambda s: s[2])

    def test_malformed_catalog(self):
        with self.assertRaises(ValueError):
            audit.read_catalog('window.ARCHIWUM={"cards":[]}; doSomething()')

    def test_invalid_point_inputs(self):
        normal = {"height": 2, "width": 4, "valid": 4, "grand": False}
        first, second = pack("<HH", 3, 0), pack("<HH", 0, 1)
        p, q = pack("<HHH", 1, 2, 33000), pack("<HHH", 9, 8, 32000)
        self.assertEqual(audit.check_points(first*2, p*2, normal, 2, "repeat"), (1, []))
        for uv, xyz in [
                (first, p+q), (first+second, p), (second+first, p+q),
                (first+first, p+q), (first+pack("<HH", 4, 0), p+q),
                (first+pack("<HH", 0, 2), p+q), (first+second, p+bytes(6))]:
            with self.subTest(uv=uv, xyz=xyz), self.assertRaises(ValueError):
                audit.check_points(uv, xyz, normal, 2, "malformed")
        with self.assertRaises(ValueError):
            audit.check_points(first, pack("<HHH", 1, 2, 21845),
                               dict(normal, grand=True), 1, "excluded boundary")


if __name__ == "__main__":
    unittest.main(verbosity=2)
