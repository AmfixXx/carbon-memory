# Which TIFXYZ grid is nearest to this CT point?

[Open the interactive example](https://carbonmemory.pl/library/?lang=en#demo) · [Test cases](search.csv) · [Public grid sources](../library/atlas/geo/coordinates.csv)

## Scope and reference

The 29 December 2026 index covers **46,140,571 valid nodes across 218 grids in 13 objects**. Different grids can overlap. The preview has 1,558,834 entries including 9,077 repeated addresses. One entry, PHerc1667 sample 48749, decodes to the upper Z boundary after rounding. Search and export reject that entry. This edition uses one volume per object, with the original extent and voxel pitch. The [row index](../library/atlas/geo/ROWS.md) and [block bounds](../library/atlas/geo/BOXES.md) document the actual inputs.

For each grid a seeded draw supplied one real node. We also queried a point displaced within 0.25 mm of each draw. These artificial queries test a geometric operation with equal weight per grid. Neither the source grid identity nor a prediction image is required by the search. For each query a Python implementation scanned every valid node of that object, evaluating 3,805,983,192 query-node pairs in total. The reference reports the winning grid, row, column, full-precision XYZ, distance and tie count. See [protocol and results](../tools/REFERENCE.md) and the [reference CSV](../tools/reference.csv).

## Browser algorithm

1. A linear scan over the sampled XYZs finds one candidate per segment. The closest decoded sample gives an upper bound on the best original distance after adding the norm of the half-step errors for the three coordinates. All distances use the isotropic scan pitch in millimetres. The implementation converts micrometres to millimetres before comparing.
2. Each nonempty 8 × 8 grid block has a box around its valid volume positions, rounded outwards. Distance from the target to a box is a lower bound for every node inside it. The smallest box distance bounds the whole grid. Discard a grid only if this lower bound exceeds the upper bound with a numerical margin.
3. In ascending order of the remaining lower bounds, verify the SHA-256 digests of the source metadata and three original coordinate TIFFs. Decode only these pinned formats in a worker. Check the original sample, volume bounds and validity mask. Scan valid nodes and tighten the bound after every grid. An unavailable or changed required file stops the search. No partial result is labelled as a verified multi-grid winner.
4. Choose the smallest squared voxel distance, breaking ties in manifest order and then row-major order. Equal lower bounds stay eligible. The verified result includes the number of grids actually read and their size. The worker runs locally. The public storage host receives requests for the selected files. XYZ values stay in the page fragment unless you share them.

[Search planner](../library/atlas/bounds.js) · [Source checks](../library/atlas/full-grid.js) · [TIFF reader](../library/atlas/tiff.js) · [Browser UI](../library/atlas/point.js)

## Results

| Query group | Refine closest sampled grid | Bounded search | Grids read by bounded search | All available per query, summed |
| --- | ---: | ---: | ---: | ---: |
| Real nodes | 113 / 218 | 218 / 218 | 801 | 7,422 |
| Displaced | 120 / 218 | 218 / 218 | 1,053 | 7,422 |

The preview often shows a nearby grid. Even looking at the four closest sampled grids would miss 68 cases. Looking at five would miss 48. In case 204 the winning grid ranks 17th. [ranks.mjs](ranks.mjs) computes these counterfactual results from the ranking and the unique reference winner. No tested query had an exact tie. The replay also tests equal distances and distinct squared values that round to the same square root.

The bounded search read 1,854 source grids out of a possible 14,844 over 436 independent queries. The summed source sizes are 6,141,928,556 bytes versus 38,937,177,858 bytes, a reduction of 84.2%. Giving a competing method one outer box per segment **and** the correct final distance in advance leaves 10,657 boxes that could contain a match, totalling 26,992,820,619 bytes of source files. This is a calculation of candidates under that rule, not an observed run of another product.

The full method also reads the object’s XYZ, UV and box indexes and three shared JSON files. Counting those on every query adds 1,499,030,160 + 436 × 164,298 bytes. Total input is 7,712,592,644 bytes versus 38,937,177,858 bytes, or about 80.2% less. Source size alone favours the bounded search over a five-grid shortlist by a small margin. Once index costs are included, that shortlist uses fewer bytes overall and loses 48 results. Numbers exclude page assets, compression, request overhead, caching and CPU time. Loading all 535,067,690 original bytes once is attractive for repeated offline work. The benefit is for selective lookups.

## Three examples on different objects

Open a case and select **Check all grids** to reproduce it. The orange projection shows the currently selected grid. The thumbnails below are screenshots of the same application against local, hash-checked originals. The target and search coordinates are in [search.csv](search.csv).

| Case | Preview | Verified result |
| --- | --- | --- |
| [PHerc. 500P2, 300](https://carbonmemory.pl/library/?lang=en#demo) · known node | [![Segment 286](case-300-sample.png)](case-300-sample.png) | [![Segment 565, row 92, column 15, zero residual](case-300-grid.png)](case-300-grid.png) |
| [PHerc. 139, 91](https://carbonmemory.pl/library/?lang=en#atlas/point/PHerc0139/2026-12-29/v20250728140407~p154708~2703.130299521895~3994.4747690317195~4295.926697403339) · displaced | [![w034 preview](case-91-sample.png)](case-91-sample.png) | [![w033, row 129, column 284](case-91-grid.png)](case-91-grid.png) |
| [PHerc. 172, 122](https://carbonmemory.pl/library/?lang=en#atlas/point/PHerc0172/2026-12-29/v20241024131838~p178722~1441.08740234375~3752.0947265625~6270.98681640625) · largest loss for the one-grid method | [![w090 preview](case-122-sample.png)](case-122-sample.png) | [![w093, row 391, column 821](case-122-grid.png)](case-122-grid.png) |

These cases illustrate changes of segment. The tables include the unchanged cases as well. Nearest-node lookup makes no assumption that the closest node lies on the physically intended sheet. The results describe this release and this test distribution. There are no ink labels, human timing tests or independent adoption claims here.

## Reproduce

Use Node.js 22.7 or later with ES module detection, and a Python 3.11+ virtual environment. From the repository root these checks need no remote data.

```sh
python -m pip install -r tools/requirements-research.txt
python -B tools/test_verify_point.py
python -B validation/test_audit.py
python -B validation/audit.py
python -B library/atlas/geo/rebuild_rows.py --check
node validation/ranks.mjs
node validation/replay.mjs
```

For the complete replay, prepare the [local source grid directory](../tools/BENCHMARK.md). The optional first command downloads missing pinned metadata and coordinate TIFFs, about 535 MB. Keep the directory outside the site. Use fresh output filenames. No CT volume or model is required.

```sh
python -B tools/benchmark.py ../grid-cache --download --out ../benchmark-replay.csv
python -B tools/reference.py ../grid-cache --out ../reference-replay.csv
python -B library/atlas/geo/rebuild_boxes.py ../grid-cache
node validation/test_tiff.mjs ../grid-cache --all python
node validation/replay.mjs ../grid-cache
node validation/search.mjs ../grid-cache
```

Compare the two Python outputs to [benchmark.csv](../tools/benchmark.csv) and [reference.csv](../tools/reference.csv). The Node scripts check the committed cases against the JavaScript modules used in the page. The TIFF check compares decoded float32 planes to Python including invalid nodes. The multi-grid replay fails on differences in identity, coordinates, distances beyond tolerance, tie counts or sizes. It also checks the committed CSV. Use `--write` only when intentionally regenerating the search table.

See [data and attribution](../README.md#credit-and-scope). Source grids and derived data retain their source terms.
