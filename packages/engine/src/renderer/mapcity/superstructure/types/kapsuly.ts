import { COLD, CREAM, HONEY, PINK, type SuperColors, darker } from "../colors";
import { type Pt, type Rgb, type SuperFrame, mix, scale, steps } from "../frame";
import { lamp, litPane, mirrored, neonLine, person, rim, rimSide, sideOn, upright } from "../glow";
import { bearBox, footing, ladder, mast, post, tank, ties } from "../parts";
import { type SuperKind, type SuperSize, storeysOf } from "./kind";

/**
 * The capsule hotel (ADR-0143, P3b), 2–6 storeys: a rack with a row of capsules a storey, the top corner by the open side
 * left empty, one capsule pulled out over the street. The heart is the few capsules with somebody in.
 */

export interface KapsulySize extends SuperSize {
  /** The open side, whose capsules show: -1 left, 1 right. */
  readonly open: -1 | 1;
  readonly span?: readonly [number, number];
  /** How far back each storey goes (w of its back wall), where the outline asks for its own. */
  readonly backs?: readonly number[];
}

export const CAPSULES = "capsules";

/**
 * The rack's foot over the roof, its front, its shelves' edge before it, how far the pulled capsule comes out (m). The
 * hotel's own crown (P3a-2: vases on an attic, up to 3.05 m) takes the roof's edge back to -0.7, so the rack stands
 * behind it and the pulled capsule comes out over it.
 */
const FOOT = 0.8;
const FRONT = -0.95;
const EDGE = FRONT + 0.12;
const PULLED = 1.35;

interface Plan {
  readonly g0: number;
  readonly g1: number;
  readonly rows: number;
  /** A row's height. */
  readonly h: number;
  readonly cols: number;
  readonly b: number;
  readonly axes: readonly number[];
  readonly backs: readonly number[];
  readonly open: -1 | 1;
  readonly rise: number;
  /** The pulled capsule's column and row. */
  readonly out: readonly [number, number];
}

const planOf = (length: number, o: KapsulySize): Plan => {
  const [g0, g1] = o.span ?? [0.12, length - 0.12];
  const rows = storeysOf(o);
  const cols = Math.max(2, Math.round((g1 - g0) / o.bay));
  const backs = o.backs ?? Array.from({ length: rows }, (_, j) => -Math.max(4.4, Math.min(o.depth, 14) * (1 - (0.45 * j) / Math.max(1, rows - 1))));
  return { g0, g1, rows, h: (o.rise - FOOT - 0.2) / rows, cols, b: (g1 - g0) / cols, axes: steps(g0, g1, cols), backs, open: o.open, rise: o.rise, out: [o.open < 0 ? 0 : cols - 1, Math.max(0, rows - 2)] };
};

const isOut = (p: Plan, i: number, j: number): boolean => i === p.out[0] && j === p.out[1];
/** The empty cell: the top corner by the open side. */
const isEmpty = (p: Plan, i: number, j: number): boolean => j === p.rows - 1 && i === (p.open < 0 ? 0 : p.cols - 1);

/** The top row without the empty cell, `past` its own ends; and that cell. */
const topSpan = (p: Plan, past: number): readonly [number, number] => (p.open < 0 ? [p.axes[1]!, p.g1 + past] : [p.g0 - past, p.axes.at(-2)!]);
const emptySpan = (p: Plan): readonly [number, number] => (p.open < 0 ? [p.g0 - 0.05, p.axes[1]!] : [p.axes.at(-2)!, p.g1 + 0.05]);

/** Who is in: 1 and 2 with a guest seen, 3 honey, 4 pink; 0 nobody. Counted from the open side. */
const lodger = (p: Plan, i: number, j: number): number => {
  const from = p.open < 0 ? i : p.cols - 1 - i;
  return [[0, Math.max(0, p.rows - 2)], [1, p.rows - 1], [p.cols - 1, 0], [p.cols - 1, Math.max(1, p.rows - 2)]].findIndex(([x, y]) => x === from && y === j) + 1;
};

