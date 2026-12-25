import { AMBER, CREAM, CYAN, DARK, HONEY, type SuperColors, darker, lighter, rgb } from "../colors";
import { type Pt, type Rgb, type SuperFrame, steps } from "../frame";
import { type Light, bar, bloomDisc, bloomStrip, lamp, litPane, mirrored, neonLine, person, plant, upright } from "../glow";
import { AD_OFF, type AdWall, adBoard, bearBox, bracket, brass, deck, footing, girder, mast, post, railing, tank, ties } from "../parts";
import { CONSERVATORY, conservatory, farConservatory } from "./conservatory";
import { type SuperKind, type SuperSize, storeysOf } from "./kind";

/**
 * The merchants' gallery (ADR-0143, P3b), 2–3 storeys: an arcade on a low frame, an arch to half a bay of the house. Two
 * storeys end in a pergola and the gallery is the heart; the third is a conservatory, and it is the heart.
 */

export interface ArkadaSize extends SuperSize {
  /** The field of the ads atlas on its sign's rack. */
  readonly sign?: number;
  /** How far out the deck comes (w), when not only up to the crown on the roof's edge. */
  readonly ledge?: number;
}

const GALLERY = "gallery";

/** The gallery's arches from the left: each its own light, null a dark one. */
const GALLERY_LIGHT: readonly (Light | null)[] = [
  { color: HONEY, strength: 0.82 }, { color: CREAM, strength: 1 }, { color: AMBER, strength: 0.95 }, { color: CYAN, strength: 0.8 }, { color: CREAM, strength: 0.9 }, null,
];
/** Under the conservatory two of them alone, and weaker. */
const UNDER_LIGHT: readonly (Light | null)[] = [null, null, { color: HONEY, strength: 0.5 }, { color: CREAM, strength: 0.8 }];

/** The deck over the roof and the gallery's front behind the street wall's face (m). */
const DECK = 0.95;
const FRONT = -1.25;
/** The deck's edge: behind the highest crown that stands under a gallery (P3a-2, a plant's turbines). */
const LEDGE = -0.6;

interface Plan {
  readonly top: boolean;
  readonly depth: number;
  readonly bays: number;
  readonly u0: number;
  readonly u1: number;
  readonly axes: readonly number[];
  /** The gallery's height and its top. */
  readonly high: number;
  readonly eave: number;
  /** The arch the lights start at. */
  readonly first: number;
  /** The deck's edge. */
  readonly out: number;
  readonly lights: readonly (Light | null)[];
}

const planOf = (length: number, o: ArkadaSize): Plan => {
  const top = storeysOf(o) > 2;
  const bays = Math.max(1, Math.round((length - (length < 10 ? 3 : 3.4)) / o.bay));
  const u0 = (length - bays * o.bay) / 2;
  const high = top ? 2.8 : 3;
  const lights = top ? UNDER_LIGHT : GALLERY_LIGHT;
  return { out: o.ledge ?? LEDGE, top, depth: Math.min(o.depth, 9.5), bays, u0, u1: length - u0, axes: steps(u0, length - u0, bays), high, eave: DECK + high, first: Math.floor((bays * 2 - lights.length) / 2), lights };
};

const arch = (p: Plan) => (p.u1 - p.u0) / (p.bays * 2);

/** The arcade's storey: its walls, an arch a half bay, pilasters and a cornice. */
const arcade = (fr: SuperFrame, p: Plan, m: SuperColors): void => {
  const { u0, u1, depth, eave } = p;
  const k = arch(p);
  fr.layer(u0, u1, -depth, FRONT, DECK, eave);
  fr.part("wall").box(u0, u1, DECK, eave, -depth, FRONT, m.skin, "fbt");
  fr.wall([u0, -depth], [u0, FRONT], DECK, eave, m.skin, 2.3);
  fr.wall([u1, FRONT], [u1, -depth], DECK, eave, m.skin, 2.3);
  for (let i = 0; i < p.bays * 2; i++) archway(fr, u0 + k * i + 0.14, u0 + k * (i + 1) - 0.14, eave, m, p.lights[i - p.first] ?? null);
  fr.part("pilaster");
  for (let i = 0; i <= p.bays * 2; i++) fr.box(u0 + k * i - 0.09, u0 + k * i + 0.09, DECK, eave - 0.3, FRONT, FRONT + 0.13, m.steel, "flr");
  fr.part("cornice").box(u0 - 0.2, u1 + 0.2, eave - 0.3, eave, -depth, FRONT + 0.3, lighter(m.steel), "flrtd");
  fr.box(u0 - 0.1, u1 + 0.1, eave - 0.46, eave - 0.3, FRONT, FRONT + 0.16, m.steel, "flrd");
};

