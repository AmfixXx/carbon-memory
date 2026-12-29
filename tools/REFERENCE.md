# Reference search across all indexed segments of one object

## Protocol recorded before running the search

The task is to find the nearest valid grid node given an object, its volume and a level-zero XYZ query. Neither search receives the originating segment. The search universe is the 218 reviewed TIFXYZ grids in the 29 December 2026 Atlas, grouped into 13 objects. The files are already local. Check the pinned manifest, coordinates, sample arrays, row records and original file hashes before using them. Retain all source exclusions, including the low-Z cutoff used by the atlas on three Grand scrolls. No data downloads.

**Training warning.** The index includes public PHerc1447 geometry in the highest third of Z reserved for [3D Ink evaluation](https://scrollprize.org/prizes#3d-ink-detection-prize). Do not use it or these queries to train models for that prize. This benchmark uses geometric search. It trains no model.

### Queries

Use all 218 rows of [benchmark.csv](benchmark.csv) in file order. For each zero-based row index `j`, issue two queries.

1. Case `2*j` uses the original target XYZ, an actual grid node.
2. Case `2*j + 1` uses an artificial displacement within a 0.25 mm ball. Initialize NumPy `Generator(PCG64([20261231, j]))`, normalize the first three standard normal draws for an isotropic direction, then draw one uniform variate `u` and set the radius to `0.25 × cbrt(u)` mm. This samples the ball uniformly by volume. Convert the displacement to voxels using the object pitch. If a direction points outward from an exact lower boundary, reflect that component. If a step would reach or cross a volume limit or the Grand cutoff, use half the available distance along that direction. Check safety before any lookup. Report any such adjustments. Keep every case, including ties and changes of nearest segment. No redrawing or filtering by result.

### Searches and scoring

- **Reference.** For each object, evaluate squared Euclidean distances in double precision for every query and every valid full-resolution node in every indexed segment. Process one grid at a time in bounded blocks. Use the same validity criteria as the Atlas. Resolve equal squared distances by manifest segment order, then row-major order. Count all matching minima. The 218 original node queries must have zero reference distance.
- **Sample first.** Find the nearest eligible decoded Atlas sample across the same object. Skip out-of-bounds decoded samples and excluded Z values. Use the lowest global sample index for exact ties. Keep the chosen segment fixed and take its exact nearest full-resolution node from the exhaustive computation. This isolates the cost of choosing the segment from sampled points.
- **Measure.** Convert distances to millimetres using the isotropic voxel pitch. Record the reference winner, the sample-selected segment, its refined winner and the excess distance of that refined result. Report segment and node agreement, positive losses, exact ties, median, 95th percentile with linear interpolation and maximum loss separately for original nodes and displaced targets. Count zero-loss ties separately from strict losses. A failed consistency check stops the run without replacing any case.

These are synthetic geometry queries with equal weight per source grid. A nearest node is a geometric result. The test cannot determine the intended papyrus layer, establish an ink reading or estimate human effort.

## Results

The exhaustive run completed all **436 queries** and evaluated **3,805,983,192** query–node pairs. All 218 original target nodes were recovered at zero distance. The 218 displacement lengths ranged from 0.013950 to 0.248942 mm. No boundary adjustments were necessary. There were no ties for the full-search minimum and no zero-loss disagreements.

| Queries | Same segment | Same node | Positive loss | Median loss (mm) | P95 loss (mm) | Maximum loss (mm) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original nodes | 113/218 | 113/218 | 105/218 | 0 | 0.292522 | 0.481448 |
| Displaced targets | 120/218 | 120/218 | 98/218 | 0 | 0.217513 | 0.480201 |
| Combined | 233/436 | 233/436 | 203/436 | 0 | 0.273236 | 0.481448 |

Searching just the segment chosen from the samples left a positive distance penalty in 203 cases. Among those 203 cases, the median penalty was 0.105672 mm. Cases 122 and 123 show the largest losses for each query type in the [reference CSV](reference.csv).

For 110 of the 218 displaced targets the nearest valid node lay on a segment other than the one that supplied the original target. The originating segment is useful for constructing this test, but its identity cannot serve as the correct answer for an offset query. Multiple segments may also cover the same region.

As a separate cross-check, we read the original grids with the [verifier](verify_point.py), built a SciPy `cKDTree` for each valid grid and queried it with `k=1, eps=0`. We also recomputed the winning sample indices from the three squared coordinate differences. All 436 cases agreed on the sample index, reference segment and node, refined node and distances.

## Reproduce offline

Use the same [local grid directory as the benchmark](BENCHMARK.md) and a matching full checkout. The script does not retrieve any files. It reads a single grid at a time and evaluates blocks of 16,384 candidates with SciPy `cdist` using the `sqeuclidean` metric. Only the CSV is written. The reference run used Python 3.12.10, NumPy 2.5.5 and SciPy 1.18.1.

```sh
python -m pip install -r tools/requirements.txt scipy requests Pillow
python -B tools/reference.py ../grid-cache --out ../reference-replay.csv
```

Install packages before disconnecting. Use a new output file. The distributed CSV has SHA-256 `83b1037ce6c9c83bdea8c5b6120a7a20344d438e3f80b0463a8c3758a7b023d5` with LF line endings. Compare numerical values across platforms to allow for floating-point formatting.

## Replay a case in another implementation

- Give the search only `object`, `volume`, and `query_x`, `query_y`, `query_z` in level-zero XYZ voxels. Read `volume` as a string. The other fields are for tracing or checking the result.
- `case_index`, `benchmark_index`, `kind`, `source_segment` and `offset_mm` describe the test input. The [manifest](../library/atlas/geo/manifest.json) defines the segment order for each object.
- The full-search answer is `segment_index`, `segment`, `key`, `nearest_row`, `nearest_col`, `nearest_x`, `nearest_y`, `nearest_z`, `distance_mm` and `tie_count`. The latter counts all nodes at the minimum squared distance, including the winner.
- For the sample-first method, `sample_index` addresses the object's combined arrays. `sample_segment_index` and `sample_segment` identify the selected grid. `sampled_distance_mm` uses decoded coordinates. The `refined_*` columns give the full-resolution result inside that grid.
- All indices, rows and columns are zero-based. `loss_mm` equals `refined_distance_mm - distance_mm`. The flags `same_segment` and `same_node` use 1 for agreement and 0 for disagreement. Two nodes are identical only if the segment, row and column all match.
