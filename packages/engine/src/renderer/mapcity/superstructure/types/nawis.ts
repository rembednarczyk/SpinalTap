import { COLD, CREAM, CYAN, DARK, HONEY, type SuperColors, darker, lighter, rgb } from "../colors";
import { type Pt, type Rgb, type SuperFrame, steps } from "../frame";
import { type Light, bloomDisc, darkPane, litPane, neonLine, rim, sideOn, upright } from "../glow";
import { AD_OFF, type AdWall, adBoard, bearBar, bearBeam, bearBox, footing, mast, railing, tank, ties, washing } from "../parts";
import { type SuperKind, type SuperSize, storeysOf } from "./kind";

/**
 * The overhang (ADR-0143, P3b), 4–6 storeys: stairs turned upside down, each storey nearer the street than the one under
 * it, and struts as steep as the storeys' own edge right under it. The heart is the top storey's eight panes.
 */

export interface NawisSize extends SuperSize {
  /** The field of the ads atlas hung between the inner struts. */
  readonly ad?: number;
}

export const TOP_FLOOR = "top floor";
export const STAIRWELL = "stairwell";

/** Its foot over the roof, how far its lowest storey stands in and its highest comes out over the street (m). */
const FOOT = 1;
const IN = -3;
const OUT = 0.88;
/** Its sides' distance from the front's ends, and how wide the lowest storey is of the highest. */
const EDGE = 0.5;
const WAIST = 0.62;
/** The struts: where the inner two stand (of the storeys' half width), the storeys' own beam. */
const INNER = 0.42;
const STRUT = 0.42;
/** The stairwell's place, of the lowest storey's half width. */
const STAIR = 0.62;

interface Plan {
  readonly n: number;
  readonly c: number;
  readonly back: number;
  /** A storey's height. */
  readonly h: number;
  readonly rise: number;
  /** Storey i's foot, half width and front; the same between storeys. */
  readonly foot: (i: number) => number;
  readonly half: (i: number) => number;
  readonly front: (i: number) => number;
  /** A strut's half spread and place out at height v. */
  readonly spread: (v: number) => number;
  readonly reach: (v: number) => number;
  /** Where the struts end. */
  readonly head: number;
}

const planOf = (length: number, o: SuperSize): Plan => {
  const n = storeysOf(o);
  const h = (o.rise - FOOT - 0.4) / n;
  const wide = length / 2 - EDGE;
  const half = (i: number): number => wide * (WAIST + ((1 - WAIST) * i) / (n - 1));
  const front = (i: number): number => IN + (i * (OUT - IN)) / (n - 1);
  const foot = (i: number): number => FOOT + h * i;
  const [dw, du] = [(front(1) - front(0)) / h, (half(1) - half(0)) / h];
  return {
    n, c: length / 2, back: -Math.min(o.depth, 12.6), h, rise: o.rise, foot, half, front, head: foot(n - 1) - 0.02,
    spread: (v) => half(0) - 0.3 + (v - FOOT) * du,
    reach: (v) => IN - 0.235 + (v - FOOT) * dw,
  };
};

const STRUTS = [-1, -INNER, INNER, 1] as const;
/** Where the side struts stand, from a metre before the back to behind the front ones: no free end of a side beam longer than that. */
const sideStruts = (p: Plan): readonly number[] => steps(p.back + 1, -4.6, Math.max(1, Math.ceil((-3.6 - p.back - 2) / 3.6)));
const strutAt = (p: Plan, k: number, v: number): Pt => [p.c + k * p.spread(v), v, p.reach(v)];

/** How far a sill of the top floor comes out of it (m): the floor itself is as far out over the street as may be. */
const LIP = 0.06;

/** The eight panes of the heart from the left: how wide, and their light; null a dark one. No two neighbours alike. */
const PANES = (warm: Rgb): readonly (readonly [number, Light | null])[] => [
  [1.35, { color: CREAM, strength: 0.95 }], [0.75, { color: HONEY, strength: 0.8 }], [1.7, { color: warm, strength: 1 }], [0.95, null],
  [1.25, { color: CREAM, strength: 0.85 }], [0.7, { color: CYAN, strength: 0.8 }], [1.5, { color: HONEY, strength: 0.95 }], [1.05, null],
];

