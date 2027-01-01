import { CREAM, DARK, HONEY, LAMP_COLD, LAMP_WARM, type SuperColors, darker, lighter, rgb } from "../colors";
import { type Pt, type SuperFrame, mix, steps } from "../frame";
import { type Light, type PaneLook, bloomDisc, bloomStrip, darkPane, litPane, neonLine, rim, rimSide, sideOn, underLamp, upright } from "../glow";
import { AD_OFF, type AdWall, bearBeam, bearBox, bearPlate, mast, ties, washing } from "../parts";
import { type SuperKind, type SuperSize, storeysOf } from "./kind";

/**
 * The yoke (ADR-0143, P3b), 4–8 storeys: a gantry on four posts holds a block over the street on rods, with at least three
 * metres of air under it. A quiet house: no heart, three windows with somebody at home, the sky's cold line on its frame, one lamp under the block.
 */

export interface JarzmoSize extends SuperSize {
  readonly span?: readonly [number, number];
  /** The block's side with an ad, and its field of the atlas. */
  readonly side?: { readonly at: -1 | 1; readonly cell: number };
}

/** A post's side, a storey of the block, the least air under it, the gantry's reach over the street, the front posts' face (m). */
const POST = 0.75;
const STOREY = 2.75;
const AIR = 3;
const REACH = 0.93;
const FRONT = -1;

interface Plan {
  readonly u0: number;
  readonly u1: number;
  readonly c: number;
  readonly back: number;
  readonly rise: number;
  /** The girders' line the rods hang from. */
  readonly yoke: number;
  /** The block: its storeys, its foot, its ends, its back and its front. */
  readonly n: number;
  readonly foot: number;
  readonly a: number;
  readonly b: number;
  readonly w0: number;
  readonly w1: number;
}

const planOf = (length: number, o: JarzmoSize): Plan => {
  const u0 = o.span?.[0] ?? Math.max(0.3, length / 2 - 9.5);
  const u1 = o.span?.[1] ?? length - u0;
  const yoke = storeysOf(o) * 3 - 2.2;
  const n = Math.max(1, Math.floor((yoke - 0.55 - AIR) / STOREY));
  const back = -Math.min(o.depth - 0.25, 10.5);
  return { u0, u1, c: (u0 + u1) / 2, back, rise: o.rise, yoke, n, foot: yoke - 0.55 - n * STOREY, a: u0 + POST + 0.55, b: u1 - POST - 0.55, w0: back + 0.5, w1: REACH - 0.13 };
};

const ends = (p: Plan): readonly [number, number] => [p.u0 + POST / 2, p.u1 - POST / 2];

const posts = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const g = POST / 2;
  for (const u of ends(p)) for (const w of [FRONT - g, p.back + g]) {
    const near = w > -2;
    bearBox(fr, "yoke post", u - g, u + g, 0, p.rise - 0.02, w - g, w + g, m.steel, fr.full ? "fblr" : near ? "flr" : fr.far ? "f" : "fl");
    if (fr.full) fr.part("foot").box(u - g - 0.18, u + g + 0.18, 0, 0.5, w - g - 0.18, w + g + 0.18, darker(m.steel), "fblrt");
  }
};

/** The two girders out over the street, each on a strut from its front post; a truss between their chords near. */
const girders = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { yoke, rise, back } = p;
  for (const u of ends(p)) {
    if (!fr.full) {
      bearBox(fr, "yoke girder", u - 0.24, u + 0.24, yoke - 0.24, rise - 0.02, back, REACH, m.steel, fr.far ? (u < p.c ? "fl" : "fr") : "flrd");
      if (!fr.far) bearPlate(fr, "strut", [[u, yoke - 0.24, FRONT], [u, yoke - 2.6, FRONT], [u, yoke - 0.24, REACH - 0.2]], m.steel);
      continue;
    }
    for (const v of [yoke, rise - 0.26]) bearBox(fr, "yoke girder", u - 0.24, u + 0.24, v - 0.24, v + 0.24, back, REACH, m.steel, "flrtd");
    const at = (i: number): Pt => [u, i % 2 ? yoke + 0.1 : rise - 0.4, REACH - 0.2 - ((REACH - back - 0.3) * i) / 4];
    for (let i = 0; i < 4; i++) bearBeam(fr, "web", at(i + 1), at(i), 0.2, 0.2, m.steel);
    bearBeam(fr, "strut", [u, yoke - 3, FRONT - 0.1], [u, yoke - 0.15, REACH - 0.25], 0.26, 0.26, m.steel);
  }
};

