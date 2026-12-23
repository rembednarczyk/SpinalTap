import type { FrontColors } from "./family";
import { seedBin, wallMeta } from "../facade-frame";
import { WINDOW_STYLE } from "../facade-style";
import { WALL_DETAIL } from "../../../npr/detail-layers";
import type { Front } from "./front";
import { OVERHEAD } from "./parts";

/** The capsule of a front of 2077 (ADR-0143, P3a): a metal bay bolted onto the wall over one or two storeys, off its axis, with windows of its own. */

export interface CapsuleSpot {
  readonly u0: number;
  readonly u1: number;
  /** The body's foot and top over the ground floor, and its storeys. */
  readonly y0: number;
  readonly y1: number;
  readonly rows: number;
  /** The lowest the taper under it may reach (m): over `OVERHEAD`, and over the ledge it hangs above. */
  readonly floor: number;
}

/** The body stands out this far, its cap and foot frame a little more; the taper under it, the cap over it (m). */
export const CAPSULE = { out: 0.8, rim: 0.88, taper: 0.45, cap: 0.32, side: 0.1 } as const;

/** What it holds of the wall. */
export const capsuleBounds = (s: CapsuleSpot) => ({ u0: s.u0 - CAPSULE.side, u1: s.u1 + CAPSULE.side, y0: s.y0 - taperOf(s), y1: s.y1 + CAPSULE.cap });

/** The taper under it, shallower over a low ground floor: its foot stays over `OVERHEAD`. */
const taperOf = (s: CapsuleSpot): number => Math.min(CAPSULE.taper, Math.max(0.1, s.y0 - Math.max(OVERHEAD, s.floor)));

export const capsuleFits = (fr: Front, s: CapsuleSpot): boolean => {
  const b = capsuleBounds(s);
  return b.u0 >= 0.15 && b.u1 <= fr.w.length - 0.15 && b.y0 >= OVERHEAD - 1e-6 && b.y1 < fr.f.eave - fr.f.b.base - 0.62 && fr.taken.free(b.u0, b.u1, b.y0, b.y1, CAPSULE.rim);
};

const fract = (v: number): number => v - Math.floor(v);
const single = Math.fround;
const [KX, KY, KS, TURNS] = [single(127.1), single(311.7), single(43758.5453), single(1 / (2 * Math.PI))];

/** A card's sine by its two ways to bring the argument into a turn: truly, or times 1/2π in single precision, whose last bit it loses. */
const sines = (x: number): readonly number[] => {
  const turns = single(x * TURNS);
  return [Math.sin(x), Math.sin((turns - Math.round(turns)) * 2 * Math.PI)];
};

/**
 * The shader's `hash` (`npr/toon-shader.ts`) in single precision, once for each way a card may round its dot product
 * (two products and a sum, or either product fused into it) and reduce its sine. The sine is multiplied by 43 758, so
 * the last bit of its argument gives another number.
 */
export const hashes = (x: number, y: number): readonly number[] =>
  [single(x * KX) + single(y * KY), x * KX + single(y * KY), single(x * KX) + y * KY].flatMap((d) => sines(single(d))).map((s) => fract(single(single(s) * KS)));

/** How far over a threshold a hash stands to count, for the error of a card's own sine. */
export const SURE = 0.03;

/** Does the facade shader light the window in bay `c` of storey `row` at night with this seed (`facadeGlass`), whichever way the card rounds? */
export const litAtNight = (seed: number, c: number, row: number): boolean => {
  const share = 0.34 + 0.28 * fract(seed * 7.7);
  return hashes(row, single(seed * 91)).every((h) => h >= 0.22 + SURE) && hashes(single(c + single(seed * 137)), single(row + single(seed * 137))).every((h) => h >= 1 - share + SURE && h < 1 - SURE);
};

/** A seed that lights the lower window of a capsule (both panes of a wide one) and leaves the upper one dark where it can, one of a building's own. */
export const capsuleSeed = (look: number, panes: number, rows: number): number => {
  const bins = Array.from({ length: 256 }, (_, k) => seedBin(k / 256));
  const lit = bins.filter((s) => Array.from({ length: panes }, (_, c) => litAtNight(s, c, 1)).every(Boolean));
  const dark = lit.filter((s) => rows < 2 || !litAtNight(s, 0, 2));
  const from = dark.length > 0 ? dark : lit;
  return from[(look >>> 8) % from.length]!;
};