const LIGHTS = (warm: Rgb): readonly (readonly [Rgb, number, number])[] => [[warm, 1.05, 0.38], [CREAM, 1, 0.38], [HONEY, 0.95, 0.38], [PINK, 0.8, 0.3]];

/** A point of a capsule's cell: across from its middle, up from its foot, out of its face. */
type InCell = (x: number, y: number, off: number) => Pt;

/** One capsule: a bevelled drum, its face and its round window. */
const capsule = (fr: SuperFrame, m: SuperColors, p: Plan, on: InCell, shade: number, guest: number): void => {
  const [a, h, f] = [p.b / 2 - 0.14, p.h - 0.34, 0.5];
  const edge = [[-a + f, 0], [a - f, 0], [a, f], [a, h - f], [a - f, h], [-a + f, h], [-a, h - f], [-a, f]] as const;
  const front = edge.map(([x, y]) => on(x, y + 0.05, 0));
  const skin = scale(mix(m.skin, m.steel, shade), 1.35);
  fr.part("capsule");
  const back = edge.map(([x, y]) => on(x, y + 0.05, -1.6));
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    fr.quad(front[i]!, back[i]!, back[j]!, front[j]!, darker(skin));
  }
  fr.fan(front, skin);
  const [r, mid] = [guest ? 0.92 : 0.6, h / 2 + 0.05];
  const v = on(0, mid, 0)[1];
  const pane = Array.from({ length: 10 }, (_, i) => on(Math.cos(((i + 0.5) / 10) * Math.PI * 2) * Math.min(r * 1.35, a - 0.08), mid + Math.sin(((i + 0.5) / 10) * Math.PI * 2) * r, 0.03));
  if (!guest) {
    const us = pane.map((q) => q[0]);
    fr.part("dark capsule").fan(pane, mirrored(Math.min(...us), Math.max(...us), v - r, v + r));
    return;
  }
  const [color, strength, floor] = LIGHTS(m.warm)[guest - 1]!;
  litPane(fr, CAPSULES, pane, { color, strength, floor }, [v - r, v + r]);
  lodging(fr, on, mid, r, guest);
};

/** Inside a lit capsule: a bunk, a shelf, a curtain's rail, a lamp, and in two of them somebody. */
const lodging = (fr: SuperFrame, on: InCell, mid: number, r: number, guest: number): void => {
  const patch = (a: number, b: number, c: number, d: number): void => fr.quad(on(a, c, 0.05), on(b, c, 0.05), on(b, d, 0.05), on(a, d, 0.05), [0.07, 0.05, 0.06]);
  const odd = guest % 2 === 1;
  fr.part("bunk");
  patch(-r * 1.2, r * 1.2, mid - r * 0.52, mid - r * 0.34);
  if (guest !== 1) patch(r * 0.45, r * 1.22, mid + r * 0.12, mid + r * 0.2);
  patch(odd ? -r * 0.62 : r * 0.3, odd ? -r * 0.56 : r * 0.36, mid - r * 0.9, mid + r * 0.9);
  lamp(fr, (x, y) => on((odd ? 0.5 : -0.62) + x, mid + r * 0.5 + y, 0.05), 0.085);
  if (guest < 3) person(fr, (x, y) => on(x + (guest === 1 ? -0.12 : 0.2), mid - r * 0.42 + y, 0.065), { pose: "bend", high: guest === 1 ? 1.15 : 1.02, mirror: guest !== 1 });
};

/** The rack's posts and shelves; a deck of the top in part. */
const rack = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  for (const u of p.axes) for (const w of [FRONT, -3]) post(fr, u, w, 0, p.rise - 0.25, m, 0.2);
  footing(fr, p.g0, p.g1, FOOT, p.backs[0]!, FRONT - 0.3);
  for (let j = 0; j <= p.rows; j++) {
    const v = FOOT + p.h * j;
    const roof = j === p.rows;
    // The top one stops at the empty cell: there the sky shows between the posts, under a bare frame.
    const [a, b] = roof ? topSpan(p, 0.05) : [p.g0 - 0.05, p.g1 + 0.05];
    bearBox(fr, "shelf", a, b, v - 0.16, v, roof ? -3.1 : p.backs[j]!, EDGE, m.steel, roof ? "fblrd" : "flrtd");
  }
  const [u0, u1, v] = [...emptySpan(p), FOOT + p.h * p.rows];
  for (const w of [EDGE - 0.16, -3.08]) bearBox(fr, "frame", u0, u1, v - 0.16, v, w, w + 0.16, m.steel, "fbtd");
};

