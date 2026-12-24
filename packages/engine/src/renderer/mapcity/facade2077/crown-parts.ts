import { DRESS_FLAG, type Rgba, hexColor } from "../../mesh-sink";
import type { FrontColors } from "./family";
import { type Corner, type Front, shaded } from "./front";

/**
 * What the crowns of the fronts of 2077 are made of (ADR-0143, P3a-2): spikes, discs, tubes and gables over the eave. All
 * of it stands over the roof's edge, against the sky from the street, so its outline tells the families apart from afar.
 */

/** The edge of a roof a crown is built on. */
export interface Edge {
  readonly fr: Front;
  readonly colors: FrontColors;
  /** The wall's own plaster: a gable is the wall gone up. */
  readonly wall: Rgba;
  /** The cornice's top, and the roof's edge (a parapet's top where the wall has one), over the ground floor. */
  readonly foot: number;
  readonly top: number;
}

/** How far in from the wall's face a crown stands (m): on the parapet, before what stands on the roof. */
export const BACK = -0.3;
/** How far out its front goes; its slabs a little more. Less than a balcony, over the cornice that carries it. */
export const FACE = 0.28;

/** How far off what it lies on a lit strip stands (m): past what a depth buffer confuses from across the street. */
export const LIFT = 0.015;
/** The line of light along the top of a crown: its height (m). */
export const LINE = 0.06;
/** And on the crowns the story is told by, to read from fifty metres (`Crown.bold`). */
export const BOLD_LINE = 0.09;
/** The sky's cold light on a block's edge, lit so that it is seen where no lamp of the street reaches. */
export const RIM_LIGHT: Rgba = hexColor("#5a6d99", DRESS_FLAG.lit);

/** A dimmed colour, its flag kept: the glow that dies up a slit. */
export const dim = (c: Rgba, by: number): Rgba => [c[0] * by, c[1] * by, c[2] * by, c[3]];

/** Plaster washed in the light of the neon before it, and lighter for it: a gable's field, a patch on the night sky and no hole. */
export const washed = (wall: Rgba, glow: Rgba): Rgba => {
  const at = (k: 0 | 1 | 2) => Math.min(1.3 * (0.65 * wall[k] + 0.35 * glow[k]), 1);
  return [at(0), at(1), at(2), wall[3]];
};

/** A four-sided spike on a square foot. */
export const spike = (fr: Front, part: string, u: number, half: number, y0: number, y1: number, from: number, to: number, color: Rgba): void => {
  const tip: Corner = [u, y1, (from + to) / 2];
  fr.face([[u - half, y0, to], [u + half, y0, to], tip, tip], [0, 0.3, 1], color);
  fr.face([[u - half, y0, from], [u + half, y0, from], tip, tip], [0, 0.3, -1], color);
  for (const s of [-1, 1]) fr.face([[u + s * half, y0, from], [u + s * half, y0, to], tip, tip], [s, 0.3, 0], color);
  fr.keep(part, u - half, u + half, y0, y1, from, to);
};

/** A flat ring facing the street, `n` sided; a disc where `r0` is 0. */
export const ring = (fr: Front, part: string, u: number, y: number, r0: number, r1: number, out: number, color: Rgba, n = 12): void => {
  const at = (r: number, k: number): Corner => [u + r * Math.cos((2 * Math.PI * k) / n), y + r * Math.sin((2 * Math.PI * k) / n), out];
  for (let k = 0; k < n; k++) fr.face(r0 > 0 ? [at(r0, k), at(r1, k), at(r1, k + 1), at(r0, k + 1)] : [[u, y, out], at(r1, k), at(r1, k + 1), at(r1, k + 1)], [0, 0, 1], color);
  // A ring's bounds would count its hole as lit: the light's share is read off the band's own area.
  const r = r0 > 0 ? Math.sqrt((Math.PI * (r1 * r1 - r0 * r0)) / 4) : r1;
  fr.keep(part, u - r, u + r, y - r, y + r, out - 0.005, out, color[3] === 0);
};

/** A line of light on the front of a slab whose top is at `y` and which stands out to `out`. */
export const edgeLine = (fr: Front, u0: number, u1: number, y: number, out: number, color: Rgba, high: number = LINE): void => fr.box("line", u0, u1, y - high, y, out + LIFT, color, { from: out, faces: "" });

/** An upright tube round (`u`, `out`), its sides alone; `r1` for a cone, `paint` for a colour of its own on each side (vanes), from the one right of the street's middle on. */
export const tube = (fr: Front, part: string, u: number, out: number, r: number, y0: number, y1: number, color: Rgba, n = 6, r1 = r, paint: (side: number) => Rgba = () => color): void => {
  const at = (k: number, y: number, q: number): Corner => [u + q * Math.sin((2 * Math.PI * k) / n), y, out + q * Math.cos((2 * Math.PI * k) / n)];
  for (let k = 0; k < n; k++) {
    const m = (2 * Math.PI * (k + 0.5)) / n;
    const [c, d] = [at(k + 1, y1, r1), at(k, y1, r1)];
    fr.face([at(k, y0, r), at(k + 1, y0, r), c, r1 > 0 ? d : c], [Math.sin(m), (r - r1) / (y1 - y0), Math.cos(m)], paint(k));
  }
  const wide = Math.max(r, r1);
  fr.keep(part, u - wide, u + wide, y0, y1, out - wide, out + wide, color[3] === 0);
};