const topFloor = (fr: SuperFrame, m: SuperColors, u0: number, u1: number, v: number, w: number): void => {
  const panes = PANES(m.warm);
  const k = (u1 - u0 - 0.24) / panes.reduce((sum, [s]) => sum + s, 0);
  const [v0, v1] = [v + 0.46, v + 2.2];
  let u = u0 + 0.12;
  panes.forEach(([s, light], j) => {
    const [a, b] = [u + 0.07, u + s * k - 0.07];
    u += s * k;
    // Each its own home, a wide one with a mullion, every other with a transom, two with a balustrade.
    const look = { between: [a - 0.05, b + 0.05], floor: v, seed: 11 + j, bars: s > 1.4 ? 2 : s > 0.8 ? 1 : 0, transom: j % 2 === 0, rail: j % 4 === 2 } as const;
    const pane = upright(a, b, v0, v1, w + 0.03);
    if (light) litPane(fr, TOP_FLOOR, pane, light, look);
    else darkPane(fr, pane, look);
    fr.part("sill").quad([a - 0.03, v0 - 0.01, w + LIP], [b + 0.03, v0 - 0.01, w + LIP], [b + 0.03, v0 - 0.01, w], [a - 0.03, v0 - 0.01, w], lighter(m.steel));
    fr.quad(...upright(a - 0.03, b + 0.03, v0 - 0.09, v0 - 0.01, w + LIP), m.steel);
  });
};

/** A storey under the top one: dark windows, and the stairwell's weak pane, weaker the lower. */
const lowerFloor = (fr: SuperFrame, m: SuperColors, p: Plan, i: number, u0: number, u1: number, v: number, w: number): void => {
  const n = Math.max(4, Math.round((2 * p.half(i)) / 2.72));
  const q = (u1 - u0) / n;
  for (let j = 0; j < n; j++) {
    const [a, b] = [u0 + q * j + 0.3, u0 + q * (j + 1) - 0.3];
    darkPane(fr, upright(a, b, v + 0.88, v + 1.86, w + 0.03), { between: [a - 0.25, b + 0.25], floor: v, seed: (i * 5 + j * 3) % 32, bars: (i + j) % 3 ? 1 : 2 });
    fr.part("sill").quad(...upright(a - 0.04, b + 0.04, v + 0.78, v + 0.87, w + 0.13), m.steel);
    fr.quad([a - 0.04, v + 0.87, w + 0.13], [b + 0.04, v + 0.87, w + 0.13], [b + 0.04, v + 0.87, w], [a - 0.04, v + 0.87, w], lighter(m.steel));
    // A pier between two windows, a hand out of the wall.
    if (j) fr.part("pilaster").box(u0 + q * j - 0.12, u0 + q * j + 0.12, v + 0.24, v + p.h - 0.28, w, w + 0.09, m.steel, "flr");
  }
  const u = p.c + p.half(0) * STAIR;
  litPane(fr, STAIRWELL, upright(u - 0.3, u + 0.3, v + 0.5, v + 2, w + 0.12), { color: HONEY, strength: 0.22 + 0.16 * i }, { floor: v - 0.6, seed: 2 });
};

const storey = (fr: SuperFrame, m: SuperColors, p: Plan, i: number): void => {
  const [u0, u1, v, w, top] = [p.c - p.half(i), p.c + p.half(i), p.foot(i), p.front(i), i === p.n - 1];
  if (i) {
    bearBox(fr, "beam", u0 + 0.1, u1 - 0.1, v - 0.3, v, w - 0.42, w - 0.14, m.steel, "fbdlr");
    for (const [a, b] of [[u0 + 0.14, u0 + 0.42], [u1 - 0.42, u1 - 0.14]] as const) bearBox(fr, "beam", a, b, v - 0.3, v, p.back + 0.2, w - 0.2, m.steel, "lrdb");
  }
  fr.layer(u0, u1, p.back, w, v, v + p.h);
  fr.part("wall").box(u0, u1, v, v + p.h, p.back, w, m.skin, "flrtbd");
  if (top) topFloor(fr, m, u0, u1, v, w);
  else lowerFloor(fr, m, p, i, u0, u1, v, w);
  for (const [u, s] of [[u1, 1], [u0, -1]] as const) {
    const ribbon = sideOn(u + s * 0.03, s, p.back + 0.6, w - 0.4, v + 1.1, v + 1.72);
    const look = { between: [p.back + 0.3, w - 0.2], floor: v, seed: 20 + i, bars: 2 } as const;
    if (top) litPane(fr, TOP_FLOOR, ribbon, { color: HONEY, strength: 0.6 }, look);
    else darkPane(fr, ribbon, look);
    // The side's plates: a seam between two of them, off the middle by turns.
    const seam = p.back + (w - p.back) * (i % 2 ? 0.36 : 0.62);
    fr.part("seam").quad(...sideOn(u + s * 0.025, s, seam - 0.05, seam + 0.05, v + 0.05, v + p.h - 0.05), lighter(m.steel));
    fr.quad(...sideOn(u + s * 0.02, s, p.back, w, v + 0.62, v + 0.72), m.steel);
  }
  fr.part("cornice").box(u0, u1, v, v + 0.24, w, w + 0.05, m.steel, "ft");
  fr.box(u0, u1, v + p.h - 0.28, v + p.h - 0.08, w, w + 0.05, m.steel, "fd");
};

