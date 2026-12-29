# One known node per public TIFXYZ grid

## Protocol recorded before the run

This is a coordinate lookup test on real geometry with artificial targets. It covers the 218 selected grids in the 29 December 2026 Carbon Memory release. Each grid contributes one query, irrespective of its size. The segment and volume are given to both methods.

1. Process grids in manifest order, first by object in file order and then by segment order. Check the pinned hashes and source list with [rebuild_rows.py](../library/atlas/geo/rebuild_rows.py). Accept only the reviewed objects, segment keys and original file digests. Check the metadata and Grand exclusion before fetching TIFFs. The Paris 4, w058, G, label and annotation exclusions apply. Validate the original files against the Atlas row records.
2. Enumerate the valid full-resolution nodes in row-major order using the Atlas mask. For grid ordinal `j` starting at zero, use NumPy `Generator(PCG64([20261230, j]))` and draw one integer uniformly from `[0, valid_count)`. The original XYZ at that node is the target. Draw before checking membership in the Atlas sample. Keep every draw, including ties, edge nodes and targets already sampled. No replacement queries.
3. Search the decoded 16-bit samples of this grid for the nearest valid Atlas point using Euclidean distance. Exclude samples that decode outside the volume or into the excluded Grand range. Resolve ties by the lowest global sample index. Do not remove duplicate samples. Save the full-precision query and the winning index so another implementation can replay the lookup.
4. Send that sample and query through [verify_point.py](verify_point.py) on the original local grid. Record distances to the decoded sample, to its original TIFF node, and to the nearest full-grid node, in millimetres. Use the isotropic volume pitch. Check zero distance to the known target and compare the reported row, column and tie count with a separate scan for nodes exactly equal to the target XYZ. The expected tie winner is the first matching valid node in row-major order.
5. Report attempted and completed grids, sample membership, exact matches and strict improvements over the original sampled node. Summarize distances by median, 95th percentile using linear interpolation, and maximum. Distinguish quantization from omitted-node error. Any verification failure stops the run and must be investigated without changing targets. Keep the CSV in manifest order.

The full-grid lookup is expected to return zero distance by construction. The informative comparison is the error remaining after reading the sampled node from the original TIFFs. The test cannot establish which wrap is correct, accuracy for arbitrary off-grid targets, reading quality, speed for an operator or results outside this release.

## Results from the pinned release

All 218 queries on 218 grids across 13 volumes completed. The full search recovered each known row and column, with no ties. Six returned nodes were at a grid edge or next to an invalid node. The grids contain 46,140,571 valid nodes and 1,558,834 sample records, including repeated samples. Equal weight per grid gives a different result from drawing uniformly across all nodes.

| Distance to the target | Exact XYZ matches | Median (mm) | 95th percentile (mm) | Maximum (mm) |
| --- | ---: | ---: | ---: | ---: |
| Nearest decoded Atlas sample | 0 | 0.220544 | 1.006751 | 1.280944 |
| Original TIFF node of that sample | 56 | 0.220764 | 1.007367 | 1.280464 |
| Nearest node on the full grid | 218 | 0 | 0 | 0 |

In 56 cases, the target row and column were already in the sample. Reading the original coordinates removed the remaining rounding error. For the other 162 queries the full search returned a closer node than the original sampled node. An operator who needs an exact grid address can therefore use the sample as a starting point and verify the address on the original surface.

## Replay the test

From a trusted checkout, install the verifier requirements plus the dependencies of the pinned [source checker](../library/atlas/geo/ROWS.md). Python 3.12.10, NumPy 2.5.5 and tifffile 2026.11.26 were used for this run.

```sh
python -m pip install -r tools/requirements.txt requests Pillow
python -B tools/benchmark.py ../grid-cache --out ../replay.csv
```

By default the second command works offline with cached originals. Each directory is `<cache>/<object>/<original name>.tifxyz/`, with its four unmodified files. To populate missing files from the pinned public sources, explicitly add `--download` to that command. Check [source terms](../library/atlas/geo/coordinates.csv) first. The original grids occupy 535,067,690 bytes in total, outside the website. Of the 654 coordinate TIFFs, 498 are uncompressed strips and 156 are LZW tiles with floating-point prediction. The tool refuses to replace an existing output CSV or silently replace a modified original.

The [reference CSV](benchmark.csv) contains one row per query. Its SHA-256 with LF line endings is `c5a972fed779d97716441860d3351eab66215d8dd1aff4f973aabf98b650b874`. For cross-platform comparisons, check numeric fields numerically to allow for floating-point formatting.

- Use `object`, `volume`, `segment` and `key` together. The original folder is the final non-empty component of `key`. Pass `query_x`, `query_y`, `query_z` in that order, in level-zero volume voxels, and search only this segment.
- `sample_index` is the winning zero-based index in the object's combined arrays. `sample_row` and `sample_col` address its original grid node. `sampled_distance_mm` uses decoded coordinates. `sample_distance_mm` uses that node's original coordinates.
- Compare `nearest_row`, `nearest_col`, `nearest_x`, `nearest_y`, `nearest_z`, `distance_mm` and `tie_count` with the full-grid result. `target_row` and `target_col` identify the randomly drawn node. `target_sampled` indicates membership in the sample before refinement. `near_boundary` uses the [verifier definition](README.md). Both flags use 1 for yes and 0 for no.
