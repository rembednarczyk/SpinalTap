import { PANE_STEP, type PaneCode, paneMeta } from "../../../npr/toon-panes";
import { COLD, DARK, LAMPS, rgb } from "./colors";
import { type Paint, type Pt, type Rgb, type SuperFrame, normalOf, scale, steps } from "./frame";

/**
 * The light of the superstructures of 2077 (ADR-0143, P3b). A house has one heart, one big lit place with a name, and the
 * rest of it stays in the dusk: panes with their rooms behind them, a bloom on what is by them and a cold line of sky on
 * the edges.
 */

/** A point of a flat face: across it and up it. */
export type OnFace = (x: number, y: number) => Pt;

export interface Light {
  readonly color: Rgb;
  readonly strength: number;
}

/** What a pane is besides its outline and its light (`paneMeta`): its shape, its bars, the room behind it. */
export interface PaneLook extends Partial<Pick<PaneCode, "shape" | "room" | "bars" | "transom" | "rail" | "seed" | "behind">> {
  /** Its room's walls, along the front for a pane that faces the street and in from it for one on a side; its own neighbourhood without one. */
  readonly between?: readonly [number, number];
  /** Its room's floor. */
  readonly floor?: number;
  /** The whole outline this pane is a part of: its middle and half its width across, its foot and its top. */
  readonly of?: { readonly mid: number; readonly half: number; readonly v0: number; readonly v1: number };
}

/** The light of a room whose lamps are out: what the street and the sky show of it. */
const OUT: Light = { color: rgb("#d8b48c"), strength: 0.8 };
/** How far a room goes past its pane where nobody says (m), and its floor under the pane's foot. */
const PAST = 0.75;
const SILL = 0.5;

const hexOf = (c: Rgb): string => c.map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");