/** One arch: a pane, the wall's two corners over it, a mullion and a transom. */
const archway = (fr: SuperFrame, a: number, b: number, eave: number, m: SuperColors, light: Light | null): void => {
  const [v0, v1, r, w] = [DECK + 0.12, eave - 0.36, (b - a) / 2, FRONT + 0.03];
  if (light) litPane(fr, GALLERY, upright(a, b, v0, v1, w), light);
  else fr.part("dark arch").quad(...upright(a, b, v0, v1, w), mirrored(a, b, v0, v1));
  fr.part("arch");
  for (const [u, s] of [[a, 1], [b, -1]] as const) {
    const pts: Pt[] = [[u, v1, w + 0.03]];
    for (const t of steps(0, Math.PI / 2, 3)) pts.push([u + s * r * (1 - Math.sin(t)), v1 - r * (1 - Math.cos(t)), w + 0.03]);
    fr.fan(s > 0 ? pts.reverse() : pts, m.skin);
  }
  bar(fr, a + r - 0.03, a + r + 0.03, v0, v1, w + 0.02);
  bar(fr, a, b, v1 - r - 0.05, v1 - r + 0.02, w + 0.02);
};

/** The frame it stands on: posts and girders in the house's axes, a deck before the arches. */
const base = (fr: SuperFrame, p: Plan, m: SuperColors): void => {
  const { u0, u1, depth } = p;
  for (const u of p.axes) {
    for (const w of [FRONT - 0.15, -depth / 2, -depth + 0.3]) post(fr, u, w, 0, DECK - 0.2, m);
    girder(fr, u, DECK - 0.2, -depth, p.out - 0.07, m, 0.3);
    bracket(fr, u, DECK - 0.5, FRONT, p.out - 0.1, m, 0.42);
  }
  deck(fr, u0 - 0.35, u1 + 0.35, -depth, p.out, DECK, m);
  railing(fr, [[u0 - 0.29, -3], [u0 - 0.29, p.out - 0.06], [u1 + 0.29, p.out - 0.06], [u1 + 0.29, -3]], DECK, m, { rail: brass });
};

/** The two-storey gallery's roof: a pergola with its green and its lamps. */
const terrace = (fr: SuperFrame, p: Plan, m: SuperColors, rise: number, length: number): void => {
  const q = Math.min((p.u1 - p.u0) / 2 - 0.4, 3.1);
  const [u0, u1, w0, w1, v] = [length / 2 - q, length / 2 + q, Math.max(-5, 0.6 - p.depth), -1.75, p.eave];
  const k = (u1 - u0) / 4;
  fr.part("pergola");
  for (let i = 0; i <= 4; i++) for (const w of [w1 - 0.12, w0 + 0.12]) fr.box(u0 + k * i - 0.06, u0 + k * i + 0.06, v, rise - 0.2, w - 0.06, w + 0.06, m.steel, "flr");
  for (const w of [w1 - 0.12, w0 + 0.12]) fr.box(u0 - 0.35, u1 + 0.35, rise - 0.32, rise - 0.14, w - 0.06, w + 0.06, m.steel, "fbd");
  for (const u of steps(u0 - 0.2, u1 + 0.2, Math.round((u1 - u0) / 0.55))) fr.box(u - 0.045, u + 0.045, rise - 0.14, rise, w0 - 0.3, w1 + 0.35, darker(m.steel), "lrf");
  fr.part("green");
  for (let i = 0; i < 8; i++) {
    const [u, d] = [u0 + ((i + 0.5) * k) / 2, 0.5 + (((i * 37) % 10) / 10) * 0.9];
    fr.plate([[u - 0.45, rise - 0.2, w1 + 0.02], [u, rise - 0.2 - d, w1 + 0.05], [u + 0.45, rise - 0.2, w1 + 0.02]], rgb(i % 3 ? "#2c5a3c" : "#3a6b3a"));
  }
  for (const [a, b] of [[u0 - 0.2, u0 + 1.4], [u1 - 1.4, u1 + 0.2]] as const) fr.box(a, b, v, v + 0.7, w1 - 0.1, w1 + 0.35, rgb("#2f5a3c"), "flrt");
  fr.part("lamp");
  for (let i = 0; i < 8; i++) {
    const [u, y] = [u0 + ((i + 0.5) * k) / 2, rise - 0.72 - 0.14 * (i % 2)];
    fr.box(u - 0.12, u + 0.12, y, y + 0.28, w1 - 0.32, w1 - 0.08, m.warm, "flr", { glow: 0.9 });
  }
};

