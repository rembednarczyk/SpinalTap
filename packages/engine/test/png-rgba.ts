/** A decoded image: RGBA bytes a texel, rows top to bottom. */
export interface Rgba {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
}

// Scalars, not arrays, a byte or a texel: a skin of 2048 × 2048 has 12-16 million of them (G-1831).
const paeth = (a: number, b: number, c: number): number => {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/**
 * A PNG of the bakes' skins (PIL's: 8 bits, RGBA or RGB, no interlace) decoded without a library (the PNG
 * specification's filters, W3C 2003, §9), for the tests that read a skin's texels (`skin-probes.ts`). `inflate` is
 * Node's `inflateSync` (the engine is typed for the browser, so its tests pass it in).
 */
export const decodePng = (png: Uint8Array, inflate: (bytes: Uint8Array) => Uint8Array): Rgba => {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  const [depth, colour, interlace] = [png[24]!, png[25]!, png[28]!];
  if (depth !== 8 || (colour !== 6 && colour !== 2) || interlace !== 0) throw new Error(`PNG depth ${depth}, colour ${colour}, interlace ${interlace}`);
  const idat: Uint8Array[] = [];
  for (let at = 8; at < png.length; ) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...png.subarray(at + 4, at + 8));
    if (type === "IDAT") idat.push(png.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  const joined = new Uint8Array(idat.reduce((n, c) => n + c.length, 0));
  idat.reduce((at, c) => (joined.set(c, at), at + c.length), 0);
  const raw = inflate(joined);
  const bpp = colour === 6 ? 4 : 3;
  const stride = width * bpp;
  const rows = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    const src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const row = rows.subarray(y * stride, (y + 1) * stride);
    const up = y > 0 ? rows.subarray((y - 1) * stride, y * stride) : new Uint8Array(stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? row[i - bpp]! : 0;
      const b = up[i]!;
      const c = i >= bpp ? up[i - bpp]! : 0;
      const p = filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : filter === 4 ? paeth(a, b, c) : 0;
      row[i] = (src[i]! + p) & 0xff;
    }
  }
  if (bpp === 4) return { width, height, data: rows };
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[4 * i] = rows[3 * i]!;
    data[4 * i + 1] = rows[3 * i + 1]!;
    data[4 * i + 2] = rows[3 * i + 2]!;
    data[4 * i + 3] = 255;
  }
  return { width, height, data };
};