/** The truss across the street's side: its head and its zigzag. */
const frontTruss = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { u0, u1, yoke, rise } = p;
  bearBox(fr, "truss", u0, u1, rise - (fr.full ? 0.5 : 0.4), rise - 0.02, REACH - 0.3, REACH, m.steel, fr.far ? "f" : "fbtd");
  if (fr.far) return;
  const w = REACH - 0.18;
  if (!fr.full) {
    for (const [a, b] of [[[u0 + 0.3, yoke], [p.c, rise - 0.3]], [[p.c, rise - 0.3], [u1 - 0.3, yoke]]] as const) bearPlate(fr, "truss", [[a[0], a[1] - 0.13, w], [b[0], b[1] - 0.13, w], [b[0], b[1] + 0.13, w], [a[0], a[1] + 0.13, w]], m.steel);
    return;
  }
  const at = (i: number): Pt => [i === 0 ? u0 + 0.3 : i === 4 ? u1 - 0.3 : u0 + ((u1 - u0) * i) / 4, i % 2 ? rise - 0.4 : yoke + 0.1, w];
  for (let i = 0; i < 4; i++) bearBeam(fr, "truss", at(i), at(i + 1), 0.2, 0.2, m.steel);
};

/** Cross girders on the yoke, the rods they hold and the beams under the block; a third row of rods under one wider than eight metres. */
const hangers = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { a, b, foot, yoke, w0, w1 } = p;
  const rows = steps(w1 - 0.35, w0 + 0.5, Math.ceil((w1 - w0 - 0.85) / 3.15));
  const off = fr.full ? 0.16 : 0.12;
  for (const w of rows) {
    bearBox(fr, "cross girder", p.u0 + 0.2, p.u1 - 0.2, yoke - 0.24, yoke + 0.2, w - 0.14, w + 0.14, m.steel, fr.full ? "fbtd" : "d");
    for (const u of [a - off, b + off, ...(b - a > 8 ? [p.c] : [])]) bearBox(fr, "rod", u - 0.07, u + 0.07, foot - 0.3, yoke, w - 0.07, w + 0.07, lighter(m.steel), fr.full ? "fblr" : "f");
    bearBox(fr, "block beam", a - 0.25, b + 0.25, foot - 0.36, foot - 0.12, w - 0.16, w + 0.16, m.steel, fr.full ? "fbd" : "fd");
  }
};

/** Somebody is at home behind these. */
const FLAT = "flat";
/** What a bay of the block's front is: a window, one over two bays, either with somebody at home, a shut one, a blind plate, a grille, a window with its cooler, louvres of the engine floor. */
type Bay = "window" | "wide" | "home" | "wide home" | "shut" | "plate" | "grille" | "cooled" | "louvres";
/** The block's storeys from its foot, six bays each: a house people changed for themselves, no two floors alike. Three windows are lit, the rest of it sleeps. */
const FLOORS: readonly (readonly Bay[])[] = [
  ["home", "wide", "plate", "cooled", "shut"],
  ["shut", "window", "cooled", "window", "wide home"],
  ["louvres", "louvres", "louvres", "grille", "plate"],
  ["wide", "shut", "home", "plate", "cooled"],
];
const SPAN: Readonly<Partial<Record<Bay, number>>> = { wide: 2, "wide home": 2, louvres: 1.5 };

/** A storey's front of the block, its foot at `v`. */
const storeyFront = (fr: SuperFrame, m: SuperColors, bays: readonly Bay[], a: number, b: number, v: number, w: number): void => {
  const q = (b - a) / bays.reduce((sum, x) => sum + (SPAN[x] ?? 1), 0);
  let u = a;
  for (const bay of bays) {
    const [u0, u1] = [u + 0.26, (u += q * (SPAN[bay] ?? 1)) - 0.26];
    drawBay(fr, m, bay, u0, u1, v, w);
    // A rib between two bays and, under a window, its sill.
    if (u < b - 0.1) fr.part("pilaster").box(u - 0.09, u + 0.09, v + 0.1, v + STOREY - 0.4, w, w + 0.08, m.steel, "flr");
    const wide = bay.startsWith("wide");
    if (wide || bay === "window" || bay === "home") fr.part("sill").box(u0, u1, v + (wide ? 0.6 : 0.35), v + (wide ? 0.7 : 0.45), w, w + 0.12, m.steel, "ft");
  }
};