/** The walls behind the capsules, storey by storey, and the capsules of the open side. */
const walls = (fr: SuperFrame, m: SuperColors, p: Plan, j: number): void => {
  const [v0, v1, back, front] = [FOOT + p.h * j, FOOT + p.h * (j + 1) - 0.16, p.backs[j]!, FRONT - 1.6];
  const top = j === p.rows - 1;
  const left = p.open < 0;
  const a = top && left ? p.axes[1]! : p.g0 + 0.12;
  const b = top && !left ? p.axes.at(-2)! : p.g1 - 0.12;
  const skin = scale(m.skin, 0.62);
  fr.part("wall").box(a, b, v0, v1, back, front, skin, `fbt${left ? "r" : "l"}`);
  const u = left ? a : b;
  const side = (w0: number, w1: number, bay: number, paint: Rgb, off = 0): void => {
    const x = u + (left ? -off : off);
    if (left) fr.wall([x, w0], [x, w1], v0, v1, paint, bay);
    else fr.wall([x, w1], [x, w0], v0, v1, paint, bay);
  };
  // The closed side: a band by each shelf and a seam between its plates, for it stands bare over the roofs next door.
  const [far, s] = [left ? b : a, left ? 1 : -1];
  fr.part("seam").quad(...sideOn(far + s * 0.02, s, back, front, v1 - 0.34, v1 - 0.22), m.steel);
  fr.quad(...sideOn(far + s * 0.02, s, back * 0.45 - 0.05, back * 0.45 + 0.05, v0, v1 - 0.34), m.steel);
  if (top) return side(back, front, p.b, scale(m.skin, 0.8));
  fr.box(a, b, v0, v1, back, front, skin, left ? "l" : "r");
  const n = Math.min(5, Math.floor((-back - 1.8) / p.b));
  for (let i = 0; i < n; i++) {
    if ((i * 3 + j * 2) % 7 === 4) continue;
    const w = front - 0.1 - p.b * (i + 0.5);
    capsule(fr, m, p, (x, y, off) => (left ? [u + 0.02 - off, v0 + y, w + x] : [u - 0.02 + off, v0 + y, w - x]), (((i * 3 + j) * 37) % 10) / 30, 0);
  }
  if (-back - 1.8 - n * p.b > 3) side(back, front - 0.1 - p.b * n, 2.94, skin, 0.02);
};

/** The pulled capsule's two girders, held by the shelf they run under. */
const carriers = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const [i, j] = p.out;
  const [u0, u1, v] = [p.axes[i]!, p.axes[i + 1]!, FOOT + p.h * j];
  for (const u of [u0 + p.b * 0.2, u1 - p.b * 0.2]) bearBox(fr, "girder", u - 0.1, u + 0.1, v - 0.36, v - 0.14, FRONT - 0.9, FRONT + PULLED - 0.1, m.steel, "flrd");
  fr.layer(u0 + 0.14, u1 - 0.14, FRONT - 1.7, FRONT + PULLED, v - 0.14, v + p.h);
};

