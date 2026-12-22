import type { Vec3 } from "@seki/core";

/** A pull-up onto a ledge: from where the hands caught it to standing on top, over `duration` seconds. */
export interface Mantle {
  readonly from: Vec3;
  readonly to: Vec3;
  readonly duration: number;
  t: number;
  /** The way out over a ladder's top (ADR-0127): along the clip's hips (`ladderTopAt`), not the ledge's lift then step. */
  readonly ladderTop?: true;
}

/** The drop from a ladder let go of high over the floor (ADR-0127): seconds since. Transient, not saved, as a mantle. */
export interface LadderOff {
  t: number;
}

/** Jump timers of the player (ADR-0021). Saved with her stance (G-883). */
export interface JumpState {
  /** Seconds left in which a jump still counts after leaving the ground without one (coyote time). */
  coyote: number;
  /** Seconds left of a press made too early (in the air), so it fires on landing (jump buffer). */
  buffer: number;
}

/** On a ladder (ADR-0021). Transient; a game saved on a ladder grabs it again on load. */
export interface Climbing {
  readonly ladder: string;
  /** Climbing speed this step, m/s, positive up (for the presentation). */
  speed: number;
  /** Getting onto the rungs, eased from where she stood; the stick waits until it is done. */
  settle?: LadderSettle;
}

/**
 * The way onto a ladder, from where she stood (`from`, facing `fromYaw`) to her hold on the
 * rungs at feet height `y`, over `duration` seconds. `over` swings across the edge first and
 * then down (a grab from the top), else it goes straight.
 */
export interface LadderSettle {
  readonly from: Vec3;
  readonly fromYaw: number;
  readonly y: number;
  readonly over: boolean;
  readonly duration: number;
  t: number;
}

/**
 * The player's dodge roll (ADR-0126): `t` seconds into it (`ROLL_TIME` and over once it is done),
 * along `dir` (unit, the run's way at the start), and `cooldown` seconds until the next one. Saved
 * with her stance (v64); gone once the cooldown is over.
 */
export interface RollState {
  t: number;
  readonly dir: { readonly x: number; readonly z: number };
  cooldown: number;
}