const AD = { half: 2.7, amber: rgb("#ffb000") } as const;
/** The ad between the inner struts, a little before them, under the top storey. */
const adOf = (p: Plan, cell: number): AdWall => {
  const top = p.foot(p.n - 1) - 0.42;
  const w = Math.max(p.reach(top - AD.half) + 0.34, p.front(p.n - 1) - 0.6);
  return { corners: upright(p.c - AD.half, p.c + AD.half, top - AD.half, top, w + AD_OFF), cell, color: AD.amber };
};
const adHung = (fr: SuperFrame, p: Plan, cell: number): void => {
  const ad = adOf(p, cell);
  const [w, top, under] = [ad.corners[0][2] - AD_OFF, ad.corners[2][1], p.front(p.n - 2)];
  fr.part("hanger");
  for (const u of [p.c - 1.9, p.c + 1.9]) {
    fr.box(u - 0.06, u + 0.06, top - 0.1, p.foot(p.n - 1), w - 0.2, w - 0.08, DARK);
    fr.beam([u, top - AD.half + 0.3, w - 0.16], [u, top - AD.half + 0.3, under], 0.08, 0.08, DARK);
  }
  adBoard(fr, ad);
  bloomDisc(fr, (x, y) => [p.c + x, FOOT + p.h * (p.n - 1.5) + y, under + 0.08], AD.half * 1.5, p.h * 0.62, AD.amber, 0.5, 12);
  bloomDisc(fr, (x, y) => [p.c + x, p.foot(p.n - 1) - 0.33, w - 0.1 + y], AD.half * 1.3, 0.8, AD.amber, 0.6);
};

/** The sky's cold line along the roof, the top storey's two edges and the two outer struts. */
const outline = (fr: SuperFrame, p: Plan): void => {
  const [i, w] = [p.n - 1, p.front(p.n - 1)];
  for (const s of [-1, 1]) {
    const u = p.c + s * (p.half(i) - 0.05);
    rim(fr, u, p.foot(i), u, p.foot(i) + p.h, w + 0.02);
    const at = (v: number, d: number): Pt => [p.c + s * (p.spread(v) + STRUT / 2 - 0.04) + d, v, p.reach(v) + STRUT / 2 + 0.03];
    fr.part("rim").quad(at(0, -0.035), at(0, 0.035), at(p.head, 0.035), at(p.head, -0.035), COLD, { glow: 0.34 });
  }
  rim(fr, p.c - p.half(i), p.rise - 0.44, p.c + p.half(i), p.rise - 0.44, w + 0.07, 0.4);
};

const full = (fr: SuperFrame, m: SuperColors, o: NawisSize, p: Plan): void => {
  footing(fr, p.c - p.half(0), p.c + p.half(0), FOOT, p.back, IN);
  for (const k of STRUTS) bearBeam(fr, "strut", strutAt(p, k, 0), strutAt(p, k, p.head), STRUT, STRUT, m.steel);
  for (const s of [-1, 1]) for (const w of sideStruts(p)) bearBeam(fr, "side strut", [p.c + s * p.spread(0), 0, w], [p.c + s * p.spread(p.head), p.head, w], 0.32, 0.32, m.steel);
  for (let i = 0; i < p.n; i++) storey(fr, m, p, i);
  outline(fr, p);
  const [u0, u1, w, roof] = [p.c - p.half(p.n - 1), p.c + p.half(p.n - 1), p.front(p.n - 1), p.rise - 0.4];
  neonLine(fr, u0 + 0.2, u1 - 0.2, p.foot(p.n - 1) + 0.04, w + 0.06, m.accent);
  tank(fr, p.c + (p.c - EDGE) * 0.5, p.back + 3.4, roof, 1.2, 1.4, darker(m.steel));
  mast(fr, p.c - (p.c - EDGE) * 0.6, p.back + 3, roof, 6.5);
  railing(fr, [[u0 + 0.2, -5], [u0 + 0.2, w - 0.15], [u1 - 0.2, w - 0.15], [u1 - 0.2, -5]], roof, m, { high: 0.36, step: 2.4 });
  washing(fr, u0 + 1, u0 + 4.2, p.rise - 0.05, -3.2);
  if (o.ad !== undefined) adHung(fr, p, o.ad);
  const lift = p.half(0);
  ties(fr, m, { up: { u: p.c - lift - 0.9, w: -6, v: FOOT, by: 1 }, pipes: [p.c + lift - 1.4, IN - 0.3, FOOT + 0.4], coolers: [[p.c + lift + 0.9, 0, -7], [p.c - 1.2, p.foot(1) + 0.24, p.front(1)]] });
};