/** The people and lamps of the gallery that is the heart: at an arch of `GALLERY_LIGHT`, and none where the front has no such arch. */
const life = (fr: SuperFrame, p: Plan): void => {
  const w = FRONT + 0.08;
  const at = (q: number, draw: (u: number) => void): void => {
    if (q + p.first > 0.2 && q + p.first < p.bays * 2 - 0.2) draw(p.u0 + arch(p) * (q + p.first));
  };
  const on = (u: number, v: number, off = 0) => (x: number, y: number): Pt => [u + x, v + y, w + off];
  if (p.top) {
    at(3.5, (u) => person(fr, on(u, DECK + 0.12, -0.02), { pose: "cup" }));
    return;
  }
  at(1.45, (u) => person(fr, on(u, DECK + 0.12), { pose: "lean", high: 1.72 }));
  at(2.36, (u) => person(fr, on(u, DECK + 0.12), { pose: "bend", high: 1.6 }));
  at(4.5, (u) => person(fr, on(u, DECK + 0.12), { pose: "cup", high: 1.75, mirror: true }));
  at(2.65, (u) => lamp(fr, on(u, DECK + 1.85, 0.01)));
  at(4.3, (u) => lamp(fr, on(u, DECK + 1.7, 0.01), 0.1));
  at(3.45, (u) => plant(fr, u, DECK + 0.12, w, 1.2));
};

const SIGN = { wide: 0.9, foot: 2.6, top: 6.2, out: -1.6 } as const;
/** The sign on its own rack, right of the panes. */
const signOf = (p: Plan, m: SuperColors, cell: number): AdWall => {
  const u = p.u1 + 0.28;
  return { corners: upright(u, u + SIGN.wide, DECK + SIGN.foot, DECK + SIGN.top, SIGN.out + AD_OFF), cell, color: m.accent };
};
const signRack = (fr: SuperFrame, p: Plan, m: SuperColors, cell: number): void => {
  const u = p.u1 + 0.28;
  for (const x of [u + 0.02, u + 0.88]) bearBox(fr, "rack", x - 0.06, x + 0.06, 0, DECK + 6.3, -1.95, -1.83, DARK);
  for (const v of [2.2, 5.6]) bearBox(fr, "rack", p.u1 - 0.1, u + 0.9, v, v + 0.12, -2.05, -1.95, DARK, "fbd");
  adBoard(fr, signOf(p, m, cell));
  bloomDisc(fr, (x, y) => [p.u1 + 0.03, DECK + 3.4 + y, -2.6 + x], 2.2, 2.2, m.accent, 0.32);
};

const full = (fr: SuperFrame, m: SuperColors, o: ArkadaSize, p: Plan): void => {
  const { u0, u1, depth, eave } = p;
  base(fr, p, m);
  if (p.top) neonLine(fr, u0 - 0.35, u1 + 0.35, DECK - 0.16, p.out + 0.02, m.accent, 0.5);
  arcade(fr, p, m);
  bloomStrip(fr, [u0, DECK + 0.02, FRONT + 0.02], [u1, DECK + 0.02, FRONT + 0.02], [u1, DECK + 0.02, p.out - 0.05], [u0, DECK + 0.02, p.out - 0.05], HONEY, p.top ? 0.2 : 0.42);
  if (p.top) {
    conservatory(fr, m, { u0, u1, depth, foot: eave, axes: p.axes, back: FRONT });
    if (o.sign !== undefined) signRack(fr, p, m, o.sign);
    tank(fr, u0 + 0.8, -depth + 1.2, eave + 0.16, 0.62, 1.5, darker(m.skin));
    mast(fr, u0 + 0.1, Math.max(-7, -depth + 0.3), eave + 0.16, o.rise - eave + 2.6);
  } else {
    railing(fr, [[u0, -4], [u0, FRONT], [u1, FRONT], [u1, -4]], eave, m, { high: 0.9 });
    bloomStrip(fr, [u0, eave - 0.32, FRONT + 0.32], [u1, eave - 0.32, FRONT + 0.32], [u1, eave + 0.02, FRONT + 0.32], [u0, eave + 0.02, FRONT + 0.32], HONEY, 0.16);
    terrace(fr, p, m, o.rise, fr.length);
    mast(fr, u1 - 0.6, -depth + 1.2, eave, 5);
    tank(fr, u0 + 1, -depth + 1.3, eave, 0.8, 1.3, darker(m.skin));
  }
  life(fr, p);
  ties(fr, m, { up: { u: u0 - 0.55, w: -3.6, v: DECK, by: "ladder" }, pipes: [u1 - 0.9, FRONT + 0.1, DECK + 0.3], coolers: [[u0 + o.bay * 0.5, DECK, FRONT + 0.53], [u1 - 0.5, eave + (p.top ? 0.16 : 0), -depth + 3]] });
};

