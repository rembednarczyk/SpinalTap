import type { Vec3 } from "@seki/core";
import { W3_COVER_POINTS } from "./tessen-w3/cover";

/**
 * A cover point (ADR-0089 stage 7a, variant C): where a gunner stands to hide from the player and
 * fire round its cover. Content, not save: a gunner's `tactic.cover` keeps the `id` it holds. The
 * same fields make ADR-0129's `cover` component (`pointId`, the normal from `facing`, `low`).
 */
export interface CoverPoint {
  /** The content's lasting key, saved by the gunner that holds it. */
  readonly id: string;
  /** Its feet, on the floor. */
  readonly at: Vec3;
  /** The yaw of the side it covers from: the gunner looks that way over its cover. */
  readonly facing: number;
  /** A low cover (0.9-1.2 m): crouched behind it, it stands up to fire over it. */
  readonly low: boolean;
}

/** Every cover point of the world, hand-placed (stage 7a: W-3's); stage 7b adds the city's from the prisms. */
export const COVER_POINTS: readonly CoverPoint[] = [...W3_COVER_POINTS];

const byId = new Map(COVER_POINTS.map((p) => [p.id, p]));
/** The point with `id`, or undefined when the content has none (a save from other content). */
export const coverPointOf = (id: string): CoverPoint | undefined => byId.get(id);
