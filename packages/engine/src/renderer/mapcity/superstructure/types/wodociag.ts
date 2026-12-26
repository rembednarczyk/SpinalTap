import { COLD, CREAM, DARK, HONEY, LAMP_WARM, type SuperColors, darker } from "../colors";
import { type Pt, type Rgb, type SuperFrame } from "../frame";
import { type UnderLamp, bloomStrip, litPane, rim, rounded, rimSide, underLamp, upright } from "../glow";
import { bracket, chilled, deck, footing, girder, mast, post, railing, ties } from "../parts";
import { type SuperKind, type SuperSize } from "./kind";

/**
 * The waterworks (ADR-0143, P3b), 3–8 storeys: one to three tanks on legs on a deck out over the street. A quiet house: no
 * heart, the sky's cold line round the tanks and the deck, two lamps under it.
 */

export interface WodociagSize extends SuperSize {
  readonly span?: readonly [number, number];
  /** The end whose place is the ground station's dish, not a tank's. */
  readonly dish?: -1 | 1;
}

/** The deck's reach over the street, a tank's greatest height and radius (m). */
const REACH = 0.93;
const TALL = 7.4;
const WIDE = 2.45;
/** A hoop on a tank every so many metres, and the light between them. */
const HOOPS = 1.75;
const PORTHOLE = "porthole";
/** The sky's line stands so far off a tank: the inside of a shell round it, seen past its outline alone. */
const HALO = 0.05;

interface Plan {
  readonly places: readonly number[];
  readonly isDish: (i: number) => boolean;
  readonly r: number;
  /** The tanks' axis, their legs' half spread. */
  readonly w: number;
  readonly e: number;
  readonly v: number;
  readonly shoulder: number;
  readonly rise: number;
  readonly depth: number;
  readonly u0: number;
  readonly u1: number;
}
const planOf = (length: number, o: WodociagSize): Plan => {
  const [a, b] = o.span ?? [0.4, length - 0.4];
  const n = Math.max(1, Math.min(3, Math.floor((b - a) / 4.9)));
  const k = Math.min((b - a) / n, 6.2);
  const x0 = (a + b - k * n) / 2;
  const r = Math.min(k / 2 - 0.4, Math.min(o.depth, 6) / 2 - 0.1, WIDE);
  const shoulder = o.rise - 1.5;
  return {
    places: Array.from({ length: n }, (_, i) => x0 + k * (i + 0.5)), isDish: (i) => (o.dish === -1 ? i === 0 : o.dish === 1 && i === n - 1),
    r, w: -r - 0.55, e: 0.7 * r, v: Math.max(Math.min(3.1, o.rise * 0.3), shoulder - TALL), shoulder, rise: o.rise, depth: o.depth, u0: x0 + 0.05, u1: x0 + k * n - 0.05,
  };
};

const SIDES = [-1, 1] as const;

const legs = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { places, w, e, v, r } = p;
  if (fr.far) return footing(fr, places[0]! - e, places.at(-1)! + e, v, w - e, w + e);
  for (const c of places) {
    for (const a of SIDES) for (const b of SIDES) post(fr, c + a * e, w + b * e, 0, v - (fr.full ? 0.4 : 0.2), m, fr.full ? 0.3 : 0.32, fr.full ? "fblr" : b < 0 ? "f" : a < 0 ? "fl" : "fr");
    braces(fr, m, p, c);
    for (const a of SIDES) {
      if (fr.full) girder(fr, c + a * e, v - 0.18, w - r - 0.3, REACH - 0.05, m, 0.28, 0.26, "flrd");
      else fr.bears("girder", () => fr.quad([c + a * e - 0.14, v - 0.24, w - r - 0.3], [c + a * e + 0.14, v - 0.24, w - r - 0.3], [c + a * e + 0.14, v - 0.24, REACH - 0.05], [c + a * e - 0.14, v - 0.24, REACH - 0.05], m.steel));
      bracket(fr, c + a * e, v - (fr.full ? 0.46 : 0.26), w + e, REACH - 0.15, m, 1.5);
    }
  }
};

const braces = (fr: SuperFrame, m: SuperColors, { w, e, v }: Plan, c: number): void => {
  fr.part("braces");
  if (!fr.full) return fr.quad([c - e, 0.1, w + e], [c - e + 0.25, 0.1, w + e], [c + e, v - 0.4, w + e], [c + e - 0.25, v - 0.4, w + e], m.steel);
  const n = Math.max(1, Math.round(v / 3.4));
  for (const b of SIDES) for (let j = 0; j < n; j++) {
    const [y0, y1] = [0.1 + ((v - 0.5) * j) / n, 0.1 + ((v - 0.5) * (j + 1)) / n];
    fr.beam([c - e, y0, w + b * e], [c + e, y1, w + b * e], 0.12, 0.12, m.steel);
    fr.beam([c + e, y0, w + b * e], [c - e, y1, w + b * e], 0.12, 0.12, m.steel);
  }
};

