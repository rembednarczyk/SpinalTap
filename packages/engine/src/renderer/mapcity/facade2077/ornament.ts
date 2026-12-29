import { NET_TILES } from "../../../npr/wall-wear-pattern";
import type { Rgba } from "../../mesh-sink";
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

/** How wide a lit outline is to the pale threads: as wide, the front had more light than its fiftieth. */
const LIT_THREAD = 0.56;

/** The net of Lublin as a lattice of light over the clinic's roof: a star, hearts and a ring by turns, one to a square: their outlines lit in `color`, the spokes and the inner rings and the two lines the squares hang between of metal in its colour (`thin`). `lite`: half the corners, no spokes. */
export const lattice = (fr: Front, part: string, u0: number, u1: number, y0: number, y1: number, out: number, thread: number, color: Rgba, thin: Rgba, first: number, lite: boolean): void => {
  const n = Math.max(1, Math.round((u1 - u0) / (y1 - y0)));
  const [hu, hy] = [(u1 - u0) / (2 * n), (y1 - y0) / 2];
  // A frame all round, of the threads' pale metal.
  const rim = (o: number): [number, number, number][] => [[u0 - o, y0 - o, out], [u1 + o, y0 - o, out], [u1 + o, y1 + o, out], [u0 - o, y1 + o, out]];
  fr.ribbon(rim(-0.028).map((p, i) => [p, rim(0.028)[i]!] as const), thin, true);
  for (let k = 0; k < n; k++) {
    const [cu, cy] = [u0 + (2 * k + 1) * hu, y0 + hy];
    let lit = 0;
    for (const l of NET_TILES[(k + first) % 3]!.lines) {
      const step = l.p.length > 16 ? (lite ? 7 : 4) : 1;
      if (lite && l.p.length < 5) continue;
      const p = l.p.filter((_, i) => i % step === 0).map(([x, y]): readonly [number, number] => [cu + x * hu, cy + y * hy]);
      const m = p.length;
      const outline = l.closed && l.wide === 1;
      const half = (thread * l.wide * (outline ? LIT_THREAD : 1)) / 2;
      fr.ribbon(p.map(([x, y], i) => {
        const [a, b] = l.closed ? [p[(i + m - 1) % m]!, p[(i + 1) % m]!] : [p[Math.max(i - 1, 0)]!, p[Math.min(i + 1, m - 1)]!];
        const [q, r] = [[x - a[0], y - a[1]], [b[0] - x, b[1] - y]] as const;
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const [nu, ny] = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
        const e = Math.hypot(...r) > 1e-9 ? r : q;
        const w = half * Math.min(1.7, 1 / Math.max(Math.abs((-e[1] * nu + e[0] * ny) / (Math.hypot(...e) || 1)), 0.4));
        if (outline) lit += Math.hypot(...r) * 2 * half;
        return [[x - nu * w, y - ny * w, out], [x + nu * w, y + ny * w, out]] as const;
      }), outline ? color : thin, l.closed);
    }
    fr.keep(part, cu - hu, cu + hu, y0, y1, out - 0.005, out);
    // As much light as its threads cover, no more.
    const s = Math.sqrt(lit) / 2;
    fr.keep("glow", cu - s, cu + s, cy - s, cy + s, out - 0.005, out, true);
  }
};
