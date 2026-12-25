import { CREAM, CYAN, DARK, GRIMY, HONEY, PINK, type SuperColors, darker } from "../colors";
import { type Pt, type Rgb, type SuperFrame } from "../frame";
import { type Light, bar, bloomDisc, bloomStrip, lamp, litPane, person, plant, sideOn, skyward } from "../glow";
import { bracket, brass, deck, railing } from "../parts";

/** The conservatory on the merchants' gallery (ADR-0143, P3b): the heart of its house, an iron shell with one row of upright panes and rows of the vault over them. */

/** The room it lights. */
export const CONSERVATORY = "conservatory";

export interface Greenhouse {
  readonly u0: number;
  readonly u1: number;
  readonly depth: number;
  /** The gallery's top it stands on. */
  readonly foot: number;
}

/** Its front (m from the street wall's face), and the deck's before it: further out it would hide the panes from the pavement. */
const FRONT = -1.15;
const LEDGE = -0.5;
/** The deck's thickness and the upright panes' height. */
const FLOOR = 0.16;
const PANE = 2.1;
/** The vault's flattening. */
const FLAT = 0.8 * 1.25;
const PANES = 6;

const L = (color: Rgb, strength: number): Light => ({ color, strength, floor: 0.55 });
/** The panes row by row from the front's foot up over the vault: honey and cream, one pink, one cyan, the grimy ones nobody washed. */
const rows = (warm: Rgb): readonly (readonly Light[])[] => [
  [L(CREAM, 0.9), L(HONEY, 0.85), L(PINK, 0.8), L(CREAM, 1), L(GRIMY, 0.5), L(warm, 0.9)],
  [L(GRIMY, 0.55), L(CREAM, 0.95), L(warm, 0.85), L(CYAN, 0.85), L(CREAM, 0.9), L(GRIMY, 0.42)],
  [L(HONEY, 0.6), L(GRIMY, 0.5), L(CREAM, 0.8), L(warm, 0.7), L(GRIMY, 0.38), L(HONEY, 0.55)],
];

const back = (depth: number): number => -Math.min(6.6, depth - 0.45);

/** The shell's outline across: (w, v) from the front's foot up, over the vault and down to the back's foot. */
const profile = (w0: number): (readonly [number, number])[] => {
  const [r, c] = [(FRONT - w0) / 2, (w0 + FRONT) / 2];
  const pts: (readonly [number, number])[] = [[FRONT, 0], [FRONT, PANE]];
  for (let i = 1; i <= 6; i++) pts.push([c + Math.cos((i / 6) * Math.PI) * r, PANE + Math.sin((i / 6) * Math.PI) * r * FLAT]);
  pts.push([w0, 0]);
  return pts;
};

const shell = (fr: SuperFrame, m: SuperColors, u0: number, u1: number, v: number, w0: number): void => {
  const pts = profile(w0);
  const iron = darker(m.steel);
  fr.part("shell");
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[w, y], [x, z]] = [pts[i]!, pts[i + 1]!];
    fr.quad([u0, v + y, w], [u1, v + y, w], [u1, v + z, x], [u0, v + z, x], iron);
  }
  for (const [u, s] of [[u1, 1], [u0, -1]] as const) {
    const end = pts.map(([w, y]): Pt => [u, v + y, w]);
    // The outline runs up the front and down the back: clockwise as seen from the right.
    fr.fan(s > 0 ? end.reverse() : end, iron);
  }
  const ridge = v + PANE + ((FRONT - w0) / 2) * FLAT;
  fr.part("ridge").box(u0 - 0.1, u1 + 0.1, ridge - 0.04, ridge + 0.14, (w0 + FRONT) / 2 - 0.12, (w0 + FRONT) / 2 + 0.12, m.steel, "fblr");
};

/** The panes, 3 cm off the shell: its ribs are the gaps between them. */
const panes = (fr: SuperFrame, m: SuperColors, u0: number, u1: number, v: number, w0: number): void => {
  const pts = profile(w0);
  const lights = rows(m.warm);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[w, y], [x, z]] = [pts[i]!, pts[i + 1]!];
    const [dw, dy] = [x - w, z - y];
    const l = Math.hypot(dw, dy);
    const [nw, nv, e] = [(dy / l) * 0.03, (-dw / l) * 0.03, Math.min(0.07 / l, 0.2)];
    for (let j = 0; j < PANES; j++) {
      const [a, b] = [u0 + ((u1 - u0) * j) / PANES + 0.04, u0 + ((u1 - u0) * (j + 1)) / PANES - 0.04];
      const at = (u: number, t: number): Pt => [u, v + y + dy * t + nv, w + dw * t + nw];
      const { color, strength } = lights[Math.min(i, 2)]![j]!;
      litPane(fr, CONSERVATORY, [at(a, e), at(b, e), at(b, 1 - e), at(a, 1 - e)], { color, strength: strength * (i > 2 ? 0.8 : 1), floor: i === 0 ? 0.55 : 1 });
    }
  }
  const [c, r] = [(w0 + FRONT) / 2, (FRONT - w0) / 2];
  for (const [u, s] of [[u1, 1], [u0, -1]] as const) {
    // The gable is glass as well: dark under the vault with the sky in it, two weak fields and an empty one by the floor.
    const end = pts.slice(1, -1).map(([w, y]): Pt => [u + s * 0.03, v + 0.15 + y * 0.88, c + (w - c) * 0.86]);
    const [w0c, w1c, sill] = [c - r * 0.86, c + r * 0.86, v + 0.15 + PANE * 0.88];
    end.push([u + s * 0.03, sill, w0c]);
    fr.part("gable glass").fan(s > 0 ? end.reverse() : end, skyward(sill, v + 0.15 + (PANE + r) * 0.88));
    const k = (w1c - w0c) / 3;
    [L(GRIMY, 0.6), null, L(HONEY, 0.6)].forEach((light, j) => {
      const field = sideOn(u + s * 0.03, s, w0c + k * j + 0.05, w0c + k * (j + 1) - 0.05, v + 0.15, sill - 0.05);
      if (light) litPane(fr, CONSERVATORY, field, light);
      else fr.part("gable glass").quad(...field, skyward(v - 2, sill + 1));
    });
    const X = u + s * 0.045;
    fr.part("glazing bars");
    for (const d of [-1.45, 0, 1.45]) if (Math.abs(d) < r - 0.5) fr.quad(...sideOn(X, s, c + d - 0.04, c + d + 0.04, v + 0.14, v + 0.14 + (d ? 3.3 : 3.8) * Math.min(1, (PANE + r) / 4.6)), DARK);
    for (const y of [1.34, 2.54]) fr.quad(...sideOn(X, s, w0 + 0.45, FRONT - 0.4, v + y, v + y + 0.07), DARK);
  }
};

