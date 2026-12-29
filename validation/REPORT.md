# Can a segment name identify a CT reconstruction?

Carbon Memory Atlas · 29 December 2026 edition

**90 of 217 comparable segment records (41.5%) refer to different CT reconstructions in the sampled surface and the ink preview.** All 90 also have different scan IDs and voxel pitches in this catalogue. Reusing the same XYZ coordinates would require a verified mapping between frames. Different reconstructions for one surface are legitimate.

## Reproduce the comparison

Use Python 3.10 or later with the standard library. Run from the site root with the matching `library` and `validation` directories.

```sh
python -B validation/audit.py
python -B validation/test_audit.py
```

Both commands work offline and leave the input files unchanged. The script parses the JSON literal in the [catalogue](../library/catalog.js) without running JavaScript. It reads the [map manifest](../library/atlas/geo/manifest.json), [source paths](../library/atlas/geo/coordinates.csv), [grid descriptions](../library/atlas/geo/rows.json), paired UV and XYZ arrays and [w035 metadata facts](w035.json). It compares the regenerated [segment CSV](segments.csv) and [input hashes](inputs.sha256) with this edition. Hashes use LF for text and the original bytes for binary arrays. These hashes detect changes relative to the supplied edition. Use a trusted release to establish provenance.

For a separate metadata check, run `python -B validation/audit.py --online`. It also fetches the two public w035 mesh headers and one level-zero Zarr header, then checks the response hashes and selected fields. All three matched during this audit. No TIFF, CT chunk or prediction image is fetched. The tutorial is a manually checked reference. For a deliberate rebuild, `--write` replaces only `segments.csv` and `inputs.sha256`. Review differences before accepting a new edition. Tests contain fixed expectations for this one.

## Denominator and comparison

The unit is one catalogue segment folder within one exact, case-sensitive object ID. A folder may contain several mesh variants. The audit compares the single variant used for the Atlas point sample with the single preview URL recorded on the card. It makes no claim about every variant in the public bucket.

The catalogue contains 60 objects, 17 with at least one segment. The 330 segment records include 218 sampled meshes and 311 preview URLs. Of those URLs, 230 have a local preview filename in the catalogue. A filename is a reference, without a check of the underlying image. All 217 paired records include a local filename.

| Available evidence | Records | Folder rule accepts | Volume rule accepts |
| --- | ---: | ---: | ---: |
| Mesh and preview with matching volume IDs | 127 | 127 | 127 |
| Mesh and preview with different volume IDs | 90 | 90 | 0 |
| Mesh only | 1 | Skip | Skip |
| Preview URL only | 94 | Skip | Skip |
| Neither | 18 | Skip | Skip |

- **Folder rule.** Require the same object and full segment folder in both paths. This is stricter than matching a wrap label such as `w035`.
- **Volume rule.** Also require the mesh volume in the manifest, mesh path and Zarr path to equal the explicit `-volume-<ID>-` token in the preview filename. Resolve both IDs to scans through the selected object’s catalogue entry. A missing side is skipped. Duplicate keys, conflicting source paths or ambiguous preview identifiers fail the audit.
- **Meaning of accept.** A pair passes that identity check only. Neither rule establishes pixel registration. The preview ID comes from a filename, whose contents were not independently decoded. The comparison measures metadata conflicts in this release. It cannot estimate a real operator error rate, time saved, model quality or new coverage.

