import { PANE_LOOK } from "../../../../npr/toon-panes";
import { AMBER, CREAM, CYAN, GRIMY, HONEY, PINK, type SuperColors, darker, rgb } from "../colors";
import { type Pt, type Rgb, type SuperFrame, steps } from "../frame";
import { type Light, type PaneLook, arched, bloomDisc, bloomStrip, litPane, sideOn } from "../glow";
import { bracket, deck, railing } from "../parts";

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
const PANE = 1.7;
/** The vault's flattening. */
const FLAT = 1.12;
const PANES = 6;
/** The cuts of its arc, half of them over the front: five rows of glass up to the ridge. */
const ARC = 10;
/** Half a rib's width (m): thin ones between the panes, every third one wide, and those from row to row. */
const RIB = { thin: 0.014, wide: 0.0275, level: 0.02 } as const;
const ribAt = (j: number): number => (j % 3 ? RIB.thin : RIB.wide);
/** The gables, the gold front ends the sketch has: how strong they glow, the field in the middle of their foot less; how much of the vault's radius their glass fills, how far its sides go up before they turn (of that radius), its arc in as many cuts as the vault's. */
const GABLE = { glow: 0.8, middle: 0.5, wide: 0.95, up: 0.13 } as const;
/** The gilded points along its ridge (m): how high, how thick. */
const FINIAL = { high: 0.62, half: 0.075 } as const;

const GILT = rgb("#d8a24a");

const L = (color: Rgb, strength: number): Light => ({ color, strength });
/** The panes row by row from the front's foot up over the vault: honey and cream, one pink, one cyan, the grimy ones nobody washed, none of them in the lowest row, behind which the hall is read. */
const rows = (warm: Rgb): readonly (readonly Light[])[] => [
  [L(CREAM, 0.95), L(HONEY, 0.9), L(CREAM, 1), L(PINK, 0.8), L(CREAM, 0.95), L(warm, 0.9)],
  [L(warm, 0.85), L(CREAM, 0.95), L(HONEY, 0.85), L(CREAM, 0.9), L(CYAN, 0.85), L(GRIMY, 0.5)],
  [L(HONEY, 0.6), L(GRIMY, 0.5), L(CREAM, 0.8), L(warm, 0.7), L(CREAM, 0.6), L(GRIMY, 0.42)],
];

const back = (depth: number): number => -Math.min(6.6, depth - 0.45);

/** The shell's outline across: (w, v) from the front's foot up, over the vault and down to the back's foot. */
const profile = (w0: number): (readonly [number, number])[] => {
  const [r, c] = [(FRONT - w0) / 2, (w0 + FRONT) / 2];
  const pts: (readonly [number, number])[] = [[FRONT, 0], [FRONT, PANE]];
  for (let i = 1; i <= ARC; i++) pts.push([c + Math.cos((i / ARC) * Math.PI) * r, PANE + Math.sin((i / ARC) * Math.PI) * r * FLAT]);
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
  fr.part("finial", true);
  for (const u of steps(u0, u1, PANES)) fr.tube(u, (w0 + FRONT) / 2, ridge + 0.14, ridge + 0.14 + FINIAL.high, FINIAL.half, 0, 4, GILT);
};

/** The one room behind all of the glass: its beds, its plants and its lamps run on from pane to pane and up into the vault. `behind`: how far in from the front's foot the pane's own foot is. */
const inside = (u0: number, u1: number, v: number, behind: number): PaneLook => ({ room: "green", between: [u0, u1], floor: v, behind });