/** Who is in: two people, two plants, two lamps, before the upright panes. */
const guests = (fr: SuperFrame, u0: number, u1: number, v: number): void => {
  const [k, w] = [(u1 - u0) / PANES, FRONT + 0.07];
  bar(fr, u0, u1, v + 1.12, v + 1.17, w);
  for (const j of [0, 2, 3, 5]) bar(fr, u0 + k * (j + 0.48), u0 + k * (j + 0.52), v + 0.04, v + 2.04, w);
  plant(fr, u0 + 0.45, v + 0.02, w, 1.5);
  plant(fr, u1 - 0.5, v + 0.02, w, 1.25);
  person(fr, (x, y) => [u0 + k * 2.5 + x, v + 0.02 + y, w], { pose: "lean" });
  person(fr, (x, y) => [u0 + k * 3.6 + x, v + 0.02 + y, w], { pose: "cup", high: 1.62, mirror: true });
  lamp(fr, (x, y) => [u0 + k * 1.5 + x, v + 1.59 + y, w + 0.01]);
  lamp(fr, (x, y) => [u0 + k * 4.3 + x, v + 1.34 + y, w + 0.01], 0.1);
};

export const conservatory = (fr: SuperFrame, m: SuperColors, g: Greenhouse & { readonly axes: readonly number[]; readonly back: number }): void => {
  const v = g.foot + FLOOR;
  const [u0, u1, w0] = [g.u0 + 0.1, g.u1 - 0.1, back(g.depth)];
  deck(fr, g.u0, g.u1, -g.depth, LEDGE, v, m, FLOOR);
  for (const u of g.axes) bracket(fr, u, g.foot - 0.05, g.back, LEDGE - 0.05, m, 0.4);
  railing(fr, [[g.u0 - 0.04, -3], [g.u0 - 0.04, LEDGE - 0.06], [g.u1 + 0.04, LEDGE - 0.06], [g.u1 + 0.04, -3]], v, m, { high: 0.9, rail: brass });
  fr.layer(u0, u1, w0, FRONT, v, v);
  shell(fr, m, u0, u1, v, w0);
  panes(fr, m, u0, u1, v, w0);
  guests(fr, u0, u1, v);
  bloomDisc(fr, (x, y) => [(u0 + u1) / 2 + x, v + 0.02, -0.8 + y * 0.3], (u1 - u0) / 2, 1, HONEY, 0.4);
  bloomStrip(fr, [g.u0 - 0.1, v - 0.02, LEDGE + 0.02], [g.u1 + 0.1, v - 0.02, LEDGE + 0.02], [g.u1 + 0.1, g.foot - 0.5, LEDGE + 0.02], [g.u0 - 0.1, g.foot - 0.5, LEDGE + 0.02], HONEY, 0.35);
};

/** The conservatory on a phone and from afar: a glazed front and one slope of the roof, four panes wide, one from afar. */
export const farConservatory = (fr: SuperFrame, m: SuperColors, { u0, u1, depth, foot }: Greenhouse): void => {
  const [w0, w1, y, t] = [back(depth), FRONT - 0.05, foot + 1.9, foot + 3.8];
  const mid = (w0 + w1) / 2;
  const iron = darker(m.steel);
  fr.layer(u0, u1, w0, w1, foot, t);
  fr.part("shell").box(u0, u1, foot, y, w0, w1, iron, "lr");
  const wide: readonly Light[] = fr.far ? [L(m.warm, 0.8)] : [L(CREAM, 0.9), L(PINK, 0.75), L(m.warm, 1), L(GRIMY, 0.5)];
  const over: readonly Light[] = fr.far ? [L(m.warm, 0.6)] : [L(GRIMY, 0.55), L(CREAM, 0.8), L(CYAN, 0.75), L(m.warm, 0.7)];
  const k = (u1 - u0) / wide.length;
  wide.forEach((light, i) => {
    const [a, b] = [u0 + k * i + 0.06, u0 + k * (i + 1) - 0.06];
    litPane(fr, CONSERVATORY, [[a, foot, w1], [b, foot, w1], [b, y, w1], [a, y, w1]], light);
    litPane(fr, CONSERVATORY, [[a, y, w1], [b, y, w1], [b, t, mid], [a, t, mid]], { ...over[i]!, floor: 1 });
  });
  fr.part("shell");
  for (const [u, s] of [[u1, 1], [u0, -1]] as const) {
    const end: Pt[] = [[u, y, w1], [u, y, w0], [u, t, mid]];
    fr.fan(s > 0 ? end : end.reverse(), iron);
  }
  fr.quad([u1, y, w0], [u0, y, w0], [u0, t, mid], [u1, t, mid], iron);
};
