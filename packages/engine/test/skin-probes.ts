import type { Rgba } from "./png-rgba";

/** The city kit's alpha code (ADR-0022): a texel tinted by its vertex colour (the vehicle's paint). */
const TINTED = 128;

/**
 * A skin's body grey: the median of its tinted texels' brightest channel (0..1). The street's cars keep it at the
 * light's headroom (`tools/city_vehicle_skin.py` `BODY`, 0.6), so a paint (`PAINTS`) shows as itself after the light.
 */
export const paintGrey = (skin: Rgba): number => {
  const counts = new Array<number>(256).fill(0);
  let n = 0;
  for (let i = 0; i < skin.width * skin.height; i++) {
    if (skin.data[4 * i + 3] !== TINTED) continue;
    counts[Math.max(skin.data[4 * i]!, skin.data[4 * i + 1]!, skin.data[4 * i + 2]!)]!++;
    n++;
  }
  let seen = 0;
  for (let v = 0; v < 256; v++) {
    seen += counts[v]!;
    if (seen * 2 >= n) return v / 255;
  }
  return 0;
};

/** The kit's alpha code for a texel lit as it is (ADR-0022): neither tinted nor self-lit. */
const LIT = 255;
/**
 * A remnant's neighbourhood (texels on a side of 2048, as many in proportion on a smaller skin) and its tinted share: a
 * speck or a thin strip amid the paint lies at 0.7 or more, the edge or the corner of a white part the source keeps lit
 * (the Merc's bumper's lip, its sills) at 0.5-0.65 (#1378).
 */
const AROUND = 6;
const AMID = 0.7;
/** A remnant's brightness: a cream, a yellow, a white or a light grey, not a dark panel line or rust. */
const BRIGHT = 0.6;
/** How near a colour of the bake's own decals (a faction's, `faction-colors.ts`) a texel is taken for one of them. */
const OWN = 0.12;

/** Hex `#rrggbb` as 0..1 RGB. */
const rgbOf = (hex: string): [number, number, number] => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255) as [number, number, number];

/**
 * Where a skin keeps its source's colour amid its paint (#1378: the Merc Hovercar's yellow round the boot lid's star,
 * lit and untinted amid Tessen's navy; the white specks a paint grown into the bumper's white lip left): texels lit as
 * they are (not tinted, not self-lit), bright, of any hue, most of whose neighbourhood is tinted, but for the colours
 * of the bake's own decals (`own`, e.g. a Porsche's stripe in Hebi's green). Their count and the first's texel.
 */
export const sourceRemnants = (skin: Rgba, own: readonly string[]): { readonly count: number; readonly at: readonly [number, number] | null } => {
  const { width: w, height: h, data } = skin;
  const r = Math.max(2, Math.round((AROUND * w) / 2048));
  // The tinted texels' summed-area table (Crow 1984), a row and a column of zeros ahead.
  const sum = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = data[4 * (y * w + x) + 3] === TINTED ? 1 : 0;
      sum[(y + 1) * (w + 1) + x + 1] = t + sum[y * (w + 1) + x + 1]! + sum[(y + 1) * (w + 1) + x]! - sum[y * (w + 1) + x]!;
    }
  }
  const tintedAround = (x: number, y: number): number => {
    const [x0, y0, x1, y1] = [Math.max(0, x - r), Math.max(0, y - r), Math.min(w, x + r + 1), Math.min(h, y + r + 1)];
    const n = sum[y1 * (w + 1) + x1]! - sum[y0 * (w + 1) + x1]! - sum[y1 * (w + 1) + x0]! + sum[y0 * (w + 1) + x0]!;
    return n / ((2 * r + 1) * (2 * r + 1));
  };
  const decals = own.map(rgbOf);
  let count = 0;
  let at: [number, number] | null = null;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x);
      if (data[i + 3] !== LIT) continue;
      // Scalars, not an array a texel: millions of them on a skin (G-1831).
      const r = data[i]! / 255;
      const g = data[i + 1]! / 255;
      const b = data[i + 2]! / 255;
      if (Math.max(r, g, b) <= BRIGHT) continue;
      if (decals.some((d) => Math.abs(d[0] - r) < OWN && Math.abs(d[1] - g) < OWN && Math.abs(d[2] - b) < OWN)) continue;
      if (tintedAround(x, y) < AMID) continue;
      count++;
      at ??= [x, y];
    }
  }
  return { count, at };
};