const drawBay = (fr: SuperFrame, m: SuperColors, bay: Bay, u0: number, u1: number, v: number, w: number): void => {
  const [face, light, dark] = [w + 0.03, lighter(m.skin), darker(m.skin)];
  // Whose home it is: every window its own.
  const seed = Math.abs(Math.round(u0 * 7 + v * 3)) % 32;
  const slats = (n: number, v0: number, v1: number, high: number): void => {
    for (let k = 0; k < n; k++) fr.quad(...upright(u0, u1, v0 + ((v1 - v0) * (k + 0.5)) / n, v0 + ((v1 - v0) * (k + 0.5)) / n + high, w + 0.05), light);
  };
  const pane = (pts: [Pt, Pt, Pt, Pt], light: Light | null, look: PaneLook): void => (light ? litPane(fr, FLAT, pts, light, look) : darkPane(fr, pts, look));
  switch (bay) {
    case "window":
    case "home": return pane(upright(u0 + 0.06, u1 - 0.06, v + 0.45, v + 2, face), bay === "home" ? { color: seed % 2 ? HONEY : LAMP_WARM, strength: 0.85 } : null, { floor: v, seed, bars: 1, transom: true, rail: true });
    case "wide":
    case "wide home": return pane(upright(u0, u1, v + 0.7, v + 2, face), bay === "wide home" ? { color: CREAM, strength: 0.8 } : null, { floor: v, seed, bars: 2 });
    case "shut":
      fr.part("shutter").quad(...upright(u0, u1, v + 0.45, v + 2, face), dark);
      return slats(3, v + 0.45, v + 2, 0.07);
    case "plate": return fr.part("plate").quad(...upright(u0 - 0.1, u1 + 0.1, v + 0.3, v + 2.15, face), mix(m.skin, m.steel, 0.65));
    case "grille":
      fr.part("grille").quad(...upright(u0, u1, v + 1.15, v + 2, face), DARK);
      return slats(2, v + 1.15, v + 2, 0.06);
    case "cooled":
      darkPane(fr, upright(u0 + 0.06, u1 - 0.06, v + 0.95, v + 2, face), { floor: v, seed, bars: 1 });
      return fr.part("air conditioner").box(u0 + 0.02, u1 - 0.02, v + 0.3, v + 0.8, w, w + 0.13, m.steel, "flrd");
    default:
      fr.part("louvres").quad(...upright(u0 - 0.26, u1 + 0.26, v + 0.35, v + 2.1, face), DARK);
      return slats(4, v + 0.35, v + 2.1, 0.16);
  }
};

const block = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { a, b, foot, n, w0, w1 } = p;
  for (let i = 0; i < n; i++) {
    const v = foot + STOREY * i;
    fr.part("wall").box(a, b, v - (i ? 0 : 0.12), v + STOREY - 0.4, w0, w1, m.skin, "fbtd", { gear: true });
    fr.wall([b, w1], [b, w0], v, v + STOREY - 0.4, m.skin, 1.6);
    fr.wall([a, w0], [a, w1], v, v + STOREY - 0.4, m.skin, 1.6);
    storeyFront(fr, m, FLOORS[i % FLOORS.length]!, a, b, v, w1);
    fr.part("gap").box(a + 0.5, b - 0.5, v + STOREY - 0.4, v + STOREY, w0 + 0.4, w1 - 0.4, DARK, "fblr");
    fr.part("cornice").box(a - 0.1, b + 0.1, v - 0.12, v + 0.1, w0 - 0.1, w1 + 0.1, m.trim, "flrtd");
  }
};

/** The block on a phone and from afar: one body, its storeys told by three ledges. */
const plainBlock = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { a, b, foot, yoke, w0, w1 } = p;
  const [v0, v1] = [foot - (fr.far ? 0 : 0.12), yoke - (fr.far ? 0.4 : 0.55)];
  fr.part("wall").wall([a, w1], [b, w1], v0, v1, m.skin, 1.3, fr.far ? 1 : Math.min(p.n, 4));
  if (fr.far) return fr.box(a, b, v0, v1, w0, w1, m.skin, "lrd");
  fr.box(a, b, v0, v1, w0, w1, m.skin, "lrd");
  fr.part("cornice");
  for (let i = 0; i < Math.min(p.n, 3); i++) fr.box(a - 0.1, b + 0.1, foot + STOREY * i - 0.12, foot + STOREY * i + 0.12, w1, w1 + 0.1, m.trim, "f");
};

/** The sky's line on the truss, the block's edges and the posts, for the outline from the street. */
const outline = (fr: SuperFrame, p: Plan): void => {
  const { u0, u1, rise, yoke, back } = p;
  rim(fr, u0, rise - 0.06, u1, rise - 0.06, REACH + 0.02, 0.4);
  // The truss's lower chord too: with its head's line alone it hung in the dark by nothing.
  rim(fr, u0 + 0.2, yoke + 0.17, u1 - 0.2, yoke + 0.17, p.w1 - 0.19, 0.3);
  for (const s of [-1, 1]) rimSide(fr, (s > 0 ? ends(p)[1] : ends(p)[0]) + s * 0.26, s, back, REACH, rise - 0.1, rise - 0.02);
  for (const u of [p.a + 0.04, p.b - 0.04]) rim(fr, u, p.foot, u, yoke - 0.5, p.w1 + 0.13);
  for (const u of [u0 + 0.05, u1 - 0.05]) rim(fr, u, 0.2, u, yoke - 0.3, FRONT + 0.03, 0.28);
};

