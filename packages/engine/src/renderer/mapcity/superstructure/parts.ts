import { DARK, type SuperColors, darker, lighter, rgb } from "./colors";
import { type Paint, type Pt, type Rgb, type SuperFrame, mix, scale } from "./frame";
import { bloomDisc } from "./glow";

/** What the superstructures of 2077 are built of (ADR-0143, P3b): what carries them, by name (`SuperFrame.bears`), and the gear of those who live in them. */

/** The dark slope between the cornice and a superstructure's footing: it parts the street's light from the light up here. It runs in to `w0`; its back may be wider than its front. */
export const slope = (fr: SuperFrame, u0: number, u1: number, w0: number, w1: number, high: number, b0 = u0, b1 = u1): void => {
  const TILE: Rgb = [0.13, 0.12, 0.165];
  const [edge, deep] = [0.12, 1.15];
  const s = deep * 0.8;
  const top = w1 - deep;
  fr.part("slope").quad([u0 + edge, 0, w1], [u1 - edge, 0, w1], [u1 - s, high, top], [u0 + s, high, top], TILE);
  fr.quad([b0 + edge, 0, w0], [u0 + edge, 0, w1], [u0 + s, high, top], [b0 + s, high, w0], TILE);
  fr.quad([u1 - edge, 0, w1], [b1 - edge, 0, w0], [b1 - s, high, w0], [u1 - s, high, top], TILE);
  fr.quad([u0 + s, high, top], [u1 - s, high, top], [b1 - s, high, w0], [b0 + s, high, w0], TILE);
};

/** A footing: a dark solid block on the roof, a layer of its own. */
export const footing = (fr: SuperFrame, u0: number, u1: number, v: number, w0: number, w1: number, faces = "flr"): void => {
  fr.part("footing").box(u0, u1, 0, v, w0, w1, DARK, faces);
  fr.layer(u0, u1, w0, w1, 0, v);
};

/** A bearing piece that is a box, a bar or a plate. */
export const bearBox = (fr: SuperFrame, kind: string, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, paint: Paint, faces?: string): void => fr.bears(kind, () => fr.box(u0, u1, v0, v1, w0, w1, paint, faces));
export const bearBeam = (fr: SuperFrame, kind: string, p: Pt, q: Pt, a: number, b: number, paint: Paint): void => fr.bears(kind, () => fr.beam(p, q, a, b, paint));
export const bearPlate = (fr: SuperFrame, kind: string, pts: readonly Pt[], paint: Paint): void => fr.bears(kind, () => fr.plate(pts, paint));

export const post = (fr: SuperFrame, u: number, w: number, v0: number, v1: number, m: SuperColors, g = 0.24, faces = "fblr"): void => bearBox(fr, "post", u - g / 2, u + g / 2, v0, v1, w - g / 2, w + g / 2, m.steel, faces);

/** A girder running out to the street, its top at `v`. */
export const girder = (fr: SuperFrame, u: number, v: number, w0: number, w1: number, m: SuperColors, h = 0.26, g = 0.24, faces = "lrdf"): void => bearBox(fr, "girder", u - g / 2, u + g / 2, v - h, v, w0, w1, m.steel, faces);

/** A bracket under `v` from the wall at `w0` out to `w1`: a curved plate near, a triangle on a phone. */
export const bracket = (fr: SuperFrame, u: number, v: number, w0: number, w1: number, m: SuperColors, h = 1): void => {
  const out = w1 - w0;
  const curve: Pt[] = fr.full ? [[u, v - h * 0.6, w0 + out * 0.3], [u, v - h * 0.25, w0 + out * 0.68]] : [];
  bearPlate(fr, "bracket", [[u, v, w0], [u, v - h, w0], ...curve, [u, v, w1]], darker(m.steel));
};

/** A bar for a phone: its front and its two sides. */
export const bearBar = (fr: SuperFrame, kind: string, p: Pt, q: Pt, g: number, m: SuperColors): void => fr.bears(kind, () => {
  const at = (o: Pt, i: number, j: number): Pt => [o[0] + (i * g) / 2, o[1], o[2] + (j * g) / 2];
  fr.quad(at(p, -1, 1), at(p, 1, 1), at(q, 1, 1), at(q, -1, 1), m.steel);
  fr.quad(at(p, 1, 1), at(p, 1, -1), at(q, 1, -1), at(q, 1, 1), m.steel);
  fr.quad(at(p, -1, -1), at(p, -1, 1), at(q, -1, 1), at(q, -1, -1), m.steel);
});

/** A deck whose top is at `v`: a layer. */
export const deck = (fr: SuperFrame, u0: number, u1: number, w0: number, w1: number, v: number, m: SuperColors, thick = 0.2, faces = "flrtd"): void => {
  fr.part("deck").box(u0, u1, v - thick, v, w0, w1, m.steel, faces);
  fr.layer(u0, u1, w0, w1, v - thick, v);
};