/** An arch of the plain version: a pane with a pointed top, lit or not. */
const plainArches = (fr: SuperFrame, p: Plan): void => {
  const n = p.bays > 4 ? p.bays : p.bays * 2;
  const k = (p.u1 - p.u0) / n;
  for (let i = 0; i < n; i++) {
    const [a, b, w] = [p.u0 + k * i + 0.2, p.u0 + k * (i + 1) - 0.2, FRONT + 0.03];
    const pts: Pt[] = [[a, DECK + 0.2, w], [b, DECK + 0.2, w], [b, p.eave - 0.95, w], [(a + b) / 2, p.eave - 0.4, w], [a, p.eave - 0.95, w]];
    const mid = n >> 1;
    const color: Rgb = i === mid + 1 ? CYAN : i % 2 ? CREAM : AMBER;
    if (!p.top && Math.abs(i - mid + 0.5) < 2) litPane(fr, GALLERY, pts, { color, strength: 0.85, floor: 0.5 }, [DECK, p.eave]);
    else fr.part("dark arch").fan(pts, mirrored(a, b, DECK, p.eave));
  }
};

const plain = (fr: SuperFrame, m: SuperColors, o: ArkadaSize, p: Plan): void => {
  const { u0, u1, depth, eave } = p;
  const [near, back] = [!fr.far, -depth + 0.4];
  footing(fr, u0, u1, DECK - 0.18, back, FRONT - 0.4, near ? "flr" : "f");
  deck(fr, u0, u1, back, p.out, DECK, m, 0.18, near ? "ftd" : "f");
  if (near) for (const u of steps(u0, u1, Math.ceil((u1 - u0) / 3))) bracket(fr, u, DECK - 0.18, FRONT - 0.45, p.out - 0.05, m, 0.6);
  neonLine(fr, u0, u1, DECK - 0.16, p.out + 0.02, m.accent);
  fr.layer(u0, u1, back, FRONT, DECK, eave);
  fr.part("wall").box(u0, u1, DECK, eave, -depth, FRONT, m.skin, "flrt");
  if (near) {
    plainArches(fr, p);
    fr.part("cornice").box(u0 - 0.15, u1 + 0.15, eave - 0.25, eave, -depth, FRONT + 0.28, lighter(m.steel), "fd");
  }
  if (p.top) {
    farConservatory(fr, m, { u0: u0 + 0.35, u1: u1 - 0.35, depth, foot: eave });
    return;
  }
  const q = Math.min((u1 - u0) / 2 - 0.4, 3.1);
  const c = fr.length / 2;
  fr.part("pergola");
  for (const u of [c - q, c + q]) for (const w of near ? [-1.9, Math.max(-4.9, 0.8 - depth)] : [-1.9]) fr.box(u - 0.08, u + 0.08, eave, o.rise - 0.2, w - 0.08, w + 0.08, m.steel, near ? "flr" : "f");
  fr.box(c - q - 0.3, c + q + 0.3, o.rise - 0.2, o.rise, Math.max(-5.2, 0.5 - depth), -1.6, m.steel, "flrtd");
};

export const arkada: SuperKind<ArkadaSize> = {
  type: "arkada",
  heart: (o) => (storeysOf(o) > 2 ? CONSERVATORY : GALLERY),
  lesser: [GALLERY],
  draw: (fr, m, o) => (fr.full ? full : plain)(fr, m, o, planOf(fr.length, o)),
  envelope: (length, m, o) => ({ adWall: o.sign === undefined ? null : signOf(planOf(length, o), m, o.sign), roofPad: null }),
};