const AD = { half: 2.3, high: 1.25, violet: rgb("#b46cff") } as const;
/** The ad on the block's side: as read from there, its foot to the left. */
const adOf = (p: Plan, at: -1 | 1, cell: number): AdWall => {
  const [u, v, w] = [(at > 0 ? p.b : p.a) + at * (0.05 + AD_OFF), p.yoke - 2.3, p.w1 - 2.9];
  return { corners: sideOn(u, at, w - AD.half, w + AD.half, v - AD.high, v + AD.high), cell, color: AD.violet };
};
const sideBoard = (fr: SuperFrame, p: Plan, at: -1 | 1, cell: number): void => {
  const [u, w] = [(at > 0 ? p.b : p.a) + at * 0.05, p.w1 - 2.9];
  const [v0, v1] = [adOf(p, at, cell).corners[0][1], adOf(p, at, cell).corners[2][1]];
  fr.part("ad board").quad(...sideOn(u, at, w - AD.half, w + AD.half, v0, v1), DARK);
  bloomDisc(fr, (x, y) => [u - at * 0.03, (v0 + v1) / 2 + y, w - at * x], 2.9, 2.2, AD.violet, 0.22);
};

const full = (fr: SuperFrame, m: SuperColors, o: JarzmoSize, p: Plan): void => {
  const { a, b, c, foot, w0, w1 } = p;
  block(fr, m, p);
  neonLine(fr, a, b, foot - 0.08, w1 + 0.12, m.accent);
  // The line's own light on the block's foot over it.
  bloomStrip(fr, [a, foot + 0.02, w1 + 0.14], [b, foot + 0.02, w1 + 0.14], [b, foot + 1.3, w1 + 0.14], [a, foot + 1.3, w1 + 0.14], m.accent, 0.22);
  outline(fr, p);
  const u = c - (b - a) * 0.22;
  underLamp(fr, { u, v: foot - 0.12, w: w1 - 1.3, color: LAMP_COLD, rx: 1.4, ry: 1.2, strength: 0.6 });
  bloomDisc(fr, (x, y) => [u + x, 0.04, -3.2 - y], Math.min(2.8, u - 0.1), 2.6, LAMP_COLD, 0.2);
  if (o.side) sideBoard(fr, p, o.side.at, o.side.cell);
  fr.part("shaft").box(c - 0.95, c + 0.95, 0, foot - 0.1, w0 + 0.2, w0 + 2.1, darker(m.skin), "flr");
  fr.part("stay");
  for (const s of [-1, 1]) fr.beam([s < 0 ? p.u0 + POST : p.u1 - POST, 0.6, FRONT - 0.4], [s < 0 ? a : b, foot - 0.1, FRONT - 1.5], 0.09, 0.09, DARK);
  mast(fr, p.u0 + 0.9, p.back + 0.4, p.rise - 0.05, 6);
  mast(fr, p.u1 - 0.9, p.back + 0.4, p.rise - 0.05, 4);
  washing(fr, a + 0.6, a + 3, p.yoke - 1, w1 + 0.02);
  ties(fr, m, { up: { u: c - 1.3, w: w0 + 1.1, v: 1.6, by: "ladder" }, pipes: [c - 0.4, w0 + 2.2, Math.max(1, foot - 0.4)], coolers: [[c + 2, 0, -4], [c + 3, 0, -4]] });
};

export const jarzmo: SuperKind<JarzmoSize> = {
  type: "jarzmo",
  heart: () => null,
  lesser: [FLAT],
  draw: (fr, m, o) => {
    const p = planOf(fr.length, o);
    posts(fr, m, p);
    girders(fr, m, p);
    frontTruss(fr, m, p);
    if (!fr.far) hangers(fr, m, p);
    for (let i = 0; i < p.n; i++) fr.layer(p.a, p.b, p.w0, p.w1, p.foot + STOREY * i - (i ? 0 : 0.12), p.foot + STOREY * (i + 1));
    if (fr.full) return full(fr, m, o, p);
    plainBlock(fr, m, p);
    if (fr.far) return;
    neonLine(fr, p.a, p.b, p.foot, p.w1 + 0.12, m.accent);
    rim(fr, p.u0, p.rise - 0.06, p.u1, p.rise - 0.06, REACH + 0.02);
    underLamp(fr, { u: p.c, v: p.foot - 0.2, w: p.w1 - 1, color: LAMP_COLD });
    mast(fr, p.u0 + 0.4, p.back + 0.4, p.rise - 0.05, 5);
  },
  envelope: (length, _, o) => ({ adWall: o.side ? adOf(planOf(length, o), o.side.at, o.side.cell) : null, roofPad: null }),
};
