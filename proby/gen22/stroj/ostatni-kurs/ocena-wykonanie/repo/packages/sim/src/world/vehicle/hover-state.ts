import type { HoverSpec } from "@seki/core";

/** The repulsors' state (ADR-0116 §3): the drive's component of a `CarState` on repulsors (`hover.ts`). */
export interface HoverState {
  /** Each pod's compression (m): the hover less its gap to the ground, null with no ground within reach. */
  repulsors: (number | null)[];
  /** The air brake's deployment: 0 stowed .. 1 out. */
  airBrake: number;
  /** Over open water (the river, a basin): measured once a step. */
  water: boolean;
  /** The fastest approach onto the hard stop this step (m/s), 0 without one: a hit as a car's into a wall. */
  hard: number;
  /**
   * Someone at the stick in its last step: the repulsors hold the hover, else the idle hover. Not saved: a
   * loaded car is the one she drives or one left standing (`restoreCars`).
   */
  manned: boolean;
}

export const newHoverState = (spec: HoverSpec): HoverState => ({ repulsors: spec.repulsors.pods.map(() => null), airBrake: 0, water: false, hard: 0, manned: false });
