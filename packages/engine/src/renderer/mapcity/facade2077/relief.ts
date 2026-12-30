import type { Rgba } from "../../mesh-sink";
import type { Uv } from "../sink-ops";
import type { Corner, Front } from "./front";

/** The round pieces of the ornament on a front of 2077 (ADR-0143 P3a-3), as the vision's kit has them: limbs, scrolls, discs. */

/** A point of a limb: along the wall, up it, out over the limb's foot, and half its width (m). */
export type Joint = readonly [number, number, number, number];

/** A limb in relief through its joints: three corners across, its edges on the ground at `foot`, its back so high as it is wide. */
export const limb = (fr: Front, joints: readonly Joint[], foot: number, color: Rgba, high = 0.8, meta?: Uv): void => {
  const n = joints.length;
  fr.shell(joints.map(([u, y, z, r], i): Corner[] => {
    const [a, b] = [joints[Math.max(i - 1, 0)]!, joints[Math.min(i + 1, n - 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [su, sy] = [(-(b[1] - a[1]) / l) * r, ((b[0] - a[0]) / l) * r];
    return [[u + su, y + sy, foot + Math.max(0, z)], [u, y, foot + Math.max(0, z) + high * r], [u - su, y - sy, foot + Math.max(0, z)]];
  }), color, false, meta);
};

/** A curl's turns and how small it ends, in shares of its first radius. */
const CURL = { turns: 1.15, least: 0.3, steps: 5 } as const;

/** A scroll from `a` to `b`, curled in at both ends: to one side (a C) or to either (an S). `bulge`: how far its back stands off the straight line, `wide` half its width at the middle. */
export const scroll = (fr: Front, a: readonly [number, number], b: readonly [number, number], o: { readonly side: -1 | 1; readonly s?: boolean; readonly curl: number; readonly bulge: number; readonly wide: number; readonly foot: number; readonly steps?: number; readonly turns?: number }, color: Rgba, meta?: Uv): void => {
  const steps = o.steps ?? CURL.steps;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long] as const;
  const n = [-d[1], d[0]] as const;
  const end = (p: readonly [number, number], side: number, sense: number): Joint[] => Array.from({ length: steps }, (_, k) => {
    const t = (k + 1) / steps;
    const turn = sense * t * (o.turns ?? CURL.turns) * 2 * Math.PI;
    const r = o.curl * (1 - (1 - CURL.least) * t);
    const [x, y] = [-side * n[0], -side * n[1]];
    return [p[0] + side * n[0] * o.curl + r * (x * Math.cos(turn) - y * Math.sin(turn)), p[1] + side * n[1] * o.curl + r * (x * Math.sin(turn) + y * Math.cos(turn)), 0, o.wide * (1 - 0.45 * t)];
  });
  const [sa, sb] = [o.side, o.s ? -o.side : o.side];
  const back = [0, 1, 2, 3, 4].map((k): Joint => {
    const t = k / 4;
    const off = -o.bulge * (o.s ? Math.sin(2 * Math.PI * t) : Math.sin(Math.PI * t)) * o.side;
    return [a[0] + (b[0] - a[0]) * t + n[0] * off, a[1] + (b[1] - a[1]) * t + n[1] * off, 0, o.wide * (1 + 0.25 * Math.sin(Math.PI * t))];
  });
  limb(fr, [...end(a, sa, -sa).reverse(), ...back, ...end(b, sb, sb)], o.foot, color, 0.8, meta);
};

/** The joints of a coil round (u, y) from its outer end in: from radius `r` at the angle `from`, `turns` of it (against the clock above nought), growing thinner as it goes. */
export const coil = (u: number, y: number, r: number, from: number, turns: number, wide: number, steps: number): Joint[] => Array.from({ length: steps + 1 }, (_, k): Joint => {
  const t = k / steps;
  const [q, a] = [r * (1 - 0.72 * t), from + 2 * Math.PI * turns * t];
  return [u + q * Math.cos(a), y + q * Math.sin(a), 0, wide * (1 - 0.5 * t)];
});

/** An oval cushion: rings from its edge at `foot` in to its middle, `high` over it. */
export const cushion = (fr: Front, u: number, y: number, a: number, b: number, foot: number, high: number, color: Rgba, sides = 20, rings = 4, meta?: Uv): void =>
  fr.shell(Array.from({ length: rings }, (_, j) => {
    const q = 1 - j / (rings - 1);
    return Array.from({ length: sides }, (_, i): Corner => [u + a * q * Math.cos((2 * Math.PI * i) / sides), y + b * q * Math.sin((2 * Math.PI * i) / sides), foot + high * Math.sqrt(1 - 0.98 * q * q)]);
  }), color, true, meta);

/** A turned piece standing on `y`, its axis `out` from the wall: its radius at each height over its foot; from `back` behind its sides round its front, for from along the wall one sees past them. */
export const turnedPiece = (fr: Front, u: number, y: number, out: number, rows: readonly (readonly [number, number])[], sides: number, back: number, color: Rgba): void =>
  fr.shell(rows.map(([r, up]): Corner[] => Array.from({ length: sides + 1 }, (_, i) => {
    const t = Math.PI + back - ((Math.PI + 2 * back) * i) / sides;
    return [u + Math.cos(t) * r, y + up, out + Math.sin(t) * r];
  })), color, false, fr.clean, true);