/** Two lamps under the deck, their patches between the brackets, their light on the brackets' cheeks and the legs. */
const lamps = (fr: SuperFrame, { places, w, e, v, u0, u1, depth }: Plan): void => {
  const mid = places.length >> 1;
  const at = places[mid]!;
  const patch = Math.min(1.6, e - 0.05);
  // On the roof the light stays within the house: clear of its party walls and of its back.
  const roof = [Math.min(4, (u1 - u0) / 2 - 0.2, at - 0.05, fr.length - at - 0.05), Math.min(2.9, e * 1.9, depth - 3.05), 0.5] as const;
  const one = (u: number, strength: number, more: Partial<UnderLamp> = {}): void => underLamp(fr, { u, v: v - 0.2, w: REACH - 1.7, color: LAMP_WARM, rx: patch, ry: 1.5, strength, ...more });
  one(at, 0.55, { roof });
  if (!fr.full) return;
  if (mid > 0) one(places[mid - 1]!, 0.4);
  for (const s of SIDES) {
    const [x, y] = [at + s * (e - 0.16), at + s * (e - 0.17)];
    // The cheeks that look at the lamp: on the right leg to the left, on the left one to the right.
    const cheek = (a: Pt, b: Pt, c: Pt, d: Pt, strength: number): void => (s > 0 ? bloomStrip(fr, a, b, c, d, LAMP_WARM, strength) : bloomStrip(fr, b, a, d, c, LAMP_WARM, strength));
    cheek([x, v - 0.5, REACH - 1.4], [x, v - 0.5, w + e], [x, v - 1.7, w + e + 0.1], [x, v - 1.1, REACH - 1.5], 0.55);
    cheek([y, v - 0.5, w + e + 0.1], [y, v - 0.5, w + e - 0.15], [y, 0.3, w + e - 0.15], [y, 0.3, w + e + 0.1], 0.4);
  }
};

const CUTS = { far: 5, medium: [12, 8, 6], full: 14 } as const;

const tankOn = (fr: SuperFrame, m: SuperColors, p: Plan, i: number): void => {
  const { r, w, v, shoulder, rise } = p;
  const c = p.places[i]!;
  const n = fr.full ? CUTS.full : fr.far ? CUTS.far : CUTS.medium[p.places.length - 1]!;
  fr.layer(c - r * 0.7, c + r * 0.7, w - r * 0.7, w + r * 0.7, v, shoulder);
  fr.part("great tank").tube(c, w, v, shoulder, r, r, n, m.skin);
  fr.tube(c, w, shoulder, rise - 0.3, r * 1.04, fr.full ? 0.45 : 0, n, darker(m.skin));
  if (fr.far) return;
  const top = v + 0.7 + (shoulder - v - 1.2) * [0.62, 0.34, 0.8][i % 3]!;
  if (!fr.full) {
    fr.part("gauge").quad(...upright(c - 0.12, c + 0.12, v + 0.65, top, w + r + 0.17), m.accent, { glow: i === 0 ? 0.7 : 0.16 });
    return;
  }
  fr.tube(c, w, rise - 0.3, rise - 0.02, 0.45, 0.45, 8, m.steel, { cap: true });
  fr.part("hoop");
  const hoops = Math.max(2, Math.round((shoulder - v) / HOOPS));
  const apart = (shoulder - v) / hoops;
  for (let k = 0; k < hoops; k++) fr.tube(c, w, v + apart * (k + 0.5) - 0.11, v + apart * (k + 0.5) + 0.11, r + 0.09, r + 0.09, n, m.steel);
  // The keepers' portholes, on two staves by the gauge, between the hoops.
  const [low, high] = [v + apart, v + apart * Math.max(1, hoops - 2)];
  porthole(fr, p, c, i % 2 ? 12 : 9, low, i % 2 ? CREAM : HONEY);
  porthole(fr, p, c, i % 2 ? 9 : 12, high, i % 2 ? HONEY : CREAM);
  fr.part("gauge").box(c - 0.18, c + 0.18, v + 0.5, shoulder - 0.35, w + r - 0.05, w + r + 0.14, DARK, "flr");
  fr.quad(...upright(c - 0.09, c + 0.09, v + 0.65, top, w + r + 0.17), m.accent, { glow: i === 0 ? 0.7 : 0.16 });
  halo(fr, p, c, n);
};