| Object | Comparable | Differing | Mesh volume, µm | Preview volume, µm for differing pairs |
| --- | ---: | ---: | --- | --- |
| [PHerc. 139](https://scrollprize.org/data_browser/PHerc0139) | 37 | 37 | 20250728140407, 9.362 | 20260102150214, 2.399 |
| [PHerc. 500 P2](https://scrollprize.org/data_browser/PHerc0500P2) | 46 | 46 | 20250820143440, 9.362 | 20250526151718, 2.215 |
| [PHerc. 814](https://scrollprize.org/data_browser/PHerc0814) | 19 | 7 | 20250804134230, 9.362 | 20260309142202, 2.399 |
| Ten other objects | 115 | 0 | See CSV | — |

The CSV preserves the exact public URLs, scan and volume identifiers, pixel pitches and outcomes. Keep IDs as strings when importing it. `sample_start` is the zero-based start in the object's arrays. Each segment occupies `samples` consecutive records. Empty fields denote missing evidence.

### A counterexample at the same volume

The [official ink tutorial](https://scrollprize.org/tutorial5) uses PHerc. 139 folder `20260317000000-w035_2026031718` as a worked example from the model's training set. It is suitable for testing reproducibility. It cannot demonstrate generalisation to an unread scroll.

| Source | Volume | TIFXYZ scale per axis | Z bounds from metadata |
| --- | --- | ---: | ---: |
| [Tutorial mesh](https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/PHerc0139/segments/20260317000000-w035_2026031718/mesh/20260317000000-on-20250728140407-9.362um.tifxyz/meta.json) | 20250728140407 | 0.0500000007 | 2843.08–8061.26 |
| [Atlas mesh with the -t2 suffix](https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/PHerc0139/segments/20260317000000-w035_2026031718/mesh/20260317000000-on-20250728140407-9.362um-t2.tifxyz/meta.json) | 20250728140407 | 0.0487807420 | 2825.49–8080.68 |
| [Atlas preview source](https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/PHerc0139/segments/20260317000000-w035_2026031718/ink-detection/downsampled/PHerc0139-20260317000000-2.399um-0.22m-78keV-volume-20260102150214-20260417190342-new_canon_autoresearch_recipe-tile256-stride128-ds8.jpg) | 20260102150214 | — | — |

The first two records share the [level-zero CT frame](https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/PHerc0139/volumes/20250728140407-9.362um-1.2m-113keV-masked.zarr/0/.zarray) with XYZ dimensions 6621 × 6621 × 20974. The volume rule admits both. The different scales and bounds invalidate an assumption that their row and column indices are interchangeable. Keep the full mesh key and the hashes of all four source files. A separate transform would be necessary to map preview pixels to the grid, including any resampling, orientation and crop.

### Keep the object suffix

[PHerc. 343](https://scrollprize.org/data_browser/PHerc0343) contributes one [w047–w048 mesh](https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/PHerc0343/segments/20261007213123-concat_w047-w048_R5B2_z9500-11000/mesh/20261007213123-on-20250521140437-8.64um.tifxyz/meta.json) on volume `20250521140437`. [PHerc. 343P](https://scrollprize.org/data_browser/PHerc0343P) contributes eight meshes on volume `20250521134555`, including [this grid](https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/PHerc0343P/segments/20250902171202--2_b2/mesh/20250902171202-on-20250521134555-8.64um.tifxyz/meta.json). Both have a pitch of 8.64 µm. Dropping the suffix would merge two distinct records. The negative control substitutes the wrong object ID and requires rejection.

## Offline check of every sample

All 1,558,834 records from 218 grids across 13 objects were checked for paired byte lengths, segment offsets, UV bounds, row-major ordering, repeated-node consistency and the all-zero XYZ sentinel. The script checks the protected Z boundary for the mapped objects flagged as Grand. The check covers the stored sample only. It cannot certify unsampled points or training eligibility.

- 9,077 repeated UV records within their respective segments have identical packed XYZ values to the preceding occurrence. The stratified sampler permits repeats. This leaves 1,549,757 distinct grid addresses when counted separately by segment.
- One record has a packed value of 65535. [PHerc. 1667 w031](https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/PHerc1667/segments/20251223230000-w031_2025122323_flatboi/mesh/20251223230000-on-20251217075048-2.399um-t2.tifxyz/meta.json), object index 48749, uses column 454, row 565 and codes (28238, 39955, 65535). Its decoded Z is 37076, exactly the excluded upper endpoint of the array. A source Z between approximately 37075.717 and 37076 could round to this code. Flag it and require an exact source lookup. Passing 37076 as an index or silently clamping it would misrepresent the point.
- The packed arrays alone cannot verify the original TIFF coordinates. A permutation of otherwise valid XYZ values may pass structural checks. File hashes detect drift after the audit, including changes to an in-bounds coordinate. They do not prove that the edition was correctly built.

### How to test a handoff to another tool

1. Export a point and independently match object, volume, exact TIFXYZ path, shape, grid dimensions, source hashes and global sample index. For PHerc. 1667 volume `20251217075048`, index 190125 must address column 69, row 320 in [this grid](https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/PHerc1667/segments/20260108140509-w011_20260108140509268_flatboi/mesh/20260108140509-on-20251217075048-2.399um-t2.tifxyz/meta.json) with codes (27956, 36613, 34880). A query may differ from the selected sample.
2. Use the [source verifier](../tools/README.md) with the pinned TIFFs. Read each coordinate plane at `[row, column]`. Re-encode each original coordinate with `round(value / axis_size * 65535)` and compare the integer triple. The theoretical half-step per axis is `axis_size / 131070` voxels, before floating-point tolerance.
3. In the receiving tool select that volume at level zero. Record the actual cursor coordinates returned by the tool. Use XYZ for the point and the documented array axis order for the data, commonly ZYX. Compare to the original floating-point coordinates using the receiver's documented rounding convention. For an integer-only receiver, compare to the predicted integer indices after that rounding. Inspect matching orthogonal slices at the same location.
4. Repeat with a deliberately swapped row and column, the w035 mesh substitution, a different volume and a boundary code. A silent acceptance of the wrong frame or a derived coordinate outside the volume fails the handoff test. The offline checks in this directory cover stored data and test cases. They do not claim a live transfer into VC3D.

### Sources and reuse

Source data and metadata come from the Vesuvius Challenge and the collections listed in the [coordinate credits](../library/atlas/geo/coordinates.csv). This audit groups source paths, compares identifiers and checks derived sample arrays. Follow the [VC data and citation instructions](https://scrollprize.org/data) for the applicable scan and the [CC BY-NC 4.0 terms](https://creativecommons.org/licenses/by-nc/4.0/) where applicable. EduceLab-Scrolls has additional citation requirements for its legacy data. No original TIFFs, preview images or CT volumes are redistributed in this directory.
