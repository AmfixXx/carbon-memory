# Carbon Memory · Herculaneum Scroll Atlas

[**Try the point finder**](https://carbonmemory.pl/library/?lang=en#demo) · [Browse 60 objects](https://carbonmemory.pl/library/?lang=en) · [Verify a point offline](tools/README.md) · [Reproduce the comparison](validation/SEARCH.md)

Which segment should I open to inspect a point in a CT volume? A nearby dot in a preview can belong to a different grid. Carbon Memory traces a position to a specific public TIFXYZ file, row and column. You can try it from a phone without downloading a CT volume.

**29 December 2026 edition.** The point finder covers 218 grids in 13 objects and one particular reconstruction per object. The library also brings together object records, images, published readings, scan histories and dated events. Use the language menu for English, Polish, Italian, French, German or Greek.

## Try a real example

1. Open [PHerc. 500P2](https://carbonmemory.pl/library/?lang=en#demo). The example starts at a known node, with its grid identity withheld from the search. The closest dot in the preview belongs to segment #286.
2. Select **Check all grids**. Four source grids are enough to resolve this case. The nearest node is in #565, row **92**, column **15**, at a distance of **0 mm**. The other 42 grids cannot tie or improve that result given their spatial bounds.
3. Save **point.json** for the full result, then [check the winning grid in Python](tools/README.md). A shared link reopens the search coordinates and sample. Rechecking the original files is an explicit action.

| Nearest preview sample | Original grid after the search |
| --- | --- |
| [![PHerc. 500P2 preview showing segment 286](validation/case-300-sample.png)](validation/case-300-sample.png) | [![PHerc. 500P2 result showing segment 565 at row 92, column 15](validation/case-300-grid.png)](validation/case-300-grid.png) |

### Use your own coordinates

Open [XYZ → TIFF](https://carbonmemory.pl/library/?lang=en#atlas/point/PHerc1667). Confirm the **object and exact volume ID** first. Paste a comma-separated XYZ triple into the first field or enter the values individually. Use level-zero voxels in X, Y, Z order. You can also [rotate a point cloud](https://carbonmemory.pl/library/?lang=en#atlas/model/PHerc1667/2026-12-29/xyz), choose **Pick a point** and click a visible sample. The three plots are projections of samples at all depths.

- **Search** finds nearby samples locally. The four suggestions are a shortlist. The orange segment is selected. Tap a projection to enlarge it.
- **Check this grid** looks up the original sample, then finds the closest valid node on the selected grid. Choose this when you already know the segment.
- **Check all grids** finds the nearest valid node across the indexed grids for this object. The button shows a conservative file size estimate. The browser requests original TIFXYZ files from the Vesuvius Challenge bucket only upon verification. Cancel to stop a long transfer. An incomplete search cannot certify a winner.
- **Copy node XYZ** copies the full-precision values. **point.json** stores the preview address at the top level, the verified nearest address in `full_grid.nearest` and the multi-grid search record in `index_search` if run. The offline verifier independently checks the selected grid. [Replay the multi-grid tests](validation/SEARCH.md) to check the search across grids.

Use this for reporting a segmentation issue, finding which surface to open, or reproducing a collaborator’s coordinates. For the original data, follow the TIFF and Zarr links or use the [VC Data Browser](https://scrollprize.org/data_browser). The 3D geometry is sampled. A nearest grid node alone cannot establish sheet continuity, ink, novel text or a percentage unrolled. Never transfer image pixels to the grid without a validated transform.

## How well does the lookup work?

We tested 218 real grid nodes and 218 deliberately displaced queries on the same public grids. Every query was evaluated against **every valid node** of its object. Depending on the task, even the closest full-resolution node may lie on a neighbouring sheet. These tests measure agreement with geometric search only.

| Method | Exact segment, row and column | Source grids read or budgeted | Source files by size |
| --- | ---: | ---: | ---: |
| Refine the closest sampled grid | 233 / 436 | 436 | 1.26 GB |
| Refine the closest four sampled grids | 368 / 436 | 1,720 | 5.08 GB |
| Refine the closest five sampled grids | 388 / 436 | 2,144 | 6.31 GB |
| **Search with 8 × 8 bounds** | **436 / 436** | **1,854** | **6.14 GB** |
| Exhaustive reference | 436 / 436 | 14,844 | 38.94 GB |

File sizes are sums for independent queries without cache reuse. The table excludes the index. Counting the object indexes and three JSON manifests from scratch for every query gives **7.71 GB** for bounded search. There are no measured claims about network time, human effort or accuracy on future scans. The full set of original files occupies 535 MB once. For many queries on the same objects, a local spatial index is a strong alternative. [Methods, limits and two further examples](validation/SEARCH.md) · [436 results and replay links](validation/search.csv)

## Why the exact reconstruction matters

[Inspect PHerc. 139 / w035](https://carbonmemory.pl/library/?lang=en#atlas/point/PHerc0139). The mesh and the prediction image reference different reconstructions. Even on the same reconstruction, the tutorial mesh and the Atlas variant have different scales. Of 217 segment records with comparable IDs, **90** pair a preview and a mesh from different volumes. These are valid assets for different uses. The Atlas shows both IDs and keeps illustration pixels separate. [Audit and source URLs](validation/REPORT.md) · [VC ink tutorial](https://scrollprize.org/tutorial5)

## Run locally

Serve the repository over localhost or HTTPS for the browser’s file integrity checks. From the repository root run `python -m http.server 8000 --bind 127.0.0.1` and visit [the local example](http://127.0.0.1:8000/library/?lang=en#demo). There is no build step. External checks need a connection to the public source. The offline tools require local copies.

## Check an object before opening a volume

The catalogue uses the 60 object records in the [Vesuvius Challenge Data Browser](https://scrollprize.org/data_browser). Use the official browser for source files. In Carbon Memory you can search by shelfmark, volume ID or segment ID to follow a result back to its sources.

- [Check a volume of PHerc. 1447](https://carbonmemory.pl/library/?lang=en#zbiory/20261223111419). The catalogue contains three reconstructions. The [Grand Prize and 3D Ink rules](https://scrollprize.org/prizes) list two. The marked ID is outside that list.
- [Explore announcements](https://carbonmemory.pl/library/?lang=en#odkrycia) and [the timeline](https://carbonmemory.pl/library/?lang=en#atlas/time). Each step refers to a dated source. A scan timestamp or repository revision alone cannot establish when a file became publicly available.
- [Look up a prize by scroll](https://carbonmemory.pl/library/?lang=en#nagrody). This editorial selection covers 32 awards and the calls checked on 29 December 2026. Consult the organisers for current eligibility and deadlines. A model prediction alone cannot establish a reading or a prize.

Run `node tools/check_library.cjs` to verify the catalogue joins, source dates, six-language entries and volume lists for this edition. The check runs offline. It cannot detect later changes to the rules.

## Credit and scope

Carbon Memory is an independent project by [AmfixXx](https://github.com/AmfixXx), developed with AI assistance. The underlying scans, surfaces, predictions and readings belong to their respective contributors. Please credit them directly. See the [credits for each grid](library/atlas/geo/coordinates.csv), [library sources](https://carbonmemory.pl/library/?lang=en#zrodla) and [official terms and citations](https://scrollprize.org/data).

The point index and its screenshots derive from Vesuvius Challenge CT Scans of Herculaneum Papyri (G. Angelotti et al.), including material from the Biblioteca Nazionale di Napoli and Bodleian Library, Oxford. Coordinates were sampled, quantised, indexed and projected. The derived data retain [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) terms. Other library material includes [EduceLab-Scrolls](https://doi.org/10.48550/arXiv.2304.02084) (Parsons et al., 2023, University of Kentucky). Check each source for its own conditions.

If you encounter a discrepancy, a [GitHub issue](https://github.com/AmfixXx/carbon-memory/issues) with a public object, volume ID, view link and expected result is very useful. Please keep private locations and unreleased findings out of public reports.
