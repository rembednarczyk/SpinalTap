/**
 * A locomotion clip's legs (ADR-0090), as `tools/animations` makes them from Mixamo clips: both
 * legs' joints per frame relative to the hips, in the rig body's frame (+Y up, +Z forward, the
 * character's left at -X) and in leg lengths; the hips' rise and fall; the travel of one loop.
 */
export interface LegClip {
  /** Seconds of one loop. */
  readonly cycle: number;
  readonly frames: number;
  /** Horizontal travel of the hips in one loop, in leg lengths: x to the character's right, z forward. */
  readonly stride: { readonly x: number; readonly z: number };
  /** The hips' height over its mean, per frame, in leg lengths. */
  readonly bob: readonly number[];
  /** Per frame: hipL kneeL ankleL toeL hipR kneeR ankleR toeR, x y z relative to the hips, in leg lengths. */
  readonly legs: readonly number[];
}

/** One foot through a turn on the spot, per frame (`tools/animations/src/turn-math.ts`): nothing but `round` while it stands. */
export interface FootSteps {
  /** How much of the clip's turn it has gone round, 0..1; standing it stays. */
  readonly round: readonly number[];
  /** How much higher the ankle is carried (leg lengths). */
  readonly lift: readonly number[];
  /** How much further out from the root, a share of how far it stands. */
  readonly out: readonly number[];
  /** How far the knee swings about the line from the hip to the ankle (radians). */
  readonly knee: readonly number[];
}
/** The steps of a crouched turn on the spot. */
export interface TurnSteps {
  /** Seconds of it. */
  readonly cycle: number;
  readonly frames: number;
  /** Radians it turns. */
  readonly turn: number;
  /** Per frame, how much of it the hips have turned, 0..1. */
  readonly hips: readonly number[];
  /** The left foot and the right. */
  readonly feet: readonly [FootSteps, FootSteps];
}