/** A lit porthole in the tank's stave `k`, its middle at `y`. */
const porthole = (fr: SuperFrame, { r, w }: Plan, c: number, k: number, y: number, color: Rgb): void => {
  const a = ((k + 0.5) / CUTS.full) * Math.PI * 2;
  const q = r * Math.cos(Math.PI / CUTS.full) + 0.03;
  const u = c + Math.cos(a) * q;
  litPane(fr, PORTHOLE, rounded((x, h) => [u - Math.sin(a) * x, h, w - Math.sin(a) * q - Math.cos(a) * x], 0.4, y, 0.4, 10), { color, strength: 0.85 }, { shape: "round", room: "works", between: [u - 1.6, u + 1.6], floor: y - 1.3, seed: k, bars: 1 });
};

/** The back of a shell a little wider than the tank: it shows past the tank's outline alone, wherever it is seen from. */
const halo = (fr: SuperFrame, { r, w, v, shoulder, rise }: Plan, c: number, n: number): void => {
  const q = r + 0.09 + HALO;
  const at = (i: number, y: number, s: number): Pt => [c + Math.cos((i / n) * Math.PI * 2) * s, y, w - Math.sin((i / n) * Math.PI * 2) * s];
  fr.part("rim");
  for (let j = 0; j < n; j++) {
    fr.quad(at(j + 1, v + 0.05, q), at(j, v + 0.05, q), at(j, shoulder, q), at(j + 1, shoulder, q), COLD, { glow: 0.3 });
    fr.quad(at(j + 1, shoulder, q + 0.02), at(j, shoulder, q + 0.02), at(j, rise - 0.24, 0.55), at(j + 1, rise - 0.24, 0.55), COLD, { glow: 0.3 });
  }
};

const full = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { places, isDish, u0, u1, r, w, e, v, shoulder, rise } = p;
  for (const s of SIDES) rimSide(fr, (s > 0 ? u1 : u0) + s * 0.02, s, w - r - 0.3, REACH, v - 0.13, v - 0.05);
  railing(fr, [[u0 + 0.06, w - r], [u0 + 0.06, REACH - 0.06], [u1 - 0.06, REACH - 0.06], [u1 - 0.06, w - r]], v, m, { rail: chilled });
  fr.part("water main");
  for (let i = 0; i + 1 < places.length; i++) if (!isDish(i) && !isDish(i + 1)) fr.beam([places[i]! + r * 0.6, shoulder + 0.3, w], [places[i + 1]! - r * 0.6, shoulder + 0.3, w], 0.42, 0.42, m.steel);
  fr.tube(places[isDish(0) ? places.length - 1 : 0]!, w, 0.05, v - 0.2, 0.3, 0.3, 8, darker(m.skin));
  mast(fr, u1 - 0.35, w - r - 0.1, v, rise - v + 3);
  ties(fr, m, { up: { u: places[0]! + e + 0.5, w: w - e + 0.1, v: v - 0.9, by: "ladder" }, pipes: [places.at(-1)! - 0.3, w + 0.4, v - 0.3], coolers: [[places[0]! + e + 0.6, 0, w - 0.5]] });
};

export const wodociag: SuperKind<WodociagSize> = {
  type: "wodociag",
  heart: () => null,
  lesser: [PORTHOLE],
  draw: (fr, m, o) => {
    const p = planOf(fr.length, o);
    const { u0, u1, r, w, v } = p;
    legs(fr, m, p);
    deck(fr, u0, u1, w - r - 0.3, REACH, v, m, 0.18, fr.full ? "fblrtd" : fr.far ? "ft" : "ftd");
    if (!fr.far) {
      rim(fr, u0, v - 0.09, u1, v - 0.09, REACH + 0.02, 0.4);
      lamps(fr, p);
    }
    p.places.forEach((_, i) => {
      if (!p.isDish(i)) tankOn(fr, m, p, i);
    });
    if (fr.full) return full(fr, m, p);
    if (fr.far) return;
    fr.part("railing").quad(...upright(u0, u1, v + 0.85, v + 0.97, REACH - 0.05), m.steel);
    mast(fr, u1 - 0.35, w - r - 0.1, v, p.rise - v + 2);
  },
  envelope: (length, _, o) => {
    const p = planOf(length, o);
    const i = p.places.findIndex((_u, k) => p.isDish(k));
    if (i < 0) return { adWall: null, roofPad: null };
    const u = p.places[i]!;
    return { adWall: null, roofPad: { u0: u - p.r, u1: u + p.r, w0: p.w - p.r, w1: p.w + p.r, v: p.v, big: { u, w: p.w } } };
  },
};