/** The plain version: the storeys as blocks (three of them from afar), the struts as bars. */
const plain = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  footing(fr, p.c - p.half(0), p.c + p.half(0), FOOT, p.back, IN);
  const n = fr.far ? 3 : p.n;
  const h = (p.h * p.n) / n;
  for (let i = 0; i < n; i++) {
    const t = (i * (p.n - 1)) / (n - 1);
    const [u0, u1, v, w, top] = [p.c - p.half(t), p.c + p.half(t), FOOT + h * i, p.front(t), i === n - 1];
    fr.layer(u0, u1, p.back, w, v, v + h);
    fr.part("wall").box(u0, u1, v, v + h, p.back, w, m.skin, top ? "flrdt" : "flrd");
    if (fr.far) continue;
    if (top) plainTop(fr, m, u0, u1, v, w);
    else darkPane(fr, upright(u0 + 0.35, u1 - 0.35, v + 0.95, v + 1.86, w + 0.03), { between: [u0, u1], floor: v, seed: i, bars: 2 });
    if (top) rim(fr, u0, v + h - 0.05, u1, v + h - 0.05, w + 0.05, 0.5);
    if (i) plainBeams(fr, m, p, u0, u1, v, w);
  }
  for (const k of fr.far ? [-1, 0, 1] : STRUTS) {
    const [a, b] = [strutAt(p, k, 0), strutAt(p, k, p.head)];
    if (fr.far) fr.part("strut").quad([a[0] - 0.2, a[1], a[2] + 0.2], [a[0] + 0.2, a[1], a[2] + 0.2], [b[0] + 0.2, b[1], b[2] + 0.2], [b[0] - 0.2, b[1], b[2] + 0.2], m.steel);
    else bearBar(fr, "strut", a, b, 0.36, m);
  }
  if (fr.far) return;
  for (const s of [-1, 1]) bearBar(fr, "side strut", [p.c + s * p.spread(0), 0, p.back + 1.2], [p.c + s * p.spread(p.head), p.head, p.back + 1.2], 0.32, m);
  neonLine(fr, p.c - p.half(n - 1) + 0.2, p.c + p.half(n - 1) - 0.2, p.foot(n - 1) + 0.04, p.front(n - 1) + 0.06, m.accent);
  mast(fr, p.c - (p.c - EDGE) * 0.6, p.back + 3, p.rise - 0.4, 4);
};

/** The heart on a phone: three panes of it, no two alike. */
const plainTop = (fr: SuperFrame, m: SuperColors, u0: number, u1: number, v: number, w: number): void => {
  const at = steps(u0 + 0.35, u1 - 0.35, 3);
  ([[m.warm, 0.95], [CREAM, 0.75], [HONEY, 0.85]] as const).forEach(([color, strength], i) => litPane(fr, TOP_FLOOR, upright(at[i]! + 0.06, at[i + 1]! - 0.06, v + 0.6, v + 2.1, w + 0.03), { color, strength }, { floor: v, seed: 11 + i, bars: 1, transom: true }));
};

const plainBeams = (fr: SuperFrame, m: SuperColors, p: Plan, u0: number, u1: number, v: number, w: number): void => {
  fr.bears("beam", () => {
    for (const [a, b, c, d] of [[u0 + 0.1, u1 - 0.1, w - 0.42, w - 0.14], [u0 + 0.14, u0 + 0.42, p.back + 0.2, w - 0.4], [u1 - 0.42, u1 - 0.14, p.back + 0.2, w - 0.4]] as const) fr.quad([a, v - 0.06, c], [b, v - 0.06, c], [b, v - 0.06, d], [a, v - 0.06, d], m.steel);
  });
};

export const nawis: SuperKind<NawisSize> = {
  type: "nawis",
  heart: () => TOP_FLOOR,
  lesser: [STAIRWELL],
  draw: (fr, m, o) => {
    const p = planOf(fr.length, o);
    if (fr.full) full(fr, m, o, p);
    else plain(fr, m, p);
  },
  envelope: (length, _, o) => {
    const p = planOf(length, o);
    const half = p.half(p.n - 1);
    return { adWall: o.ad === undefined ? null : adOf(p, o.ad), roofPad: { u0: p.c - half, u1: p.c + half, w0: p.back, w1: p.front(p.n - 1), v: o.rise - 0.4 } };
  },
};
