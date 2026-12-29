// Run with Node 22.7+ from the site root. Supply local copies of the public
// x.tif, y.tif and z.tif from library/atlas/geo/coordinates.csv, arranged as
// <directory>/<object>/<name>.tifxyz/{x,y,z}.tif. No network access is used.
//   node validation/test_tiff.mjs <directory>              # first 3 grids
//   node validation/test_tiff.mjs <directory> --extended   # all 6 examples
//   node validation/test_tiff.mjs <directory> --all [python-executable]
// The last option checks every grid, generating references with Python
// (numpy, tifffile and imagecodecs) from the same verified local files.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {endianness} from 'node:os';
import {join} from 'node:path';
import {readFloatTiff} from '../library/atlas/tiff.js';

// SHA-256 of every decoded float in row order, including invalid nodes.
// Recompute a reference digest independently in Python after verifying the file:
//   import hashlib, tifffile
//   plane = tifffile.imread(path).astype('<f4')
//   print(hashlib.sha256(plane.tobytes(order='C')).hexdigest())
// First three examples cover strips and one padded tile. The extended set
// adds a second strip writer and the two- and three-tile BigTIFF layouts.
const cases = [
  ['PHerc0139', '20260422000000-on-20250728140407-9.362um-t2.tifxyz',
    '8b1b14a230c27cb35cc35077d4981888abc0d228c50c2f24b9e1700f33107d2b',
    '044f734e24f457a311fcce0ed804ad0a922f81767fd64f77132be93ba6914442',
    '325a6a00aa62006099571703dddcdfc394623da061c5e5faaa7d6187ca12b5f4'],
  ['PHerc1667', '20260108140509-on-20251217075048-2.399um-t2.tifxyz',
    'f069a83979c69eb7298d036e1bd938b7c2e3624deb155ebd9e3d71294a1ac2d7',
    'd4f4f53562339f5b158da1e4aefae732f81ac9469c323749289f078a070084a5',
    'd626cd63c065f11b600da8894015f459920252a6037ef96922be44779462c08b'],
  ['PHerc0172', '20250926145427-on-20241024131838-7.91um.tifxyz',
    '1f58de0834fd1d4f4d476497c4cbb5b3f472045cf19f32193e0d86873268abf9',
    'ae24be86143289ee4279b8444ce319e25e1ec3abb40514657c33b7e8dbeb31d0',
    '5ed8a7d6d052e1cdc9edc68b11e2ce431eb22f2e9a74b56b9815eb3aff294a04'],
  ['PHerc0009B', '20250919135433-on-20250521125136-8.64um.tifxyz',
    '7cfded2a00f3781f17b2587d66867afa774f26b655bd9d84b3eb5b4fb21830d3',
    '86b156207753248a5b8032d895fde8fbb1808bd7b1bb7822e3fdcd989098a425',
    '45490026c3f62442988d0b3333a45f13bfd630f3ef563547a64f4e21c14b5190'],
  ['PHerc0172', '20251115002748-on-20241024131838-7.91um.tifxyz',
    '36c5ff2644c833d71aee43d62933682d1577b60f1fee14d131ff180fa38f6efe',
    '1a9d98f61c9a3e56933171979aa71df5f16977dea3513e274eb438f48f5ddfb4',
    '9d3733bb1b7f7d48f7cec8efcb29d3db2ba35895008fc6b029978054277f5c5c'],
  ['PHerc0172', '20251115002742-on-20241024131838-7.91um.tifxyz',
    '50b36231cf46dca44c74ec03baf34c7b96a7f5a904b6a5749a0bb428a0bff24e',
    '5c7ee3c5f8536cbeec07620e7a77cb8553d86d5804b8a81644b38b30d23fa3f6',
    'f8a28de35a6c8532ce01879c1b49bb6dea40380eebea4dc60accbf9549bba942']
];

const [root, mode, python = 'python'] = process.argv.slice(2);
assert(root && (!mode || mode === '--extended' || mode === '--all'),
  'Usage: node validation/test_tiff.mjs <directory> [--extended | --all [python-executable]]');