/** The panes over the front and up to the ridge, 3 cm off the shell: its ribs are the gaps between them. The back has none, nobody on the street sees it. */
const panes = (fr: SuperFrame, m: SuperColors, u0: number, u1: number, v: number, w0: number): void => {
  const pts = profile(w0);
  const lights = rows(m.warm);
  for (let i = 0; i <= ARC / 2; i++) {
    const [[w, y], [x, z]] = [pts[i]!, pts[i + 1]!];
    const [dw, dy] = [x - w, z - y];
    const l = Math.hypot(dw, dy);
    const [nw, nv, e] = [(dy / l) * 0.03, (-dw / l) * 0.03, RIB.level / l];
    for (let j = 0; j < PANES; j++) {
      const [a, b] = [u0 + ((u1 - u0) * j) / PANES + ribAt(j), u0 + ((u1 - u0) * (j + 1)) / PANES - ribAt(j + 1)];
      const at = (u: number, t: number): Pt => [u, v + y + dy * t + nv, w + dw * t + nw];
      // Over the third row the colours come again, two panes on.
      const { color, strength } = lights[i % 3]![(j + (i > 2 ? 2 : 0)) % PANES]!;
      litPane(fr, CONSERVATORY, [at(a, e), at(b, e), at(b, 1 - e), at(a, 1 - e)], { color, strength: strength * (i > 2 ? 0.85 : 1) }, { ...inside(u0, u1, v, FRONT - w), rail: i === 0 });
    }
  }
  const [c, r] = [(w0 + FRONT) / 2, (FRONT - w0) / 2];
  for (const [u, s] of [[u1, 1], [u0, -1]] as const) {
    // The gable is glass as well: a fan of bars under the vault, which the shader draws in a pane it is told is an arch, and three fields by the floor.
    const [X, half] = [u + s * 0.03, r * GABLE.wide];
    const [a, b, sill] = [c - half, c + half, v + 0.15 + PANE * 0.88];
    const gable: PaneLook = { ...inside(w0, FRONT, v, 0) };
    litPane(fr, CONSERVATORY, arched((x, y) => [X, y, c - s * x], half, sill, sill + r * GABLE.up + half, ARC), L(AMBER, GABLE.glow), { ...gable, shape: "arch" });
    const k = (b - a) / 3;
    [L(CREAM, GABLE.glow), L(HONEY, GABLE.middle), L(AMBER, GABLE.glow)].forEach((light, j) => litPane(fr, CONSERVATORY, sideOn(X, s, a + k * j + 0.05, a + k * (j + 1) - 0.05, v + 0.15, sill - 0.05), light, gable));
  }
};

export const conservatory = (fr: SuperFrame, m: SuperColors, g: Greenhouse & { readonly axes: readonly number[]; readonly back: number }): void => {
  const v = g.foot + FLOOR;
  const [u0, u1, w0] = [g.u0 + 0.1, g.u1 - 0.1, back(g.depth)];
  deck(fr, g.u0, g.u1, -g.depth, LEDGE, v, m, FLOOR);
  for (const u of g.axes) bracket(fr, u, g.foot - 0.05, g.back, LEDGE - 0.05, m, 0.4);
  railing(fr, [[g.u0 - 0.04, -3], [g.u0 - 0.04, LEDGE - 0.06], [g.u1 + 0.04, LEDGE - 0.06], [g.u1 + 0.04, -3]], v, m, { high: PANE_LOOK.fence[0], iron: true, drawn: true });
  fr.layer(u0, u1, w0, FRONT, v, v);
  shell(fr, m, u0, u1, v, w0);
  panes(fr, m, u0, u1, v, w0);
  bloomDisc(fr, (x, y) => [(u0 + u1) / 2 + x, v + 0.02, -0.8 - y * 0.3], (u1 - u0) / 2, 1, HONEY, 0.4);
  bloomStrip(fr, [g.u1 + 0.1, v - 0.02, LEDGE + 0.02], [g.u0 - 0.1, v - 0.02, LEDGE + 0.02], [g.u0 - 0.1, g.foot - 0.5, LEDGE + 0.02], [g.u1 + 0.1, g.foot - 0.5, LEDGE + 0.02], HONEY, 0.18);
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
    litPane(fr, CONSERVATORY, [[a, foot, w1], [b, foot, w1], [b, y, w1], [a, y, w1]], light, inside(u0, u1, foot, 0));
    litPane(fr, CONSERVATORY, [[a, y, w1], [b, y, w1], [b, t, mid], [a, t, mid]], over[i]!, inside(u0, u1, foot, 0));
  });
  fr.part("shell");
  for (const [u, s] of [[u1, 1], [u0, -1]] as const) {
    const end: Pt[] = [[u, y, w1], [u, y, w0], [u, t, mid]];
    fr.fan(s > 0 ? end : end.reverse(), iron);
  }
  fr.quad([u1, y, w0], [u0, y, w0], [u0, t, mid], [u1, t, mid], iron);
};
