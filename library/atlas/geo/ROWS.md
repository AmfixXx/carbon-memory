# Find an atlas point in its source grid

This is the 29 December 2026 Carbon Memory surface sample. Use the lookup to
identify a node when reporting a possible segmentation issue. Quote the
object, CT volume ID, segment folder, zero-based row and column, and source
hashes. Different segments may use the same local indices.

## Worked example

For **PHerc0343** (distinct from **PHerc0343P**), sample 0 in the first
segment of CT volume `20250521140437` has the following address.

- Segment `20261007213123-concat_w047-w048_R5B2_z9500-11000`
- Grid size 339 columns by 133 rows
- `.uv` pair `[13, 1]`, so read `x[1, 13]`, `y[1, 13]` and `z[1, 13]` from the three TIFFs.
- Packed XYZ `[32899, 27086, 39861]` relative to volume dimensions `[8595, 8595, 17998]`

Find the public source URLs by matching the object, volume and segment in
[coordinates.csv](coordinates.csv). Use [rows.json](rows.json) to check
the SHA-256 of each original file before reusing its address.

## Binary layout

[manifest.json](manifest.json) lists segments under each object's
`map.segments`. For sample `j` in segment `i`, let `k` equal `j` plus the sum of
the preceding segments' `count` values.

- In `<object>.uv`, read two unsigned little-endian 16-bit integers at byte
  offset `4*k`. The order is **column, row**. Both indices start at zero in
  the top left of the original TIFXYZ grid. These are integer array indices,
  independent of texture coordinates, the ink image and the outer mesh.
- In `<object>.xyz`, read three unsigned little-endian 16-bit integers at
  byte offset `6*k`. Multiply each by the corresponding axis of `map.shape`
  and divide by 65535 to recover approximate voxel coordinates. For the
  original floating-point coordinates use the three source TIFFs.
- `rows.json[object][i]` records `folder`, `width`, `height`, `valid`,
  `grand`, `zarr` and `sha256`. The hash keys `meta`, `x`, `y`, `z` refer to
  the raw bytes of `meta.json`, `x.tif`, `y.tif`, `z.tif`. The Zarr URL is
  `volume_metadata` with the final `/0/.zarray` removed.
- A rejected segment has a JSON `null` entry and `[65535,65535]` for every
  pair in its original span. Skip the entire segment if either check fails.
  Never shift the following samples.

## Check or reproduce

Run from the directory containing this file. Use Python 3.10 or later in a
virtual environment. The build used Python 3.12, NumPy 2.5.5, requests 2.34.2,
tifffile 2026.11.26 and Pillow 13.0.0. The optional imagecodecs package can
supply additional TIFF decoders.

```sh
python -m pip install numpy requests tifffile Pillow
python rebuild_rows.py --check
python rebuild_rows.py --object PHerc0343 --out check-one
python rebuild_rows.py --out check-all --workers 5
```

The first script invocation checks the packaged hashes offline. The single
object run is a small online test, about 0.54 MB of TIFF data. Repeat
`--object` to choose several objects. Use a fresh output directory for each
run. A subset produces a subset of the JSON, so its file hash will differ.

The complete online replay reads **534,996,028 bytes** of TIFFs plus about
72 kB of metadata, 872 requests before retries. It downloads only the exact
files selected by the pinned CSV and manifest. No volume chunks, ink maps
or models are needed. The script processes one object at a time with one to
six parallel segment workers. Reduce `--workers` to limit memory use.
Output occupies 6,235,336 bytes of UV tables plus 117,947 bytes of JSON.
Raw source data stay in memory. A nonzero exit indicates a rejection or
an incomplete run. Inspect stderr and use a fresh directory after fixing
the cause.

## Verification and limits

The script checks source URLs and ordering against the manifest and pins
the local CSV, manifest and original XYZ file hashes. When the distributed
`rows.json` is present, it checks that file and each source digest too. The
original build reused the previously fetched public metadata and three
local copies of these same public TIFF triples. The standalone script
reads all selected sources from the CSV URLs.

1. Read each grid in row-major order. Keep nodes with all axes in
   `[0, shape)`, at least one positive axis, and coordinates within the
   recorded bounding box expanded by one voxel per axis. The count of
   all such nodes before sampling is `valid`.
2. Reproduce the original draw separately for each segment. Reset NumPy
   PCG64 to seed `20261229`. For each of the manifest's `count` samples,
   select valid index `floor((j + random[j]) * valid / count)`.
   Preserve repeated indices and the original order.