export const capsule = (fr: Front, s: CapsuleSpot, colors: FrontColors, lite: boolean): void => {
  const { out, rim, cap } = CAPSULE;
  const { u0, u1, y0, y1, rows } = s;
  const wide = u1 - u0;
  const panes = wide > 3 ? 2 : 1;
  const storey = Math.round(((y1 - y0) / rows) * 10) / 10;
  const seed = capsuleSeed(fr.f.b.look, panes, rows);
  // The shader never lights its ground floor (1.25 storeys): the body starts where that ends, as the tiers do (`vertical-plan.ts`).
  const [v0, v1] = [storey * 1.25, storey * 1.25 + (y1 - y0)];
  const wall = (corners: Parameters<Front["face"]>[0], n: Parameters<Front["face"]>[1], length: number, bay: number) =>
    fr.face(corners, n, colors.metal, { uv: [[0, v0], [length, v0], [length, v1], [0, v1]], meta: wallMeta(storey, bay, WINDOW_STYLE.modern, seed, WALL_DETAIL.metal) });
  wall([[u0, y0, out], [u1, y0, out], [u1, y1, out], [u0, y1, out]], [0, 0, 1], wide, wide / panes);
  wall([[u0, y0, 0], [u0, y0, out], [u0, y1, out], [u0, y1, 0]], [-1, 0, 0], out, out);
  wall([[u1, y0, out], [u1, y0, 0], [u1, y1, 0], [u1, y1, out]], [1, 0, 0], out, out);
  const b = capsuleBounds(s);
  fr.keep("capsule", b.u0, b.u1, b.y0, b.y1, 0, rim);
  // Foot frame, the taper down to the wall, the cap with its lip.
  fr.box("capsule", b.u0, b.u1, y0 - 0.02, y0 + 0.16, rim, colors.dark);
  const t = y0 - 0.02;
  fr.face([[u0 + 0.15, b.y0, 0], [u1 - 0.15, b.y0, 0], [u1, t, out], [u0, t, out]], [0, -out, 0.6 * out], colors.metal);
  for (const [u, inner, n] of [[u0, u0 + 0.15, -1], [u1, u1 - 0.15, 1]] as const) fr.face([[inner, b.y0, 0], [u, t, out], [u, t, 0], [u, t, 0]], [n, -0.3, 0], colors.metal);
  fr.box("capsule", b.u0, b.u1, y1 - 0.04, y1 + 0.1, rim, colors.dark);
  fr.face([[b.u0, y1 + 0.1, rim], [b.u1, y1 + 0.1, rim], [b.u1 - 0.3, b.y1, 0], [b.u0 + 0.3, b.y1, 0]], [0, rim, cap], colors.metal, { meta: fr.grooved });
  for (const [u, inner, n] of [[b.u0, b.u0 + 0.3, -1], [b.u1, b.u1 - 0.3, 1]] as const) fr.face([[u, y1 + 0.1, 0], [u, y1 + 0.1, rim], [inner, b.y1, 0], [inner, b.y1, 0]], [n, 0.8, 0], colors.metal);
  // The light under it, along the foot frame.
  fr.box("glow", u0 + 0.08, u1 - 0.08, y0 + 0.02, y0 + 0.07, rim + 0.005, colors.glow, { from: rim, faces: "" });
  if (lite) return;
  if (rows > 1) {
    const mid = (y0 + y1) / 2;
    fr.box("capsule", u0 - 0.03, u1 + 0.03, mid - 0.09, mid + 0.09, out + 0.05, colors.dark);
  }
  // Ribs up the corners and between the panes, clear of the glass (a tenth of a pane at its sides).
  for (let k = 0; k <= panes; k++) {
    const u = u0 + (wide * k) / panes;
    fr.box("capsule", Math.max(u - 0.06, u0 - 0.02), Math.min(u + 0.06, u1 + 0.02), y0 + 0.16, y1 - 0.04, out + 0.07, colors.light, { from: out - 0.03, faces: "lr" });
  }
  // Two rungs of a service rail beside it.
  fr.box("capsule", u0 + wide * 0.18, u0 + wide * 0.36, y1 + 0.02, y1 + 0.42 - 0.12, rim - 0.2, colors.light, { from: 0.2 });
};