const full = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  rack(fr, m, p);
  carriers(fr, m, p);
  for (let j = 0; j < p.rows; j++) {
    const v = FOOT + p.h * j;
    fr.layer(p.g0, p.g1, p.backs[j]!, FRONT - 1.7, v, v + p.h);
    for (let i = 0; i < p.cols; i++) {
      if (isEmpty(p, i, j)) continue;
      const out = isOut(p, i, j) ? PULLED : 0;
      capsule(fr, m, p, (x, y, off) => [p.axes[i]! + p.b / 2 + x, v + y, FRONT + 0.02 + out + off], (((i + j * 3) * 37) % 10) / 30, lodger(p, i, j));
    }
    walls(fr, m, p, j);
  }
  const left = p.open < 0;
  const paint = scale(m.accent, 0.6);
  ladder(fr, p.axes[left ? p.cols - 1 : 1]!, EDGE + 0.03, FOOT, p.rise - 0.4, paint, 0.55, 0.2);
  crownLine(fr, m, p);
  outline(fr, p);
  const u = left ? p.g1 - 1.6 : p.g0 + 1.6;
  mast(fr, u, -3.6, p.rise - 0.25, 4.6);
  tank(fr, left ? u - 2.6 : u + 2.6, -3.2, p.rise - 0.36, 0.85, 1.4, darker(m.skin));
  const [top, under] = [p.backs[p.rows - 1]!, p.backs[Math.max(0, p.rows - 2)]!];
  ties(fr, m, {
    up: { u: left ? p.g1 - 1.2 : p.g0 + 1.2, w: p.backs[0]! - 0.6, v: FOOT, by: p.open },
    pipes: [left ? p.axes.at(-2)! + 0.4 : p.axes[1]! - 0.8, EDGE + 0.01, FOOT + p.h],
    coolers: [[p.axes[left ? 1 : 0]! + 0.6, FOOT + p.h * (p.rows - 1), top - 1.2 > under ? top - 0.5 : -2]],
  });
};

const crownLine = (fr: SuperFrame, m: SuperColors, p: Plan): void => neonLine(fr, p.axes[p.open < 0 ? 1 : 0]!, p.open < 0 ? p.g1 : p.axes.at(-2)!, p.rise - 0.3, EDGE + 0.03, m.accent);

/** The sky's cold line on the rack's outer posts, over the empty cell, back along the open side and round the pulled capsule: the outline from the street. */
const outline = (fr: SuperFrame, p: Plan): void => {
  const [u0, u1] = emptySpan(p);
  const [near, v] = [EDGE + 0.03, FOOT + p.h * p.rows];
  for (const u of [p.g0, p.g1]) rim(fr, u, 0.2, u, v, near, 0.36);
  rim(fr, u0, v - 0.04, u1, v - 0.04, near, 0.4);
  if (!fr.full) return;
  const side = p.open < 0 ? p.g0 - 0.07 : p.g1 + 0.07;
  for (let j = 1; j < p.rows; j++) rimSide(fr, side, p.open, p.backs[j]!, EDGE, FOOT + p.h * j - 0.1, FOOT + p.h * j - 0.03, 0.36);
  const [i, j] = p.out;
  const [a, h, f, c, foot] = [p.b / 2 - 0.14, p.h - 0.34, 0.5, p.axes[i]! + p.b / 2, FOOT + p.h * j + 0.05];
  const edge = [[-a + f, 0], [-a, f], [-a, h - f], [-a + f, h], [a - f, h], [a, h - f], [a, f], [a - f, 0]] as const;
  const w = FRONT + 0.05 + PULLED;
  fr.part("rim");
  for (let k = 0; k < 7; k++) {
    const [[x0, y0], [x1, y1]] = [edge[k]!, edge[k + 1]!];
    const inner = (x: number, y: number): Pt => [c + x * (1 - 0.07 / a), foot + h / 2 + (y - h / 2) * (1 - 0.14 / h), w];
    fr.quad([c + x0, foot + y0, w], inner(x0, y0), inner(x1, y1), [c + x1, foot + y1, w], COLD, { glow: 0.34 });
  }
};