3. Encode each point as `round(xyz / shape * 65535)` with ties to even.
   Require exact byte equality for the **entire segment** before accepting
   its indices. Verify the resulting object hash when all segments pass.

The allowlist excludes PHercParis4, w058 and excluded G patches. For
PHerc0211, PHerc0800 and PHerc1447, reviewed metadata hashes and a minimum
Z strictly above one third of the Z dimension are required before any TIFF
request. The decoder checks the low-Z exclusion again. The lookup adds no
new regions to the original sample.

**3D Ink training warning.** The atlas uses a low-Z cutoff for these three
objects. The [3D Ink rules](https://scrollprize.org/prizes#3d-ink-detection-prize)
reserve the **highest** third of Z in the original volume, including the
corresponding physical region in other reconstructions, for evaluation.
The PHerc1447 grids include nodes in that region. Do not use this index
or its benchmarks as training data for that prize. The point finder
uses a geometric search and trains no model.

This edition verified **218 of 218 segments** on **13 objects**. There are
46,140,571 valid nodes before sampling. The 1,558,834 samples contain 9,077
repeated node addresses within segments, leaving 1,549,757 distinct
segment and node combinations. Different segments can overlap. These
counts measure neither unique papyrus area nor progress in reading the text.
An absent sample gives no evidence that a region is unexplored.

A second check used the exported indices to address the raw TIFF arrays
directly for three segments on PHerc1667, PHerc0139 and PHerc0172. All
19,220 resulting packed triples matched the atlas. Negative checks rejected
a one-byte XYZ change, an incorrect source digest, a simulated low-Z
coordinate and an unavailable source. The unavailable-source check produced
a null entry and a full span of sentinel pairs.

## SHA-256 for this edition

Text file hashes use LF line endings. The generator also contains the 13
input XYZ hashes. The values below cover the distributed files.

```text
f3cc178740e59ab2610f31e1c535303b81b298e08795860328e58240d57a6252  manifest.json
53ceb0c173d5dde917dfee632d6f938edd955872320907c729bbf17a2420ed64  coordinates.csv
758ab77bfb881ea751ec41fbd0a838df5b32dfe36265ea3523d71907a1738a12  rebuild_rows.py
f7e76ba07b5019ae72a5514db4dd2d390d8aec0988757a520967a692ab308c9b  rows.json
fe4a25ac7f241a5124ef4655db48e539d5e9abfbc45f17e6c44cf31855d0691f  PHerc0009B.uv
806fd521380f2d2e862ebbad065c33ff874388c345b5f123c3899f1c72b87f51  PHerc0139.uv
d80eb1ce9bcd9b153f4a3aec5573652b5b59beebf79a1056c6bf989c6663bc9f  PHerc0172.uv
fabc15871166def487da03197aa4a32ea0de9cecf3613d82f8a92a4331ba4eee  PHerc0211.uv
5df44fa04c7f41f7f2445972143ccdee107ba4110d201206561bbcd565f8bdef  PHerc0306B.uv
9d82ddc9610a88f1cb79c02721ab8b27e5bab7ddadb13c5f6e256c9c743480bb  PHerc0343.uv
77e1a6bcbc820e0fcb113d659acc7fe96f0dd5bb9436f829cfe66d82524aa2f9  PHerc0343P.uv
ffcb0569601f78acb15e1ae2b3cf74e0a6bca976f18420ccd51e5241aa61c993  PHerc0500P2.uv
f698d2e04028d5e84340cf0d2c46e69bc5dece249e41331cc95f8dff6365a0fd  PHerc0800.uv
9a8c379ebe09aa8b4cda5e10c3d07efdd0409666b8faa124276cad5bc40636e5  PHerc0814.uv
6715367f524cf1bc7de3bd59cdbee53775764c1a7601e04c2e6c6fe4ec71c38d  PHerc0841.uv
2d8d7fabd55945d0fa7208d3e1a28daa43e4a76b36a2ed7927d360c990ae3b2d  PHerc1447.uv
37d8f690a80aa0052669e625e1aa40a0cac0ecda5bb434bb3fc74bb709142fc7  PHerc1667.uv
```

## Source credits

The lookup derives from [Vesuvius Challenge](https://scrollprize.org/data_browser)
TIFXYZ segment grids. Collections include the Biblioteca Nazionale di Napoli
‘Vittorio Emanuele III’ (Officina dei Papiri Ercolanesi) and the Bodleian
Library, Oxford. See the credits and exact source links per segment in
[coordinates.csv](coordinates.csv). The data and derived lookup are
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
The transformation retains the grid indices of sampled vertices and records
source checksums. No interpolation or new segmentation is involved.
