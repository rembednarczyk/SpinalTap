import type { Transform } from "@seki/core";
import { BODY_CLIPS } from "./body-clips.generated";

/*
 * The cover preview (ADR-0129 stage 1, `?cover=low|high`): nothing in the game puts a figure in cover
 * yet, so the followed figure goes through it on a loop where it stands, as the simulation will move
 * it: in over ENTER, still, along the cover to her left and back, still, out over EXIT, and standing.
 * The root turns as the clips' turns were taken out of them (the way in to her back to the cover).
 */

/** The kind of cover the preview shows. */
export type CoverPreview = "low" | "high";

/** ADR-0129 point 2: the way in and out (s) and the step along the cover (m/s). */
const ENTER = 0.5;
const EXIT = 0.4;
const SNEAK = 1.2;
/** The loop's beats, in seconds from its start: in, along to her left, back, out, the end. */
const IN_AT = 1;
const LEFT_AT = 2.5;
const RIGHT_AT = 4;
const STILL_AT = 5.5;
const OUT_AT = 6.5;
const LOOP = 8.5;

const clamp01 = (k: number): number => Math.min(1, Math.max(0, k));

/** The cover at `time` s into the loop, and how far along the way in (`into`) or out (`outOf`) it is, 0..1. */
const beatAt = (time: number): { readonly amount: number; readonly lateral: number; readonly into: number; readonly outOf: number; readonly along: number } => {
  const t = time % LOOP;
  const into = clamp01((t - IN_AT) / ENTER);
  const outOf = clamp01((t - OUT_AT) / EXIT);
  const lateral = t >= LEFT_AT && t < RIGHT_AT ? SNEAK : t >= RIGHT_AT && t < STILL_AT ? -SNEAK : 0;
  // Metres along to her left: out and back again.
  const along = SNEAK * (Math.min(Math.max(t, LEFT_AT), RIGHT_AT) - LEFT_AT) - SNEAK * (Math.min(Math.max(t, RIGHT_AT), STILL_AT) - RIGHT_AT);
  return { amount: into * (1 - outOf), lateral, into, outOf, along };
};

/**
 * `t` (the figure where the simulation has it, facing away from the cover at the end of the way in)
 * as the preview shows it `time` s into its loop: in cover, turned and moved along it; standing
 * where it is outside it.
 */
export const coverPreviewOf = (t: Transform, time: number, kind: CoverPreview): Transform => {
  const b = beatAt(time);
  // The clips' turn is the heading's, against the yaw: the root turns by minus it over the way.
  const yaw = t.yaw + (BODY_CLIPS.coverEnter.turn ?? 0) * (1 - b.into) - (BODY_CLIPS.coverExit.turn ?? 0) * b.outOf;
  // Her left, facing `yaw` (forward is +z turned by it).
  const position = { x: t.position.x - Math.cos(yaw) * b.along, y: t.position.y, z: t.position.z + Math.sin(yaw) * b.along };
  if (b.amount <= 0) return { ...t, yaw, position };
  return { ...t, yaw, position, speed: Math.abs(b.lateral), cover: { amount: b.amount, lateral: b.lateral, low: kind === "low" } };
};