const geo = new URL('../library/atlas/geo/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', geo)));
const rows = JSON.parse(readFileSync(new URL('rows.json', geo)));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function allReferences() {
  const jobs = [];
  for (const [object, entries] of Object.entries(rows)) {
    for (const [i, row] of entries.entries()) {
      const segment = manifest[object].map.segments[i];
      assert.equal(row.folder, segment.folder);
      jobs.push([object, segment.key.split('/').at(-2), row.sha256]);
    }
  }
  const code = `
from hashlib import sha256
from pathlib import Path
import io, json, sys, tifffile
result = []
for obj, folder, hashes in json.load(sys.stdin):
    refs = []
    for axis in 'xyz':
        path = Path(sys.argv[1]) / obj / folder / (axis + '.tif')
        data = path.read_bytes()
        if sha256(data).hexdigest() != hashes[axis]:
            raise ValueError(f'Unexpected file digest: {path}')
        plane = tifffile.imread(io.BytesIO(data)).astype('<f4')
        refs.append(sha256(plane.tobytes(order='C')).hexdigest())
    result.append([obj, folder, *refs])
json.dump(result, sys.stdout)
`;
  return JSON.parse(execFileSync(python, ['-B', '-c', code, root], {
    input: JSON.stringify(jobs), encoding: 'utf8', windowsHide: true
  }));
}

// Exercise explicit rejections using copies of authenticated test fixtures.
async function negativeCases(bytes, width, height) {
  await assert.rejects(readFloatTiff(bytes, width + 1, height), /size mismatch/);
  const copy = bytes.slice(0);
  const view = new DataView(copy);
  const big = view.getUint16(2, true) === 43;
  const start = view.getUint32(big ? 8 : 4, true);
  const count = view.getUint16(start, true);
  function field(tag) {
    for (let i = 0; i < count; i++) {
      const entry = start + (big ? 8 + 20 * i : 2 + 12 * i);
      if (view.getUint16(entry, true) === tag) return entry + (big ? 12 : 8);
    }
    assert.fail('Missing fixture tag ' + tag);
  }
  if (big) {
    view.setUint16(field(317), 2, true);
    await assert.rejects(readFloatTiff(copy, width, height), /unsupported predictor/);
    view.setUint16(field(317), 3, true);
    view.setBigUint64(field(325), 1n, true);
    await assert.rejects(readFloatTiff(copy, width, height), /truncated LZW/);
  } else {
    view.setUint16(field(259), 7, true);
    await assert.rejects(readFloatTiff(copy, width, height), /unsupported compression/);
    await assert.rejects(readFloatTiff(bytes.slice(0, -1), width, height), /truncated block/);
  }
}

let planes = 0, floats = 0;
const selected = mode === '--all' ? allReferences() : cases.slice(0, mode ? 6 : 3);
for (const [object, folder, ...expected] of selected) {
  const segments = manifest[object].map.segments;
  const index = segments.findIndex(s => s.key.endsWith('/' + folder + '/'));
  assert(index >= 0, 'Unknown grid ' + folder);
  const row = rows[object][index];
  assert.equal(row.folder, segments[index].folder);
  for (const [i, axis] of [...'xyz'].entries()) {
    const file = join(root, object, folder, axis + '.tif');
    const data = readFileSync(file);
    assert.equal(digest(data), row.sha256[axis], 'Unexpected source ' + file);
    const bytes = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    const decoded = await readFloatTiff(bytes, row.width, row.height);
    assert(decoded instanceof Float32Array);
    assert.equal(decoded.length, row.width * row.height);
    const packed = Buffer.from(decoded.buffer, decoded.byteOffset, decoded.byteLength);
    if (endianness() === 'BE') packed.swap32();
    assert.equal(digest(packed), expected[i], 'Mismatch against tifffile for ' + file);
    assert.equal(digest(new Uint8Array(bytes)), row.sha256[axis], 'Input was modified');
    if (i === 0 && (object === 'PHerc0139' || folder.startsWith('20250926145427-'))) {
      await negativeCases(bytes, row.width, row.height);
    }
    planes++;
    floats += decoded.length;
  }
  console.log('OK', object, folder, row.width + ' × ' + row.height);
}
console.log('Verified', planes, 'planes and', floats, 'float32 values against tifffile.');