/** The plain version: the storeys in up to three steps, the pulled capsule, and flat windows of the heart. */
const plain = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { rows, axes, backs } = p;
  const left = p.open < 0;
  const at = (j: number): number => FOOT + p.h * j;
  const low = rows > 3 ? Math.ceil(rows * 0.55) : 1;
  const blocks = (rows === 2 ? [[0, 1], [1, 2]] : [[0, low], [low, rows - 1], [rows - 1, rows]]).filter(([a, b]) => b! > a!) as [number, number][];
  const [f, skin] = [FRONT - 0.1, scale(m.skin, 0.75)];
  footing(fr, p.g0 + 0.1, p.g1 - 0.1, FOOT, backs[0]! + 0.3, FRONT - 0.3, "f");
  for (const [a, b] of blocks) {
    const top = b === rows;
    const [u0, u1] = [top && left ? axes[1]! : p.g0 + 0.1, top && !left ? axes.at(-2)! : p.g1 - 0.1];
    const [back, v0, v1] = [backs[a]!, at(a), top ? p.rise - 0.25 : at(b)];
    fr.layer(u0, u1, Math.max(back, backs[0]! + 0.3), FRONT - 0.3, v0, v1);
    fr.part("wall").wall([u0, f], [u1, f], v0, v1, skin, p.b, fr.far ? 1 : b - a);
    if (left) fr.wall([u0, back], [u0, f], v0, v1, skin, p.b);
    else fr.wall([u1, f], [u1, back], v0, v1, skin, p.b);
    fr.box(u0, u1, v0, v1, back, f, skin, `${left ? "r" : "l"}t${fr.far ? "" : "b"}`);
  }
  const [i, j] = p.out;
  const [u0, u1, v] = [axes[i]! + 0.14, axes[i + 1]! - 0.14, at(j)];
  fr.part("capsule").box(u0, u1, v, at(j + 1) - 0.2, f, FRONT + PULLED, m.skin, fr.far ? "flr" : "flrtd");
  litPane(fr, CAPSULES, upright(u0 + 0.5, u1 - 0.5, v + 0.6, v + p.h - 0.9, FRONT + PULLED + 0.02), { color: m.warm, strength: 0.8, floor: 0.5 });
  if (fr.far) return;
  for (const u of [u0 + 0.3, u1 - 0.3]) bearBox(fr, "girder", u - 0.1, u + 0.1, v - 0.3, v - 0.05, f - 0.2, FRONT + PULLED - 0.1, m.steel, "lr");
  fr.layer(u0, u1, FRONT - 1, FRONT + PULLED, v, v + p.h - 0.2);
  for (const u of p.cols < 4 ? axes : [axes[0]!, axes[1]!, axes.at(-2)!, axes.at(-1)!]) bearBox(fr, "post", u - 0.1, u + 0.1, 0, p.rise - 0.02, FRONT - 0.1, FRONT + 0.1, m.steel, u < (p.g0 + p.g1) / 2 ? "fr" : "fl");
  for (let k = 0; k <= rows; k++) fr.bears("shelf", () => fr.quad(...upright(p.g0, p.g1, at(k) - 0.16, at(k), EDGE), m.steel));
  plainWindows(fr, m, p);
  crownLine(fr, m, p);
  outline(fr, p);
  mast(fr, left ? p.g1 - 1.6 : p.g0 + 1.6, -3.6, p.rise - 0.25, 3.6);
};

/** Up to seven six-sided windows from the top row down, three of them lit as in the full version: two warm, one pink. */
const plainWindows = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  let n = 0;
  for (let k = p.rows - 1; k >= 0; k--) for (let q = 0; q < p.cols && n < 7; q++) {
    if (isOut(p, q, k) || isEmpty(p, q, k)) continue;
    n++;
    const [u, v] = [p.axes[q]! + p.b / 2, FOOT + p.h * (k + 0.5)];
    const pane = Array.from({ length: 6 }, (_, z): Pt => [u + Math.cos(((z + 0.5) * Math.PI) / 3) * Math.min(0.95, p.b / 2 - 0.15), v + Math.sin(((z + 0.5) * Math.PI) / 3) * 0.72, EDGE + 0.03]);
    if (n === 3 || n >= 5 && n < 7) litPane(fr, CAPSULES, pane, { color: n === 6 ? PINK : n === 5 ? CREAM : m.warm, strength: 0.85, floor: 0.4 });
    else fr.part("dark capsule").fan(pane, mirrored(u - 0.9, u + 0.9, v - 0.7, v + 0.7));
  }
};

export const kapsuly: SuperKind<KapsulySize> = {
  type: "kapsuly",
  heart: () => CAPSULES,
  lesser: [],
  draw: (fr, m, o) => (fr.full ? full : plain)(fr, m, planOf(fr.length, o)),
  envelope: () => ({ adWall: null, roofPad: null }),
};
