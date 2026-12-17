import type { Entity } from "./components";

/*
 * The drop from a ladder (ADR-0127 stage 2): letting go of the rungs (the jump button) higher than
 * `LADDER_DROP_MIN` over the floor below shows Mixamo's “Jumping Down”, its flight down,
 * for `LADDER_OFF_TIME`. Only the picture: the push-off and the fall are the same as below it, and
 * the landing is the usual one (ADR-0021). Not saved, as the way out over the top is not.
 */

/** Letting go higher than this over the floor below (metres), the drop shows. */
export const LADDER_DROP_MIN = 1.5;
/** Seconds the drop shows (the clip's 0.3 s played slower); a landing sooner (under 2.5 m) ends it. */
export const LADDER_OFF_TIME = 0.5;

/** Begins the drop when she lets go `height` metres over the floor below. */
export const dropFromLadder = (e: Entity, height: number): void => {
  if (height > LADDER_DROP_MIN) e.ladderOff = { t: 0 };
};

/** Moves the drop on by a step; it ends after `LADDER_OFF_TIME`, or once she is not in the air. */
export const stepLadderOff = (e: Entity, dt: number): void => {
  if (!e.ladderOff) return;
  e.ladderOff.t += dt;
  if (e.ladderOff.t >= LADDER_OFF_TIME - 1e-9 || e.fall === undefined || e.climb || e.mantle) delete e.ladderOff;
};