const IRON = scale(DARK, 0.5);
export interface Railing {
  readonly high?: number;
  /** The longest stretch between two posts (m). */
  readonly step?: number;
  /** Its handrail catches a light of this colour. */
  readonly rail?: Rgb;
  /** Wrought iron, all but black. */
  readonly iron?: boolean;
  /** Towards the street it has posts alone: the shader draws its pickets on the panes behind it. */
  readonly drawn?: boolean;
}

/** A railing along (u, w) points: posts, two rails and two bars a stretch; none on a phone or afar. */
export const railing = (fr: SuperFrame, pts: readonly (readonly [number, number])[], v: number, m: SuperColors, { high = 0.95, step = 2.1, rail, iron, drawn }: Railing = {}): void => {
  if (!fr.full) return;
  const paint = iron ? IRON : m.steel;
  fr.part("railing");
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(l / step));
    fr.beam([a[0], v + high, a[1]], [b[0], v + high, b[1]], 0.05, 0.07, rail ?? paint, rail ? { glow: 1 } : undefined);
    fr.beam([a[0], v + 0.16, a[1]], [b[0], v + 0.16, b[1]], 0.05, 0.04, paint);
    const upright = (t: number, wide: number): void => {
      const [u, w] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const [du, dw] = [(((b[0] - a[0]) / l) * wide) / 2, (((b[1] - a[1]) / l) * wide) / 2];
      fr.plate([[u - du, v, w - dw], [u + du, v, w + dw], [u + du, v + high, w + dw], [u - du, v + high, w - dw]], paint);
    };
    for (let k = 0; k < n; k++) for (const [t, wide] of [[0, 0.08], [0.33, 0.035], [0.67, 0.035]] as const) if (!t || !drawn || a[1] !== b[1]) upright((k + t) / n, wide);
  }
};

const LADDER = 0.2;
/** A ladder up from `v0` to `v1` in front of what stands at `w`. */
export const ladder = (fr: SuperFrame, u: number, w: number, v0: number, v1: number, paint: Paint, rung = 0.4, over = 0.9): void => {
  fr.part("ladder");
  for (const d of [-LADDER, LADDER]) fr.box(u + d - 0.03, u + d + 0.03, v0, v1 + over, w, w + 0.05, paint, "flr");
  for (let v = v0 + rung * 0.75; v < v1; v += rung) fr.box(u - LADDER, u + LADDER, v, v + 0.04, w, w + 0.04, paint, "ft");
};

/** A flight of steps from the roof up to `v`, to the right (`to` 1) or to the left. */
const flight = (fr: SuperFrame, u: number, w: number, v: number, to: number, m: SuperColors): void => {
  fr.part("steps");
  const l = v * 1.15;
  for (const d of [-0.35, 0.35]) fr.beam([u, 0.02, w + d], [u + to * l, v, w + d], 0.06, 0.16, m.steel);
  const n = Math.max(2, Math.round(v / 0.28));
  for (let i = 0; i < n; i++) {
    const [x, y] = [u + (to * l * (i + 0.5)) / n, (v * (i + 0.5)) / n];
    fr.box(Math.min(x, x + to * 0.24), Math.max(x, x + to * 0.24), y, y + 0.04, w - 0.34, w + 0.34, m.steel, "tf");
  }
};

export interface Ties {
  /** The way up from the roof: its foot (kept on the front), how high it climbs, a ladder or a flight of steps to one side. */
  readonly up: { readonly u: number; readonly w: number; readonly v: number; readonly by: "ladder" | 1 | -1 };
  /** Three pipes down to the roof behind the cornice: the first one's place and their top. */
  readonly pipes: readonly [u: number, w: number, v: number];
  /** Air conditioners: their middle, their foot, their front. */
  readonly coolers: readonly Pt[];
}

/** Where the pipes go down into the roof (m): behind the crown on its edge. */
const PIPES = -0.75;
/** What ties a superstructure to its house: the way up, pipes to the cornice, air conditioners. Near on a computer alone. */
export const ties = (fr: SuperFrame, m: SuperColors, { up, pipes, coolers }: Ties): void => {
  if (!fr.full) return;
  const u = Math.max(0.3, Math.min(fr.length - 0.3, up.u));
  if (up.by === "ladder") ladder(fr, u, up.w, 0, up.v, m.steel);
  else flight(fr, u, up.w, up.v, up.by, m);
  const [p, w, top] = pipes;
  fr.part("pipes");
  for (let i = 0; i < 3; i++) {
    const paint = i === 1 ? darker(m.skin) : DARK;
    fr.box(p + i * 0.2 - 0.05, p + i * 0.2 + 0.05, 0.1, top, w - 0.05, w + 0.05, paint, "flr");
    if (w < PIPES - 0.3) fr.box(p + i * 0.2 - 0.05, p + i * 0.2 + 0.05, 0.1, 0.2, w, PIPES, paint, "lrt");
  }
  if (w < PIPES - 0.3) fr.box(p - 0.15, p + 0.6, 0.05, 0.65, PIPES - 0.27, PIPES, lighter(m.steel), "flrt");
  for (const [a, v, front] of coolers) cooler(fr, a, v, front);
};