/** One flat polygon that is a hole in its wall: the shader draws the reveal, the frame and the room (ADR-0143 P3b-2). `light` null: its lamps are out. */
const glass = (fr: SuperFrame, pts: readonly Pt[], light: Light | null, look: PaneLook): void => {
  const n = normalOf(pts);
  if (!n) return;
  // Its own axes: level and to the right as seen from before it, and up its plane.
  const l = Math.hypot(n[0], n[2]) || 1;
  const across: Pt = [n[2] / l, 0, -n[0] / l];
  const up: Pt = [n[1] * across[2] - n[2] * across[1], n[2] * across[0] - n[0] * across[2], n[0] * across[1] - n[1] * across[0]];
  const dot = (a: Pt, b: Pt): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const [xs, ys] = [pts.map((p) => dot(p, across)), pts.map((p) => dot(p, up))];
  const [x0, x1, y0, y1] = look.of ? [look.of.mid - look.of.half, look.of.mid + look.of.half, look.of.v0, look.of.v1] : [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const mid = (x0 + x1) / 2;
  const foot = look.of?.v0 ?? Math.min(...pts.map((p) => p[1]));
  const ends = (look.between ?? []).map((e) => e * (Math.abs(across[0]) > 0.5 ? across[0] : across[2]));
  // Without a hall as far to either side, in the whole steps it is told in.
  const alone = Math.round(((x1 - x0) / 2 + PAST) / PANE_STEP.side) * PANE_STEP.side;
  const { meta, alpha } = paneMeta({
    half: (x1 - x0) / 2, high: y1 - y0, shape: look.shape ?? "rect", room: look.room ?? "home", lit: light !== null, seed: look.seed ?? 0,
    bars: look.bars ?? 0, transom: look.transom ?? false, rail: look.rail ?? false, behind: look.behind ?? 0,
    left: ends.length ? mid - Math.min(...ends) : alone, right: ends.length ? Math.max(...ends) - mid : alone,
    under: look.floor === undefined ? SILL : foot - look.floor,
  });
  const { color, strength } = light ?? OUT;
  fr.fan(pts, scale(color, strength), { ...(light ? { glow: 1 } : {}), meta, alpha, uv: pts.map((_, i) => [xs[i]! - mid, ys[i]! - y0]) });
};

/** A lit pane of the room `room` of its house: a name of the heart or of a lesser light. */
export const litPane = (fr: SuperFrame, room: string, pts: readonly Pt[], light: Light, look: PaneLook = {}): void => {
  fr.ledger?.panes.push({ room, color: hexOf(light.color), strength: light.strength });
  glass(fr.part(room), pts, light, look);
};

/** A pane with nobody in: the same hole and the same room, its lamps out. */
export const darkPane = (fr: SuperFrame, pts: readonly Pt[], look: PaneLook = {}): void => glass(fr.part("dark pane"), pts, null, look);

/** An upright pane facing the street at `w`. */
export const upright = (u0: number, u1: number, v0: number, v1: number, w: number): [Pt, Pt, Pt, Pt] => [[u0, v0, w], [u1, v0, w], [u1, v1, w], [u0, v1, w]];

/** The outline of a pane under half a circle, on a face: from -half to half across, its foot at `v0`, its top at `v1`. `n` cuts of the arc. */
export const arched = (on: OnFace, half: number, v0: number, v1: number, n = 6): Pt[] => [on(-half, v0), on(half, v0), ...steps(0, Math.PI, n).map((a) => on(Math.cos(a) * half, v1 - half + Math.sin(a) * half))];

/** The outline of a round pane, `n` corners on its rim. */
export const rounded = (on: OnFace, rx: number, mid: number, ry: number, n: number): Pt[] => Array.from({ length: n }, (_, i) => {
  const a = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
  return on(Math.cos(a) * rx, mid + Math.sin(a) * ry);
});

/** The bloom round a heart or a sign: bright in its middle, nothing at its rim. One-sided as every face is, `on` counter-clockwise as seen. */
export const bloomDisc = (fr: SuperFrame, on: OnFace, rx: number, ry: number, color: Rgb, strength = 0.3, n = 10): void => {
  fr.part("bloom");
  const rim = (i: number): Pt => on(Math.cos((i / n) * Math.PI * 2) * rx, Math.sin((i / n) * Math.PI * 2) * ry);
  for (let i = 0; i < n; i++) fr.bloom([on(0, 0), rim(i), rim(i + 1)], color, [strength, 0, 0], LAMPS.includes(color));
};

/** The bloom in a strip: a and b by the light, c and d where it dies; counter-clockwise as seen, for the card draws one side of it alone. */
export const bloomStrip = (fr: SuperFrame, a: Pt, b: Pt, c: Pt, d: Pt, color: Rgb, strength = 0.3): void => {
  fr.part("bloom").bloom([a, b, c, d], color, [strength, strength, 0, 0], LAMPS.includes(color));
};

/** Half the width of the sky's line on an edge (m). */
const RIM = 0.035;
/** The sky's cold line on an edge facing the street, level or upright: it cuts the dark mass from the night. `half`: half its width, more on a mass that stands far in. */
export const rim = (fr: SuperFrame, u0: number, v0: number, u1: number, v1: number, w: number, strength = 0.34, half = RIM): void => {
  const upright = Math.abs(v1 - v0) > Math.abs(u1 - u0);
  const [a, b] = upright ? [half, 0] : [0, half];
  fr.part("rim").quad([u0 - a, v0 - b, w], upright ? [u0 + a, v0, w] : [u1, v1 - b, w], [u1 + a, v1 + b, w], upright ? [u1 - a, v1, w] : [u0, v0 + b, w], COLD, { glow: strength });
};

/** The same line along a side: `s` 1 on the right end, -1 on the left. */
export const rimSide = (fr: SuperFrame, u: number, s: number, w0: number, w1: number, v0: number, v1: number, strength = 0.34): void => {
  fr.part("rim").quad(...sideOn(u, s, w0, w1, v0, v1), COLD, { glow: strength });
};

/** A rectangle on a face turned to the right (`s` 1) or to the left (-1). */
export const sideOn = (u: number, s: number, w0: number, w1: number, v0: number, v1: number): [Pt, Pt, Pt, Pt] => (s > 0 ? [[u, v0, w1], [u, v0, w0], [u, v1, w0], [u, v1, w1]] : [[u, v0, w0], [u, v0, w1], [u, v1, w1], [u, v1, w0]]);

export interface UnderLamp {
  readonly u: number;
  /** The underside it hangs from. */
  readonly v: number;
  readonly w: number;
  readonly color: Rgb;
  /** Its patch on the underside: half as wide and as deep as this, between the brackets. */
  readonly rx?: number;
  readonly ry?: number;
  readonly strength?: number;
  /** Its patch on the roof below: half its width and depth, its strength. */
  readonly roof?: readonly [number, number, number];
}

/** Half the length of a lamp under a deck and how deep its hood is (m). */
const LAMP = { half: 0.7, hood: 0.14 } as const;

/** A lamp under a deck, with its patch of light on the underside. */
export const underLamp = (fr: SuperFrame, { u, v, w, color, rx = 1.2, ry = rx * 1.35, strength = 0.3, roof }: UnderLamp): void => {
  if (!fr.full) {
    fr.part("lamp").quad(...upright(u - LAMP.half, u + LAMP.half, v - 0.24, v - 0.06, w), color, { glow: 0.95 });
    return;
  }
  // A long lamp in its dark hood, flat against the underside: one on an arm read as a cube of light in the air (G-2087).
  fr.part("lamp hood").box(u - LAMP.half, u + LAMP.half, v - LAMP.hood, v, w - 0.16, w + 0.16, DARK, "flr");
  fr.part("lamp").box(u - LAMP.half + 0.07, u + LAMP.half - 0.07, v - LAMP.hood - 0.06, v - LAMP.hood, w - 0.11, w + 0.11, color, "flrd", { glow: 0.95 });
  bloomDisc(fr, (x, y) => [u + x, v - 0.03, w + y], rx, ry, color, strength);
  if (roof) bloomDisc(fr, (x, y) => [u + x, fr.bed + 0.04, -3 - y], roof[0], roof[1], color, roof[2]);
};

/** A thin line of light on an edge towards the street: the accent, near alone. */
export const neonLine = (fr: SuperFrame, u0: number, u1: number, v: number, w: number, color: Paint, strength = 0.55): void => {
  if (!fr.far) fr.part("neon line").quad(...upright(u0, u1, v, v + 0.1, w), color, { glow: strength });
};
