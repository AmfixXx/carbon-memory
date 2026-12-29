// Deliberately narrow TIFXYZ reader. The caller must match the source file's
// SHA-256 to the trusted rows.json entry before passing its bytes here.
function check(ok, reason) {
  if (!ok) throw new Error('TIFXYZ: ' + reason);
}

// Read the single image directory. Only integer fields used below are needed.
// Even BigTIFF offsets fit in 32 bits for the bounded files in this edition.
function directory(view) {
  const u16 = at => view.getUint16(at, true);
  const u32 = at => view.getUint32(at, true);
  const u64 = at => {
    check(u32(at + 4) === 0, 'oversized BigTIFF field');
    return u32(at);
  };
  check(u16(0) === 0x4949, 'expected little-endian TIFF');
  const version = u16(2), big = version === 43;
  check(version === 42 || big, 'unknown version');
  if (big) check(u16(4) === 8 && u16(6) === 0, 'invalid BigTIFF header');
  const pointer = big ? u64 : u32;
  const slot = big ? 8 : 4;
  const step = big ? 20 : 12;
  const start = pointer(slot);
  const entries = big ? u64(start) : u16(start);
  const first = start + (big ? 8 : 2);
  check(entries > 0 && entries <= 256, 'invalid directory length');
  check(pointer(first + entries * step) === 0, 'multiple images');
  const tags = new Map();
  for (let i = 0; i < entries; i++) {
    const at = first + i * step;
    const tag = u16(at);
    check(!tags.has(tag), 'duplicate tag');
    tags.set(tag, at);
  }
  function values(tag, n) {
    const at = tags.get(tag);
    check(at !== undefined && pointer(at + 4) === n, 'invalid count for tag ' + tag);
    const type = u16(at + 2);
    check(type === 3 || type === 4 || (big && type === 16), 'invalid integer type');
    const size = type === 3 ? 2 : type === 4 ? 4 : 8;
    const get = size === 2 ? u16 : size === 4 ? u32 : u64;
    const field = at + 4 + slot;
    const offset = n * size <= slot ? field : pointer(field);
    return Array.from({length: n}, (_, i) => get(offset + i * size));
  }
  const number = (tag, fallback) => tags.has(tag) ? values(tag, 1)[0] : fallback;
  return {tags, number, values};
}

// TIFF LZW packs codes most-significant bit first and increases code width
// one entry earlier than standard GIF LZW. Each tile or strip starts afresh.
function unlzw(source, length) {
  const out = new Uint8Array(length);
  const prefix = new Uint16Array(4096);
  const tail = new Uint8Array(4096);
  const stack = new Uint8Array(4097);
  let input = 0, cursor = 0, bits = 0, buffer = 0;
  let width = 9, next = 258, previous = -1, first = 0;
  for (;;) {
    while (bits < width) {
      check(input < source.length, 'truncated LZW stream');
      buffer = (buffer << 8) | source[input++];
      bits += 8;
    }
    bits -= width;
    const code = (buffer >>> bits) & ((1 << width) - 1);
    if (code === 256) {
      width = 9;
      next = 258;
      previous = -1;
      continue;
    }
    if (code === 257) break;
    check(previous < 0 ? code < 256 : code <= next, 'invalid LZW code');
    let symbol = code, depth = 0;
    if (symbol === next) {
      stack[depth++] = first;
      symbol = previous;
    }
    while (symbol >= 258) {
      stack[depth++] = tail[symbol];
      symbol = prefix[symbol];
    }
    check(cursor + depth < length, 'excess LZW output');
    first = symbol;
    out[cursor++] = first;
    while (depth) out[cursor++] = stack[--depth];
    if (previous >= 0 && next < 4096) {
      prefix[next] = previous;
      tail[next++] = first;
      if (width < 12 && next === (1 << width) - 1) width++;
    }
    previous = code;
  }
  check(cursor === length, 'incomplete LZW output');
  return out;
}

// Predictor 3 differences run through all four byte planes of a physical
// row, including right-hand tile padding. The first plane holds the MSB.
function copyBlock(bytes, stride, predictor, out, width, left, top, cols, rows) {
  const raw = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let y = 0; y < rows; y++) {
    const start = y * stride * 4;
    const dest = (top + y) * width + left;
    if (predictor === 1) {
      for (let x = 0; x < cols; x++) out[dest + x] = raw.getUint32(start + x * 4, true);
      continue;
    }
    for (let i = start + 1; i < start + stride * 4; i++) bytes[i] += bytes[i - 1];
    for (let x = 0; x < cols; x++) {
      const i = start + x;
      out[dest + x] = (bytes[i] << 24) | (bytes[i + stride] << 16)
        | (bytes[i + 2 * stride] << 8) | bytes[i + 3 * stride];
    }
  }
}

/** Decode the complete single-channel grid, including its invalid nodes. */
export async function readFloatTiff(arrayBuffer, width, height) {
  check(arrayBuffer instanceof ArrayBuffer && arrayBuffer.byteLength >= 8
    && arrayBuffer.byteLength <= 25_000_000, 'unexpected file size');
  check(Number.isInteger(width) && width > 0 && width <= 65535
    && Number.isInteger(height) && height > 0 && height <= 65535
    && width * height <= 6_250_000, 'unexpected grid dimensions');
  const {tags, number, values} = directory(new DataView(arrayBuffer));
  check(number(256) === width && number(257) === height, 'grid size mismatch');
  check(number(258) === 32 && number(339) === 3 && number(277, 1) === 1,
    'expected a single float32 channel');
  check(number(262) === 1 && number(266, 1) === 1 && number(274, 1) === 1
    && number(284, 1) === 1, 'unsupported image layout');
  const compression = number(259, 1), predictor = number(317, 1);
  check(compression === 1 || compression === 5, 'unsupported compression');
  check(predictor === 1 || (predictor === 3 && compression === 5), 'unsupported predictor');
  const tiled = [322, 323, 324, 325].some(tag => tags.has(tag));
  check(!tiled || (!tags.has(273) && !tags.has(279)), 'mixed strips and tiles');
  const stride = tiled ? number(322) : width;
  const blockHeight = tiled ? number(323) : Math.min(height, number(278, height));
  check(stride > 0 && blockHeight > 0 && stride * blockHeight <= 6_250_000,
    'invalid block size');
  const across = Math.ceil(width / stride);
  const blocks = across * Math.ceil(height / blockHeight);
  check(blocks <= 65535 && blocks * stride * blockHeight <= 16_777_216,
    'excessive block count or padding');
  const offsets = values(tiled ? 324 : 273, blocks);
  const lengths = values(tiled ? 325 : 279, blocks);
  const words = new Uint32Array(width * height);
  for (let i = 0; i < blocks; i++) {
    const left = (i % across) * stride, top = Math.floor(i / across) * blockHeight;
    const rows = Math.min(blockHeight, height - top), cols = Math.min(stride, width - left);
    const length = 4 * stride * (tiled ? blockHeight : rows);
    check(lengths[i] > 0 && offsets[i] + lengths[i] <= arrayBuffer.byteLength,
      'truncated block');
    const source = new Uint8Array(arrayBuffer, offsets[i], lengths[i]);
    const bytes = compression === 5 ? unlzw(source, length) : source;
    check(bytes.length === length, 'wrong block length');
    copyBlock(bytes, stride, predictor, words, width, left, top, cols, rows);
  }
  return new Float32Array(words.buffer);
}
