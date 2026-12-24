import { COLD, DARK, rgb } from "./colors";
import { type Paint, type Pt, type Rgb, type SuperFrame, mix, scale } from "./frame";

/**
 * The light of the superstructures of 2077 (ADR-0143, P3b). A house has one heart, one big lit place with a name, and the
 * rest of it stays in the dusk: panes shaded down to the floor, people and plants against them, a bloom on what is by
 * them, a cold line of sky on the edges, and dark glass that holds the sky.
 */

/** A point of a flat face: across it and up it. */
export type OnFace = (x: number, y: number) => Pt;

/** The floor of a lit room: redder, and this much of its light left. */
const FLOOR = { tint: rgb("#a8401c"), by: 0.3 } as const;

/** The game's night takes more of a low light than the design's picture did: so much of what the floor lacks is given back (in the shots of the game). */
const LIFT = 0.35;

const share = (x: number): number => Math.max(0, Math.min(1, x));

/** Light in a room seen through its glass: full by the lamp up at `v1`, `floor` of it and redder down at `v0`. */
export const lamplit = (color: Rgb, v0: number, v1: number, floor = 0.45): ((p: Pt) => Rgb) => {
  const low = scale(mix(color, FLOOR.tint, FLOOR.by), floor + (1 - floor) * LIFT);
  return (p) => mix(low, color, share((p[1] - v0) / (v1 - v0)));
};

const NIGHT_GLASS: Rgb = [0.03, 0.034, 0.055];
const SKY_GLASS: Rgb = [0.5, 0.55, 0.78];
/** Dark glass: the sky in its upper right corner. */
export const mirrored = (u0: number, u1: number, v0: number, v1: number) => (p: Pt): Rgb => mix(NIGHT_GLASS, SKY_GLASS, share((p[1] - v0) / (v1 - v0)) * share((p[0] - u0) / (u1 - u0 + 1e-6)));

/** Dark glass seen from the side or from over the roofs: the sky in it from its foot up. */
export const skyward = (v0: number, v1: number) => (p: Pt): Rgb => mix(NIGHT_GLASS, SKY_GLASS, 0.75 * share((p[1] - v0) / (v1 - v0)));

export interface Light {
  readonly color: Rgb;
  readonly strength: number;
  /** What is left of it by the floor. */
  readonly floor?: number;
}

const hexOf = (c: Rgb): string => c.map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");

/** A lit pane of the room `room`, shaded from its lamp down to its floor (the pane's own height, or `span`). */
export const litPane = (fr: SuperFrame, room: string, pts: readonly Pt[], { color, strength, floor = 0.45 }: Light, span?: readonly [number, number]): void => {
  const heights = pts.map((p) => p[1]);
  const [v0, v1] = span ?? [Math.min(...heights), Math.max(...heights)];
  fr.ledger?.panes.push({ room, color: hexOf(color), strength });
  fr.part(room).fan(pts, lamplit(color, v0, v1, floor), { glow: strength });
};

/** An upright pane facing the street at `w`. */
export const upright = (u0: number, u1: number, v0: number, v1: number, w: number): [Pt, Pt, Pt, Pt] => [[u0, v0, w], [u1, v0, w], [u1, v1, w], [u0, v1, w]];

/** A window with nobody in: dark, the sky in it. */
export const darkPane = (fr: SuperFrame, u0: number, u1: number, v0: number, v1: number, w: number): void => fr.quad(...upright(u0, u1, v0, v1, w), mirrored(u0, u1, v0, v1));

/** A strip of a frame or a glazing bar before a pane. */
export const bar = (fr: SuperFrame, u0: number, u1: number, v0: number, v1: number, w: number): void => {
  fr.part("glazing bars").quad(...upright(u0, u1, v0, v1, w), DARK);
};

const SHADOW: Rgb = [0.045, 0.035, 0.055];

/** People against the light: leant on a rail, side on with a cup, bent over a table. Their body, their arm, the middle of their head, in shares of a man of 1.7 m across and of his height. */
export type Pose = "lean" | "cup" | "bend";
type Outline = readonly (readonly [number, number])[];
const POSES: Readonly<Record<Pose, { readonly body: Outline; readonly arm: Outline; readonly head: readonly [number, number] }>> = {
  lean: { body: [[-0.14, 0], [0.12, 0], [0.13, 0.46], [0.21, 0.8], [0.08, 0.87], [-0.07, 0.87], [-0.21, 0.79], [-0.14, 0.46]], arm: [[0.2, 0.79], [0.45, 0.6], [0.43, 0.54], [0.14, 0.64]], head: [0.06, 0.945] },
  cup: { body: [[-0.11, 0], [0.08, 0], [0.09, 0.44], [0.16, 0.78], [0.05, 0.87], [-0.06, 0.87], [-0.19, 0.78], [-0.13, 0.44]], arm: [[0.08, 0.72], [0.34, 0.7], [0.34, 0.64], [0.08, 0.58]], head: [0.02, 0.945] },
  bend: { body: [[-0.24, 0], [0.12, 0], [0.2, 0.33], [0.36, 0.64], [0.22, 0.75], [-0.06, 0.58], [-0.22, 0.32]], arm: [[0.3, 0.62], [0.52, 0.45], [0.98, 0.45], [0.98, 0.39], [0.42, 0.39]], head: [0.38, 0.8] },
};