/** Half of a wavy gable from its foot to its tip: shares of its width off the middle, and of its height. */
const WAVE: readonly (readonly [number, number])[] = [[0.5, 0], [0.5, 0.2], [0.42, 0.23], [0.36, 0.33], [0.335, 0.5], [0.25, 0.56], [0.2, 0.68], [0.16, 0.86], [0.08, 0.97], [0, 1]];
/** The stucco along a gable's edge (m). */
export const RIM = 0.2;

/** The neon tube along a gable's rim, from and to which share of the rim: the gable reads on a black sky by it; twice as wide on a bold one. */
const NEON = { from: 0.35, to: 0.65 } as const;
const BOLD_NEON = { from: 0.2, to: 0.78 } as const;

/** The neon's own light on the plaster beside the tube, inside the rim: how wide (m) and how strong; the bold gable's tube lights more of it. */
const SPILL = { wide: 0.14, by: 0.3 } as const;
const BOLD_SPILL = { wide: 0.2, by: 0.4 } as const;

/** A wavy gable from `u0` to `u1`, `high` over `y`: the wall's plaster set back in a rim of stucco, and a back for the roofs. A `bold` one has a wider tube, and its field and its sides washed in its light. */
export const gable = (e: Edge, u0: number, u1: number, y: number, high: number, bold = false): void => {
  const [neon, spill] = bold ? [BOLD_NEON, BOLD_SPILL] : [NEON, SPILL];
  const wall = bold ? washed(e.wall, e.colors.glow) : e.wall;
  // The sun and the lamps catch a gable's sides and not its face: a bold one's, in stucco, showed past its neon as a pale ragged strip. In the face's own pink, in its shade, the two are one.
  const side = bold ? shaded(wall) : e.colors.stucco;
  const { fr, colors } = e;
  const [mid, wide] = [(u0 + u1) / 2, u1 - u0];
  const pts = [...WAVE.map(([s, h]) => [mid - s * wide, y + h * high] as const), ...WAVE.slice(0, -1).reverse().map(([s, h]) => [mid + s * wide, y + h * high] as const)];
  const field = FACE - 0.1;
  // The edge's own normal at each point, to lay the rim along it.
  const inner = pts.map(([u, v], i) => {
    const [p, q] = [pts[Math.max(i - 1, 0)]!, pts[Math.min(i + 1, pts.length - 1)]!];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [u + ((q[1] - p[1]) / l) * RIM, Math.max(y, v - ((q[0] - p[0]) / l) * RIM)] as const;
  });
  // Its back in a third of the points.
  const behind = pts.filter((_, i) => i === 1 || i === pts.length - 2 || i % 3 === 0).slice(1, -1);
  for (let i = 0; i + 1 < behind.length; i++) {
    const [[a, ya], [b, yb]] = [behind[i]!, behind[i + 1]!];
    fr.face([[a, y, BACK], [b, y, BACK], [b, yb, BACK], [a, ya, BACK]], [0, 0, -1], e.wall);
  }
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[a, ya], [b, yb]] = [pts[i]!, pts[i + 1]!];
    fr.face([[a, ya, BACK], [b, yb, BACK], [b, yb, FACE], [a, ya, FACE]], [ya - yb, b - a, 0], side);
    if (b - a > 1e-6) {
      fr.face([[a, y, field], [b, y, field], [b, yb, field], [a, ya, field]], [0, 0, 1], wall);
      fr.keep("gable", a, b, y, Math.max(ya, yb), BACK, FACE);
    }
    const [[c, yc], [d, yd]] = [inner[i]!, inner[i + 1]!];
    fr.face([[a, ya, FACE], [b, yb, FACE], [d, yd, FACE], [c, yc, FACE]], [0, 0, 1], colors.stucco);
    if (i === 0 || i === pts.length - 2) continue;
    // Straight down from the rim's inner edge: where the wave runs steep it narrows to nothing, as light would past a corner.
    const [ye, yf] = [Math.max(yc - spill.wide, y), Math.max(yd - spill.wide, y)];
    if (d > c + 1e-6) fr.face([[c, ye, field + LIFT], [d, yf, field + LIFT], [d, yd, field + LIFT], [c, yc, field + LIFT]], [0, 0, 1], dim(colors.glow, spill.by));
    const on = ([p, q]: readonly [number, number], [r, t]: readonly [number, number], k: number): Corner => [p + (r - p) * k, q + (t - q) * k, FACE + LIFT];
    fr.face([on(pts[i]!, inner[i]!, neon.from), on(pts[i + 1]!, inner[i + 1]!, neon.from), on(pts[i + 1]!, inner[i + 1]!, neon.to), on(pts[i]!, inner[i]!, neon.to)], [0, 0, 1], colors.glow);
  }
};

/** A round fan in the wall: a dark well, its blades, a ring of light round them and the stucco round that. */
export const fan = (e: Edge, u: number, y: number, r: number): void => {
  const { fr, colors } = e;
  ring(fr, "fan", u, y, 0, r - 0.05, FACE - 0.08, dim(colors.dark, 0.4));
  ring(fr, "fan", u, y, r - 0.08, r, FACE - 0.05, colors.glow);
  ring(fr, "fan", u, y, r, r + 0.14, FACE - 0.02, colors.stucco);
  for (let k = 0; k < 5; k++) {
    const [a, b] = [(2 * Math.PI * k) / 5 + 0.3, (2 * Math.PI * k) / 5 + 1];
    const q = r - 0.12;
    const tip: Corner = [u + q * Math.cos(b), y + q * Math.sin(b), FACE - 0.07];
    fr.face([[u, y, FACE - 0.07], [u + q * Math.cos(a), y + q * Math.sin(a), FACE - 0.07], tip, tip], [0, 0, 1], colors.light);
  }
};
