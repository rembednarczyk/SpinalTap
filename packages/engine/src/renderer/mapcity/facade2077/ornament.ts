import { LATTICE } from "../../../npr/wall-lattice";
import { INSERT_MARK, INSERT_UV, WORN_MARK } from "../../../npr/worn-mark";
import type { Rgba } from "../../mesh-sink";
import { trimMeta } from "../facade-frame";
import type { Uv } from "../sink-ops";
import type { Corner, Front } from "./front";
import { cushion } from "./relief";

/** The small pieces of the vision's fronts (ADR-0143 P3a-3, `kit/detal.js` of the trial): keystones, consoles, volutes, and the net as a lattice of light. */

/** A keystone's half widths at its foot and head, how far it goes under the frame's head and over it, and out past it (m). */
const KEY = { foot: 0.08, head: 0.125, under: 0, over: 0.09, out: 0.05 } as const;

/** A wedge over a window without a hood, in the middle of its frame's head from `y0` to `y1`; `over` it less where a radiator begins there. */
export const keystone = (fr: Front, u: number, y0: number, y1: number, out: number, color: Rgba, over: number = KEY.over): void => {
  const [a, b, o] = [y0 - KEY.under, y1 + over, out + KEY.out];
  if (!fr.taken.free(u - KEY.head, u + KEY.head, a, b, o)) return;
  fr.face([[u - KEY.foot, a, o], [u + KEY.foot, a, o], [u + KEY.head, b, o], [u - KEY.head, b, o]], [0, 0, 1], color);
  for (const s of [-1, 1]) fr.face([[u + s * KEY.foot, a, 0], [u + s * KEY.foot, a, o], [u + s * KEY.head, b, o], [u + s * KEY.head, b, 0]], [s, 0, 0], color);
  fr.keep("key", u - KEY.head, u + KEY.head, a, b, 0, o);
};

/** A console's side from its top to its foot, in shares of how far out and how high it is: the S of a volute over a small one. */
const SIDE = [[1, 0], [1, 0.4], [0.6, 0.56], [0.4, 0.84], [0.14, 1]] as const;

/** A stone console under a balcony that stands out `out` at `y`, `wide` across and `high`: within the bounds the balcony keeps. */
export const scrolled = (fr: Front, u: number, wide: number, y: number, high: number, out: number, color: Rgba): void => {
  const at = (s: number): Corner[] => SIDE.map(([o, t]) => [u + (s * wide) / 2, y - t * high, o * out]);
  const [l, r] = [at(-1), at(1)];
  fr.shell(l.map((p, i) => [p, r[i]!]), color);
  for (const [s, side] of [[-1, l], [1, r]] as const) for (let i = 0; i + 1 < side.length; i++) {
    const [p, q] = [side[i]!, side[i + 1]!];
    fr.face([p, q, [q[0], q[1], 0], [p[0], p[1], 0]], [s, 0, 0], color);
  }
};

/** A little console under a hood: a face in two steps between two flat sides. */
export const bracket = (fr: Front, u: number, wide: number, y: number, high: number, out: number, color: Rgba): void => {
  const at = (s: number): Corner[] => [[u + (s * wide) / 2, y, out], [u + (s * wide) / 2, y - 0.4 * high, 0.86 * out], [u + (s * wide) / 2, y - high, 0.2 * out]];
  const [l, r] = [at(-1), at(1)];
  fr.shell(l.map((p, i) => [p, r[i]!]), color);
  for (const [s, side] of [[-1, l], [1, r]] as const) fr.face([[side[0]![0], y, 0], side[0]!, side[1]!, side[2]!], [s, 0, 0], color);
  fr.keep("console", u - wide / 2, u + wide / 2, y - high, y, 0, out);
};

/** The two volutes of a pilaster's capital, their middles at `y`. */
export const volutes = (fr: Front, u0: number, u1: number, y: number, out: number, color: Rgba): void => {
  const r = Math.min(0.1, (u1 - u0) * 0.24);
  for (const u of [u0 + r * 0.8, u1 - r * 0.8]) cushion(fr, u, y, r, r, out - 0.03, 0.07, color, 6, 2);
  fr.keep("volute", u0 - r * 0.2, u1 + r * 0.2, y - r, y + r, 0, out + 0.04);
};

/** The net of Lublin as a lattice of light over the clinic's roof, one sheet from `u0` to `u1` up from `y0`: the shader draws it (`npr/wall-lattice.ts`). Its light is kept as its threads between the rails and its line cover, no more. */
export const lattice = (fr: Front, part: string, u0: number, u1: number, y0: number, out: number, color: Rgba): void => {
  const [half, mid, y1] = [(u1 - u0) / 2, (u0 + u1) / 2, y0 + LATTICE.high];
  const uv = (s: number, t: number): Uv => [INSERT_UV.step * (Math.floor(mid) + 0.5) + s * half, INSERT_UV.high + (t * LATTICE.high) / 2];
  const [, seed] = trimMeta(fr.f.style.seed);
  fr.face([[u0, y0, out], [u1, y0, out], [u1, y1, out], [u0, y1, out]], [0, 0, 1], [color[0], color[1], color[2], 1], { meta: [Math.round(half * 100) / 1000, seed + WORN_MARK * INSERT_MARK.lattice], uv: [uv(-1, -1), uv(1, -1), uv(1, 1), uv(-1, 1)] });
  const n = Math.max(1, Math.floor((u1 - u0) / (y1 - y0)));
  const wide = (u1 - u0) / n;
  for (let k = 0; k < n; k++) {
    fr.keep(part, u0 + k * wide, u0 + (k + 1) * wide, y0, y1, out - 0.005, out);
    const [cu, cy, s] = [u0 + (k + 0.5) * wide, (y0 + y1) / 2, Math.sqrt(LATTICE.share * wide * (LATTICE.high - 2 * LATTICE.rail)) / 2];
    fr.keep("glow", cu - s, cu + s, cy - s, cy + s, out - 0.005, out, true);
  }
  // Its upper rail is the light along the crown's top.
  fr.keep("line", u0, u1, y1 - LATTICE.core - LATTICE.line / 2, y1 - LATTICE.core + LATTICE.line / 2, out - 0.012, out);
  const y = y1 - LATTICE.core;
  fr.keep("glow", u0, u1, y - LATTICE.line / 2, y + LATTICE.line / 2, out - 0.005, out, true);
};
