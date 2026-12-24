import { type Rgba, hexColor } from "../../mesh-sink";
import { type FrontColors, STONE, scaled } from "./family";
import { type Front, shaded } from "./front";
import type { UpperGlass } from "./window-grid";

/** What is built round the windows and along the wall of a front of 2077 (ADR-0143, P3a): frames, hoods, sills, pilasters, ribs and conduits. */

/** How far off a pane's edge its frame begins (m): never in its light, and no strip of plaster between. */
export const FRAME_GAP = 0.005;
/** Nothing new stands out more than `low` under `under` over the ground floor, where people walk; over it up to `high` (m). */
export const REACH = { low: 0.12, under: 2.5, high: 0.95 } as const;
/** The lowest a balcony's or a bay's underside hangs (m). */
export const OVERHEAD = 2.9;

export interface FrameSize {
  /** The jambs' width, the head's height, how far they stand out (m). */
  readonly side: number;
  readonly head: number;
  readonly out: number;
  /** The sill reaches past the jambs and out (m); none at 0. */
  readonly sill: number;
}

type Pane = Pick<UpperGlass, "u0" | "u1" | "y0" | "y1">;

/** The bounds of a frame round a pane. */
export const frameBounds = (g: Pane, s: FrameSize) => ({ u0: g.u0 - FRAME_GAP - s.side, u1: g.u1 + FRAME_GAP + s.side, y0: g.y0 - (s.sill > 0 ? 0.1 : 0), y1: g.y1 + FRAME_GAP + s.head });

/** A frame round a pane: two jambs, the head over them, the sill. The jambs' outer sides are left out: from the street they are a pixel wide, and the ink broke on them. */
export const windowFrame = (fr: Front, g: Pane, s: FrameSize, color: Rgba): void => {
  const b = frameBounds(g, s);
  const head = g.y1 + FRAME_GAP;
  fr.box("frame", b.u0, g.u0 - FRAME_GAP, g.y0, head, s.out, color, { faces: "r" });
  fr.box("frame", g.u1 + FRAME_GAP, b.u1, g.y0, head, s.out, color, { faces: "l" });
  fr.box("frame", b.u0, b.u1, head, b.y1, s.out, color, { faces: "b" });
  if (s.sill > 0) fr.box("sill", b.u0 - 0.05, b.u1 + 0.05, g.y0 - 0.1, g.y0 - FRAME_GAP, s.sill, color, { faces: "tb" });
};

/** The hoods over the windows. */
export type Hood = "flat" | "triangle" | "arch";
export const HOOD = { rise: 0.34, slab: 0.09, out: 0.24 } as const;

/** The outline of a hood over `u0..u1` from its slab's top: the points of its upper edge, left to right. */
const crest = (kind: Hood, u0: number, u1: number): readonly (readonly [number, number])[] => {
  if (kind === "triangle") return [[u0, 0], [(u0 + u1) / 2, HOOD.rise], [u1, 0]];
  const n = 5;
  // A segment of a circle, its ends a little up, so its ink reads apart from the slab's.
  return Array.from({ length: n + 1 }, (_, k) => [u0 + ((u1 - u0) * k) / n, 0.06 + (HOOD.rise - 0.1) * Math.sin((Math.PI * k) / n)] as const);
};

/** A hood: a slab, and on it a gable or a segment set back in it. Its foot at `y`. */
export const hood = (fr: Front, kind: Hood, u0: number, u1: number, y: number, color: Rgba): void => {
  fr.box("hood", u0, u1, y, y + HOOD.slab, HOOD.out, color, { faces: "lrtb" });
  if (kind === "flat") return;
  const foot = y + HOOD.slab;
  const pts = crest(kind, u0, u1);
  const back = HOOD.out - 0.1;
  for (let k = 0; k + 1 < pts.length; k++) {
    const [[a, ya], [b, yb]] = [pts[k]!, pts[k + 1]!];
    // The field set back, the moulding along its edge out to the slab's.
    fr.face([[a, foot, back], [b, foot, back], [b, foot + yb, back], [a, foot + ya, back]], [0, 0, 1], scaled(color, STONE));
    fr.face([[a, foot + ya, HOOD.out], [b, foot + yb, HOOD.out], [b, foot + yb + 0.09, HOOD.out], [a, foot + ya + 0.09, HOOD.out]], [0, 0, 1], color);
    fr.face([[a, foot + ya, back], [b, foot + yb, back], [b, foot + yb, HOOD.out], [a, foot + ya, HOOD.out]], [(yb - ya) / (b - a), -1, 0], shaded(color));
    fr.face([[a, foot + ya + 0.09, 0], [b, foot + yb + 0.09, 0], [b, foot + yb + 0.09, HOOD.out], [a, foot + ya + 0.09, HOOD.out]], [-(yb - ya) / (b - a), 1, 0], color);
  }
  fr.keep("hood", u0, u1, foot, foot + HOOD.rise + 0.09, 0, HOOD.out);
};

