# Verify an Atlas point on the original TIFXYZ grid

The Carbon Memory Atlas displays a sample of each segment. Use this offline tool to check a saved sample against its original TIFF files, then find the closest valid **grid node** to your target in the same segment. The report gives the row and column, the original XYZ coordinates and a distance in millimetres. You can compare that distance with the distance to the initial sample.

## Try PHerc. 1667

1. Open [PHerc. 1667, volume 20251217075048, sample 190125](https://carbonmemory.pl/library/?lang=en#atlas/point/PHerc1667/2026-12-29/v20251217075048~p190125) in the English Atlas. Export the point as JSON and save it as `point.json`.
2. Locate the original directory named `20260108140509-on-20251217075048-2.399um-t2.tifxyz` in your local data. Keep its original name and the exact bytes of `meta.json`, `x.tif`, `y.tif` and `z.tif`. If you need the public sources, consult the links in the Atlas or the matching record in [coordinates.csv](../library/atlas/geo/coordinates.csv). Check the source terms before reuse.
3. Use a matching release of the [Carbon Memory repository](https://github.com/AmfixXx/carbon-memory). These commands assume Python 3.11 or later in a virtual environment.

```sh
git clone --depth 1 https://github.com/AmfixXx/carbon-memory.git
cd carbon-memory
python -m pip install -r tools/requirements.txt
```

Put your export in the repository root or pass its full path. Replace `/data` with the directory containing the original grid.

```sh
python tools/verify_point.py point.json /data/20260108140509-on-20251217075048-2.399um-t2.tifxyz --format json
python tools/verify_point.py point.json /data/20260108140509-on-20251217075048-2.399um-t2.tifxyz --format csv > result.csv
```

For sample 190125 the original node is at row **320**, column **69**, with XYZ **(6496.39208984375, 8508.1533203125, 19733.23828125)**. When the target equals the decoded Atlas sample, the nearest node is the same one and the distance is about 0.000270 mm. The small residual comes from rounding coordinates for the browser.

### Minimal offline copy

You can also copy just `tools/verify_point.py`, `tools/requirements.txt` and four files from the same trusted version of `library/atlas/geo/`. For the example these are `manifest.json`, `rows.json`, `PHerc1667.xyz` and `PHerc1667.uv`. For another object, replace the filename prefix with its exact object ID. Store all four files in one directory and pass `--geo /path/to/geo`. The usual repository layout works without this flag. Install dependencies before going offline. The verifier never downloads files, follows links in the export or edits the original data.

## Interpreting a result

- `sample_row` and `sample_col` identify the Atlas node in the original TIFFs. Both indices start at zero. Read each image as `image[row, col]`. The row increases downwards and the column increases to the right.
- `sample_x`, `sample_y`, `sample_z` are the original floating-point source values. All coordinate triples use the selected volume's level-zero XYZ voxel frame. Zarr arrays are commonly indexed in ZYX order. The TIFF row and column describe the surface grid, independently of those volume axes.
- `nearest_row`, `nearest_col` and `nearest_x`, `nearest_y`, `nearest_z` identify the nearest valid node on the **full selected grid**. The search uses the Euclidean distance to `query_xyz`, multiplied by `voxel_um / 1000`. It includes nodes omitted from the browser sample. There is no interpolation, projection onto a triangle or search of other segments.
- `distance_mm` measures the distance from the query to that nearest node. `sample_distance_mm` measures the distance from the same query to the original sampled node. `quantization_error_mm` and `quantization_bound_mm` describe the Atlas sample's coordinate rounding only.
- `tie_count` counts all exact minima. The first minimum in row-major order wins. `grid_edge` marks the first or last row or column. `next_to_invalid` marks an invalid orthogonal neighbour inside the grid. Either condition sets `near_boundary`. Inspect the area before treating a boundary hit or a tie as a unique match.
- `status: verified` confirms consistency between the export, supplied Atlas release and original files. The release is the trust reference. Keep its commit ID with the report. A small distance alone cannot establish that the node belongs to the intended wrap or that writing is present.

The JSON object and the single CSV row have the same field names. On an input or verification error the tool exits with status 2, emits an error on standard error and writes no result row. Check the original file versions, folder name, Atlas release and coordinate frame before retrying.

## What the verifier checks

The input schema is `carbon-memory/point-v1`. The tool matches the object, volume, shape, voxel pitch, segment, original storage key, grid dimensions and four SHA-256 digests against the local Atlas files. It checks each original file against the same digests. The generic `uuid` inside `meta.json` is insufficient to identify a segment. Extra fields such as `sources`, `projection`, `link`, `prediction_volume` and `zarr` are ignored. A reported Zarr path comes from the trusted Atlas rows.

The zero-based `sample_index` addresses the object's combined arrays. Each record in `.uv` is a little-endian uint16 pair in **column, row** order. The corresponding `.xyz` record contains three little-endian uint16 values in XYZ order. The verifier checks the segment range, the two records and the decoded `xyz`. It re-encodes each original source coordinate with `round(value / axis_size * 65535)` using ties-to-even rounding. The decoded value is `code * axis_size / 65535`.

The TIFFs must be single-page floating-point images in top-left orientation. A valid node is finite, inside the volume on all three axes and within the metadata bounding box with one voxel of tolerance. The all-zero sentinel is excluded. A metadata box may extend beyond the volume. The valid-node count must agree with the Atlas.

Both the decoded sample and the query must satisfy `0 <= coordinate < axis_size` on all axes. A code of 65535 decodes to the upper bound. The tool rejects it without shifting the point. For Grand records the source box, valid nodes, decoded sample and query must all have `z > shape_z / 3`.

## Check the implementation

Run the offline tests from the repository root. They generate small synthetic fixtures in a temporary directory, including transposed axes, incorrect TIFF orientation, invalid nodes, modified bytes, mismatched Atlas data, Grand boundaries and exact ties. No real TIFFs are bundled.

```sh
python -B -m unittest discover -s tools -v
```

For a reproducible check on real source files, the table below uses **artificial target points**. For each listed sample, use the decoded Atlas XYZ plus **(20, 11, 7)** voxels as `query_xyz` in a copy of the export. Keep the original `xyz`, `xyz_u16` and grid indices unchanged. These examples test coordinate lookup on public geometry.

| Object | Global index | Sample row, col | Nearest row, col | Sample distance (mm) | Nearest distance (mm) |
| --- | ---: | --- | --- | ---: | ---: |
| PHerc0139 | 129115 | 42, 160 | 43, 161 | 0.223358 | 0.164080 |
| PHerc0172 | 132300 | 229, 278 | 229, 277 | 0.188875 | 0.061250 |
| PHerc1667 | 190125 | 320, 69 | 320, 69 | 0.057187 | 0.057187 |

The first two nearest nodes are absent from the corresponding Atlas samples. The third is already present. The example distances describe these queries only.
