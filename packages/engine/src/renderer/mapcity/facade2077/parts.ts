import type { Rgba } from "../../mesh-sink";
import type { FrontColors } from "./family";
import type { Front } from "./front";
import type { UpperGlass } from "./window-grid";

/** What is built round the windows and along the wall of a front of 2077 (ADR-0143, P3a): frames, hoods, sills, pilasters, waves. */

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

/** A frame round a pane: two jambs, the head over them, the sill. `flat` leaves out the jambs' outer sides, for the floors high up. */
export const windowFrame = (fr: Front, g: Pane, s: FrameSize, color: Rgba, flat = false, metal = false): void => {
  const b = frameBounds(g, s);
  const head = g.y1 + FRAME_GAP;
  fr.box("frame", b.u0, g.u0 - FRAME_GAP, g.y0, head, s.out, color, { faces: flat ? "r" : "lr", metal });
  fr.box("frame", g.u1 + FRAME_GAP, b.u1, g.y0, head, s.out, color, { faces: flat ? "l" : "lr", metal });
  fr.box("frame", b.u0, b.u1, head, b.y1, s.out, color, { faces: flat ? "b" : "lrb", metal });
  if (s.sill > 0) fr.box("sill", b.u0 - 0.05, b.u1 + 0.05, g.y0 - 0.1, g.y0 - FRAME_GAP, s.sill, color, { faces: flat ? "tb" : "lrtb", metal });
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
    fr.face([[a, foot, back], [b, foot, back], [b, foot + yb, back], [a, foot + ya, back]], [0, 0, 1], color);
    fr.face([[a, foot + ya, HOOD.out], [b, foot + yb, HOOD.out], [b, foot + yb + 0.09, HOOD.out], [a, foot + ya + 0.09, HOOD.out]], [0, 0, 1], color);
    fr.face([[a, foot + ya, back], [b, foot + yb, back], [b, foot + yb, HOOD.out], [a, foot + ya, HOOD.out]], [(yb - ya) / (b - a), -1, 0], color);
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
  // Two flutes: dark strips a centimetre before the shaft, so they do not fight with it.
  const third = (u1 - u0 - 2 * inset) / 3;
  const dark: Rgba = [color[0] * 0.55, color[1] * 0.55, color[2] * 0.55, color[3]];
  for (const k of [1, 2]) fr.box("flute", u0 + inset + third * k - 0.025, u0 + inset + third * k + 0.025, y0 + 0.5, y1 - 0.55, 0.15, dark, { from: 0.14, faces: "" });
};

/** Radiator ribs: upright fins every `step`, over `y0..y1`, out to `out`. */
export const ribs = (fr: Front, part: string, u0: number, u1: number, y0: number, y1: number, out: number, step: number, color: Rgba): void => {
  const n = Math.max(1, Math.floor((u1 - u0) / step));
  const first = (u0 + u1 - (n - 1) * step) / 2;
  for (let k = 0; k < n; k++) {
    const u = first + k * step;
    if (fr.taken.free(u - 0.035, u + 0.035, y0, y1, out)) fr.box(part, u - 0.035, u + 0.035, y0, y1, out, color, { faces: "lr", metal: true });
  }
};

/** A wave runs between these heights over its storey's floor, in storeys: over the panes' heads (0.8) where they stand, down between them. */
export const WAVE = { low: 0.62, high: 0.98 } as const;

/** The line of a wave over a row of windows: metres over the ground floor at `u`, highest over each window's middle. */
export const waveAt = (u: number, bay: number, low: number, high: number): number => (low + high) / 2 - ((high - low) / 2) * Math.cos((2 * Math.PI * u) / bay);

/** A stucco roll in waves along the wall, over each window and down between them. */
export const wave = (fr: Front, u0: number, u1: number, bay: number, low: number, high: number, color: Rgba): void => {
  const step = bay / 8;
  const thick = 0.26;
  const out = 0.2;
  const n = Math.max(1, Math.round((u1 - u0) / step));
  for (let k = 0; k < n; k++) {
    const a = u0 + ((u1 - u0) * k) / n;
    const b = u0 + ((u1 - u0) * (k + 1)) / n;
    const [ya, yb] = [waveAt(a, bay, low, high), waveAt(b, bay, low, high)];
    if (!fr.taken.free(a, b, Math.min(ya, yb), Math.max(ya, yb) + thick, out)) continue;
    const s = (yb - ya) / (b - a);
    fr.face([[a, ya, out], [b, yb, out], [b, yb + thick, out], [a, ya + thick, out]], [0, 0, 1], color);
    fr.face([[a, ya + thick, 0], [b, yb + thick, 0], [b, yb + thick, out], [a, ya + thick, out]], [-s, 1, 0], color);
    fr.face([[a, ya, 0], [b, yb, 0], [b, yb, out], [a, ya, out]], [s, -1, 0], color);
    fr.keep("wave", a, b, Math.min(ya, yb), Math.max(ya, yb) + thick, 0, out);
  }
};

/** A sheet of metal patched onto the plaster, with its strip of rivets' shadow at the top. */
export const patch = (fr: Front, u0: number, u1: number, y0: number, y1: number, colors: FrontColors): void => {
  fr.box("patch", u0, u1, y0, y1, 0.035, colors.metal, { faces: "lrtb", metal: true });
  fr.box("patch", u0 + 0.04, u1 - 0.04, y1 - 0.12, y1 - 0.08, 0.045, colors.dark, { from: 0.035, faces: "", metal: true });
};

/** A conduit up the wall with its junction box at the foot: `REACH.low` at most, as people pass it. */
export const conduit = (fr: Front, u: number, y0: number, y1: number, colors: FrontColors): void => {
  fr.box("conduit", u - 0.035, u + 0.035, y0, y1, 0.09, colors.dark, { faces: "lr", metal: true });
};
export const junction = (fr: Front, u0: number, u1: number, y0: number, y1: number, colors: FrontColors): void => {
  fr.box("junction", u0, u1, y0, y1, REACH.low, colors.metal, { faces: "lrtb", metal: true });
  fr.box("junction", u0 + 0.05, u1 - 0.05, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, REACH.low, colors.dark, { from: REACH.low - 0.01, faces: "", metal: true });
};