/** The bounds of a hood over a frame, for the asking. */
export const hoodTop = (kind: Hood): number => HOOD.slab + (kind === "flat" ? 0 : HOOD.rise + 0.09);

/** A pilaster through the storeys: a plinth, the shaft with a sunk field, and a capital of two slabs. */
export const pilaster = (fr: Front, u0: number, u1: number, y0: number, y1: number, color: Rgba): void => {
  const inset = Math.min(0.05, (u1 - u0) * 0.12);
  fr.box("pilaster", u0, u1, y0, y0 + 0.34, 0.2, color, { faces: "lrt" });
  fr.box("pilaster", u0 + inset, u1 - inset, y0 + 0.34, y1 - 0.4, 0.14, color, { faces: "lr" });
  fr.box("pilaster", u0 + inset - 0.02, u1 - inset + 0.02, y1 - 0.4, y1 - 0.2, 0.18, color, { faces: "lrb" });
  fr.box("pilaster", u0 - 0.04, u1 + 0.04, y1 - 0.2, y1, 0.21, color, { faces: "lrb" });
  if (u1 - u0 < 0.36) return;
  // One flute, wide enough to hold still as the view moves: a dark strip a centimetre before the shaft, so they do not fight.
  const mid = (u0 + u1) / 2;
  const dark: Rgba = [color[0] * 0.55, color[1] * 0.55, color[2] * 0.55, color[3]];
  fr.box("flute", mid - 0.045, mid + 0.045, y0 + 0.5, y1 - 0.55, 0.15, dark, { from: 0.14, faces: "" });
};

/** Where a corner pilaster stands beside a drainpipe a quarter of a metre from the wall's end (m). */
const PAST_PIPE = 0.405;

/** The stretch of a pilaster `2 * size` wide at an end of a wall: flush with the corner, or narrower beside the drainpipe that runs down there (`pipes`: metres along the wall). */
export const cornerPilaster = (end: "a" | "b", length: number, size: number, pipes: readonly number[]): readonly [number, number] => {
  const from = (u: number) => (end === "a" ? u : length - u);
  const [near, wide] = pipes.some((u) => from(u) < 1) ? [PAST_PIPE, 0.9 * size] : [0.06, 2 * size];
  return end === "a" ? [near, near + wide] : [length - near - wide, length - near];
};

/** Half a rib's width (m): thinner ones flickered from across the street. */
const RIB = 0.05;

/** Radiator ribs: upright fins every `step`, over `y0..y1`, out to `out`. */
export const ribs = (fr: Front, part: string, u0: number, u1: number, y0: number, y1: number, out: number, step: number, color: Rgba): void => {
  const n = Math.max(1, Math.floor((u1 - u0) / step));
  const first = (u0 + u1 - (n - 1) * step) / 2;
  for (let k = 0; k < n; k++) {
    const u = first + k * step;
    if (fr.taken.free(u - RIB, u + RIB, y0, y1, out)) fr.box(part, u - RIB, u + RIB, y0, y1, out, color, { faces: "lr" });
  }
};

/** What tells a patch from a board: cold metal whatever the building's own, dark rivets at its corners, rust run down from the upper two. */
const PATCH = { steel: hexColor("#6f7f8c"), rust: hexColor("#7a4526"), rivet: 0.05 } as const;

/** A sheet of steel riveted onto the plaster. */
export const patch = (fr: Front, u0: number, u1: number, y0: number, y1: number, colors: FrontColors): void => {
  fr.box("patch", u0, u1, y0, y1, 0.035, PATCH.steel, { faces: "lrtb" });
  const { rivet: r } = PATCH;
  for (const u of [u0 + 0.06, u1 - 0.06 - r]) {
    fr.box("patch", u + 0.01, u + r - 0.01, y1 - 0.45, y1 - 0.06 - r, 0.042, PATCH.rust, { from: 0.035, faces: "" });
    for (const y of [y0 + 0.06, y1 - 0.06 - r]) fr.box("patch", u, u + r, y, y + r, 0.05, colors.dark, { from: 0.035, faces: "" });
  }
};

/** A conduit up the wall with its junction box at the foot: `REACH.low` at most, as people pass it. */
export const conduit = (fr: Front, u: number, y0: number, y1: number, colors: FrontColors): void => {
  fr.box("conduit", u - 0.035, u + 0.035, y0, y1, 0.09, colors.dark, { faces: "lr" });
};
export const junction = (fr: Front, u0: number, u1: number, y0: number, y1: number, colors: FrontColors): void => {
  fr.box("junction", u0, u1, y0, y1, REACH.low, colors.metal, { faces: "lrtb" });
  fr.box("junction", u0 + 0.05, u1 - 0.05, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, REACH.low, colors.dark, { from: REACH.low - 0.01, faces: "" });
};
