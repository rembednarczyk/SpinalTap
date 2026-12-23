import { crc32, deflateSync } from "node:zlib";
import { type Rgb, decodeRgb } from "../../orto/src/png.ts";

export { type Rgb, decodeRgb };

const chunk = (type: string, data: Uint8Array): Uint8Array => {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(Buffer.from(type, "latin1"), 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
};

/** A PNG with the pixels alone: no date, no program and no text a judge could read the answer from. */
export const encodeRgb = ({ width, height, rgb }: Rgb): Uint8Array => {
  const head = new Uint8Array(13);
  const view = new DataView(head.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  head.set([8, 2], 8);
  const rows = new Uint8Array(height * (width * 3 + 1));
  for (let y = 0; y < height; y++) rows.set(rgb.subarray(y * width * 3, (y + 1) * width * 3), y * (width * 3 + 1) + 1);
  return Buffer.concat([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk("IHDR", head), chunk("IDAT", deflateSync(rows)), chunk("IEND", new Uint8Array())]);
};

/** Pixels that differ in any channel; every pixel of the bigger one when the sizes differ. */
export const differentPixels = (a: Rgb, b: Rgb): number => {
  if (a.width !== b.width || a.height !== b.height) return Math.max(a.width * a.height, b.width * b.height);
  let n = 0;
  for (let i = 0; i < a.rgb.length; i += 3) if (a.rgb[i] !== b.rgb[i] || a.rgb[i + 1] !== b.rgb[i + 1] || a.rgb[i + 2] !== b.rgb[i + 2]) n++;
  return n;
};

/** Two pictures next to each other on black, tops level. */
export const beside = (left: Rgb, right: Rgb, gap = 16): Rgb => {
  const width = left.width + gap + right.width;
  const height = Math.max(left.height, right.height);
  const rgb = new Uint8Array(width * height * 3);
  for (const [img, x] of [
    [left, 0],
    [right, left.width + gap],
  ] as const)
    for (let y = 0; y < img.height; y++) rgb.set(img.rgb.subarray(y * img.width * 3, (y + 1) * img.width * 3), (y * width + x) * 3);
  return { width, height, rgb };
};