export interface Figure {
  readonly pose: Pose;
  readonly high?: number;
  /** Turned the other way. */
  readonly mirror?: boolean;
}

/** A person standing at (0, 0) of a face: some fourteen triangles. */
export const person = (fr: SuperFrame, on: OnFace, { pose, high = 1.7, mirror = false }: Figure): void => {
  const { body, arm, head } = POSES[pose];
  const s = ((mirror ? -1 : 1) * high) / 1.7;
  fr.part("people");
  for (const shape of [body, arm]) {
    const pts = shape.map(([x, y]) => on(x * s, y * high));
    // Wound to face the street: an outline told clockwise, or a mirrored one, runs backwards.
    fr.fan(mirror === clockwise(shape) ? pts : pts.reverse(), SHADOW);
  }
  fr.fan(Array.from({ length: 7 }, (_, i) => {
    const a = (i * Math.PI * 2) / 7;
    return on(head[0] * s + Math.cos(a) * 0.054 * high, head[1] * high + Math.sin(a) * 0.068 * high);
  }), SHADOW);
};

const clockwise = (shape: Outline): boolean => shape.reduce((sum, [x, y], i) => sum + x * shape[(i + 1) % shape.length]![1] - y * shape[(i + 1) % shape.length]![0], 0) < 0;

const FILAMENT: Rgb = [1, 0.95, 0.8];
/** A lamp in a room: a bright dot on its glass, four triangles. */
export const lamp = (fr: SuperFrame, on: OnFace, r = 0.13): void => {
  fr.part("lamp").fan(Array.from({ length: 6 }, (_, i) => on(Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r)), FILAMENT, { glow: 1.05 });
};

/** A potted plant against a pane: three leaves. */
export const plant = (fr: SuperFrame, u: number, v: number, w: number, high = 1.1): void => {
  fr.part("plants");
  for (const d of [-0.42, 0.05, 0.5]) fr.fan([[u - 0.09, v, w], [u + 0.09, v, w], [u + d, v + high * (1 - Math.abs(d) * 0.6), w]], [0.05, 0.085, 0.07]);
};

/** The bloom round a heart or a sign: bright in its middle, nothing at its rim. */
export const bloomDisc = (fr: SuperFrame, on: OnFace, rx: number, ry: number, color: Rgb, strength = 0.3, n = 10): void => {
  fr.part("bloom");
  const rim = (i: number): Pt => on(Math.cos((i / n) * Math.PI * 2) * rx, Math.sin((i / n) * Math.PI * 2) * ry);
  for (let i = 0; i < n; i++) fr.bloom([on(0, 0), rim(i), rim(i + 1)], color, [strength, 0, 0]);
};

/** The bloom in a strip: a and b by the light, c and d where it dies. */
export const bloomStrip = (fr: SuperFrame, a: Pt, b: Pt, c: Pt, d: Pt, color: Rgb, strength = 0.3): void => {
  fr.part("bloom").bloom([a, b, c, d], color, [strength, strength, 0, 0]);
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

/** A lamp under a deck, with its patch of light on the underside. */
export const underLamp = (fr: SuperFrame, { u, v, w, color, rx = 1.2, ry = rx * 1.35, strength = 0.3, roof }: UnderLamp): void => {
  if (!fr.full) {
    fr.part("lamp").quad(...upright(u - 0.2, u + 0.2, v - 0.32, v - 0.06, w), color, { glow: 0.95 });
    return;
  }
  // A flat lamp in a dark hood on a short arm: a bare cube of light hung there like a lantern off its cable.
  fr.part("lamp hood").box(u - 0.07, u + 0.07, v - 0.2, v, w - 0.07, w + 0.07, DARK, "flr");
  fr.box(u - 0.25, u + 0.25, v - 0.34, v - 0.2, w - 0.25, w + 0.25, DARK, "flrd");
  fr.part("lamp").box(u - 0.17, u + 0.17, v - 0.44, v - 0.34, w - 0.17, w + 0.17, color, "flrd", { glow: 0.95 });
  bloomDisc(fr, (x, y) => [u + x, v - 0.03, w - y], rx, ry, color, strength);
  if (roof) bloomDisc(fr, (x, y) => [u + x, fr.bed + 0.04, -3 + y], roof[0], roof[1], color, roof[2]);
};

/** A thin line of light on an edge towards the street: the accent, near alone. */
export const neonLine = (fr: SuperFrame, u0: number, u1: number, v: number, w: number, color: Paint, strength = 0.55): void => {
  if (!fr.far) fr.part("neon line").quad(...upright(u0, u1, v, v + 0.1, w), color, { glow: strength });
};
