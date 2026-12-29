# Lower bounds for nearest-node searches

These indexes let a client skip a segment when no valid source node in it
can tie or improve the current result. The search space is the 218
registered grids in this Atlas release. A nearest grid node describes a
discrete sample. It cannot establish the nearest point of a continuous
papyrus surface, physical contact between layers, or unwrapping coverage.

## Layout

[boxes.json](boxes.json) maps each object ID to one **count per segment**
in [manifest.json](manifest.json) `map.segments` order, also used in
[rows.json](rows.json). Read only the matching `<object>.box` file. Segment
`i` starts at byte `12 * sum(counts[:i])` and contains `counts[i]`
consecutive records. Check the entire file length against `12 * sum(counts)`.

Each record is six little-endian unsigned 16-bit integers, with no header.
The order is `xmin, ymin, zmin, xmax, ymax, zmax`. Both ends are inclusive.
Units are level-zero CT voxels in the object's one registered volume. The
integers here use the original coordinate scale. The separate `.xyz` sample
files use normalization relative to volume dimensions.

The source TIFF array is partitioned into 8 × 8 blocks starting at row 0,
column 0, including partial right and bottom blocks. Each nonempty block
produces one record in row-major block order. The minimum along each axis is
rounded down and the maximum up. Empty blocks are omitted. Use the original
TIFXYZ files to identify a specific node, as the compact records omit the
source indices.

## Safe pruning

For a query `q` and box `[lo, hi]` in the same XYZ voxel coordinates, compute
the squared distance from the query to the box.

```python
delta = [max(lo[i] - q[i], 0, q[i] - hi[i]) for i in range(3)]
lower2 = sum(v * v for v in delta)
```

Every valid node inside the box is at least this far away. The minimum
`lower2` across a segment's boxes therefore bounds its nearest node from
below. The bound can be zero even if no node lies at the query. Use voxel
distances throughout and convert the final distance to millimetres using
`map.um / 1000`.

Search segments in order of increasing lower bound. Keep an upper bound
from a verified source node. A rounded Atlas sample alone can understate
its true distance. Skip a segment only if its lower bound is **strictly
greater** than the best known upper bound, with allowance for numerical
error. Inspect ties. If a necessary segment or index cannot be verified,
report an incomplete search or check every unpruned grid directly. Use
only queries permitted by the same scope and Grand exclusions as the
[point verifier](../../../tools/verify_point.py).

## Offline reproduction

Run from the site root with local public sources at
`<grid-root>/<object>/<original-name>.tifxyz/{meta.json,x.tif,y.tif,z.tif}`.
[coordinates.csv](coordinates.csv) identifies the files. The generator
does no downloading. It pins the manifest and row table and calls
`verify_point.load_grid` for exactly those segments. This checks every
source digest, image dimensions, validity mask, node count and applicable
Z restrictions.

```sh
python -m pip install -r tools/requirements.txt
python library/atlas/geo/rebuild_boxes.py /path/to/grid-root
python library/atlas/geo/rebuild_boxes.py /path/to/grid-root --out /path/to/new-directory
```

The first generator command rebuilds and compares each file byte for byte.
The second writes a separate copy and refuses to overwrite existing files.
The build checks every valid node against the final integer coordinates of
its own record and verifies that each record covers 1 to 64 valid nodes.

The 29 December 2026 edition covers 13 objects and 46,140,571 valid nodes
in 751,633 occupied blocks. The binary files total 9,019,596 bytes. The
largest single download is PHerc0172.box at 5,435,160 bytes. A separate
check assigned each valid node a block index by row and column, accumulated
per-index minima and maxima and matched all 751,633 stored boxes exactly.

## SHA-256

Text hashes use LF line endings.

```text
0f61bb568b265655b4e89b135125c679eb6a596f559333517e190aa9f895d211  boxes.json
18a7caffd03880d653d53fcd9d5c734020ab779da9e687f7364b7652f2893f3d  PHerc0009B.box
d31b02d5916aca41682b59b97c9e139afe6b2fccc5965158db31cbbdf18f15c8  PHerc0139.box
f4aefa88be726d4fe6d28c67dd684bdc87b4e6ac5d92441a5abee197b78d4053  PHerc0172.box
86b110aa2c4dc7f0c7552a76dc3de0d284b49077d97aaf7da5f9c3b7738345c3  PHerc0211.box
ec28c77ae26221fbf12318bb62b8f2274b3498553db9845496bf3dc3a02207ca  PHerc0306B.box
434f3b6a7eae986322bd4aba8e59814069e97aa08fc40df981267baf617458f8  PHerc0343.box
effabaa58ca9f5cdc4fd9bcd4d60b98dc406abe6f471ac34666d95fd0e405f6d  PHerc0343P.box
f10f5a6454358057941f7ca6d603a7e88b4f95801ae73bb5b57f05726ce4b4c1  PHerc0500P2.box
c0469283d96ba9eca0217bfea48680b0a28b8a54005b5b2f07eb55de5dd93c00  PHerc0800.box
57153840b4676c5c9e2f21bf1493001c430ecee10ce0147d01977d762868dd6c  PHerc0814.box
c9b52df42dc37068705ef5a7cdb84b718c55104c3207969c41ad91d873e370fe  PHerc0841.box
e88da4c436a5acaee3ad7be4f20c7d23eda497c4060c05c774ab9bd8574a0bd5  PHerc1447.box
9a7db8fe0e84dcf8b4bfd64ee835f8023ef58b26dddbb83bc4efef42fbd95b27  PHerc1667.box
71aa891a6f7d39964fe5f2665e7f0db83242058b60cabe60d075a13c2a1e7256  rebuild_boxes.py
```

These bounds derive from the Vesuvius Challenge TIFXYZ grids, with source
credits and collection names in [coordinates.csv](coordinates.csv). See
[ROWS.md](ROWS.md) for the selection and source checks. The data are
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