const cooler = (fr: SuperFrame, u: number, v: number, w: number): void => {
  if (u < 0.45 || u > fr.length - 0.45) return;
  fr.part("air conditioner").box(u - 0.42, u + 0.42, v, v + 0.62, w - 0.4, w, [0.33, 0.34, 0.36], "flrt");
  fr.quad([u - 0.25, v + 0.1, w + 0.01], [u + 0.25, v + 0.1, w + 0.01], [u + 0.25, v + 0.52, w + 0.01], [u - 0.25, v + 0.52, w + 0.01], DARK);
};

const WARNING: Rgb = [1, 0.16, 0.14];
/** A mast with a warning light: a plain plate on a phone, none afar. It may stand over the rise. */
export const mast = (fr: SuperFrame, u: number, w: number, v: number, high: number, plain = high): void => {
  if (fr.far) return;
  fr.part("mast", true);
  if (!fr.full) {
    fr.quad([u - 0.08, v, w], [u + 0.08, v, w], [u + 0.08, v + plain, w], [u - 0.08, v + plain, w], DARK);
    return;
  }
  fr.box(u - 0.07, u + 0.07, v, v + high, w - 0.07, w + 0.07, DARK, "blr");
  fr.quad([u - 0.07, v, w + 0.07], [u + 0.07, v, w + 0.07], [u + 0.07, v + high, w + 0.07], [u - 0.07, v + high, w + 0.07], rgb("#3c4866"), { glow: 0.35 });
  fr.part("warning light", true).box(u - 0.13, u + 0.13, v + high, v + high + 0.24, w - 0.13, w + 0.13, WARNING, "fblrt", { glow: 1 });
  fr.part("mast", true);
  for (const [t, s] of [[0.55, 0.8], [0.72, 0.6], [0.85, 0.4]] as const) fr.box(u - s, u + s, v + high * t, v + high * t + 0.05, w - 0.025, w + 0.025, DARK, "fb");
};

/** A small water tank on four legs, over the rise if need be. */
export const tank = (fr: SuperFrame, u: number, w: number, v: number, r: number, high: number, paint: Rgb): void => {
  if (fr.far) return;
  fr.part("tank", true);
  const n = fr.full ? 10 : 7;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) fr.box(u + a * r * 0.62 - 0.06, u + a * r * 0.62 + 0.06, v, v + 0.9, w + b * r * 0.62 - 0.06, w + b * r * 0.62 + 0.06, DARK, "fblr");
  fr.tube(u, w, v + 0.9, v + 0.9 + high, r, r, n, paint);
  fr.tube(u, w, v + 0.9 + high, v + 1.35 + high, r * 1.05, 0, n, darker(paint));
};

export const chimney = (fr: SuperFrame, u: number, w: number, v0: number, v1: number, r: number): void => {
  fr.part("chimney").tube(u, w, v0, v1, r, r, fr.full ? 8 : 5, DARK, { cap: true });
  if (fr.full) fr.tube(u, w, v1 - 0.5, v1 - 0.3, r * 1.25, r * 1.25, 8, darker(DARK), { cap: true });
};

const LINEN = ["#7d6a78", "#8c8474", "#4f6276", "#7a4a44"] as const;
/** Washing on a line. */
export const washing = (fr: SuperFrame, u0: number, u1: number, v: number, w: number): void => {
  if (!fr.full) return;
  fr.part("washing").beam([u0, v, w], [u1, v, w], 0.02, 0.02, DARK);
  const n = Math.floor((u1 - u0) / 0.62);
  for (let i = 0; i < n; i++) {
    if (i % 4 === 2) continue;
    const [a, high] = [u0 + 0.12 + i * 0.62, 0.5 + ((i * 37) % 5) * 0.09];
    fr.plate([[a, v - high, w], [a + 0.46, v - high, w], [a + 0.46, v - 0.02, w], [a, v - 0.02, w]], rgb(LINEN[i % 4]!));
  }
};

/** An ad on a superstructure: its face's corners from the lower left as read, its field of the ads atlas, its colour. */
export interface AdWall {
  readonly corners: readonly [Pt, Pt, Pt, Pt];
  readonly cell: number;
  readonly color: Rgb;
}

/** An ad's dark board facing the street, its light's bloom behind it; its face goes with the signs (`AdWall`). */
export const adBoard = (fr: SuperFrame, ad: AdWall): void => {
  const [[u0, v0, w], , [u1, v1]] = ad.corners;
  fr.part("ad board").box(u0 - 0.1, u1 + 0.1, v0 - 0.1, v1 + 0.1, w - AD_OFF - 0.16, w - AD_OFF, DARK, fr.full ? "fblrtd" : "flr");
};

/** How far an ad's face stands off its board (m). */
export const AD_OFF = 0.08;

/** The bloom of an ad on the wall behind it. */
export const adBloom = (fr: SuperFrame, u: number, v: number, w: number, rx: number, ry: number, color: Rgb, strength: number, n = 10): void => bloomDisc(fr, (x, y) => [u + x, v + y, w], rx, ry, color, strength, n);

/** Old copper on a roof. */
export const patina = (c: Rgb, by: number): Rgb => mix(c, rgb("#3f6a5c"), by);
export const chilled = scale(rgb("#7d93c4"), 0.3);
