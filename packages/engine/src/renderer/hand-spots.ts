import type { ArmSpot } from "./body-room";
import type { CharacterRig } from "./character-rig";
import { fingerTarget } from "./finger-pose";

/*
 * Where the inmost of a hand is, for it to keep out of the clothes (G-2104): measured on the game's files over their
 * walks, runs, stands and talks. Fingers that close come up and in to the thigh by 3 cm, so a loose fist hangs further out than an open hand.
 */

/** How thick the hand is about its spots (m). */
export const HAND_THICK = 0.012;

/** A spot from the wrist: down the hand in its lengths, off its line to the palm's side and ahead to the thumb in metres. */
type Spot = readonly [down: number, palm: number, ahead: number];
/** What a spot goes with, as `finger-table.ts` counts the fingers' bends, and where it is with them at ease, half closed and in a fist. */
interface HandSpot {
  readonly finger: number;
  readonly at: readonly [Spot, Spot, Spot];
}
const [EASE, HALF, FIST] = [0.28, 0.55, 0.8];
const still = (at: Spot): HandSpot => ({ finger: 2, at: [at, at, at] });
const SPOTS: readonly HandSpot[] = [
  // The thumb's root and the thumb.
  still([0.21, 0.018, 0.022]),
  still([0.52, 0.02, 0.038]),
  { finger: 2, at: [[0.94, 0.01, 0.029], [0.72, 0.042, 0.026], [0.56, 0.037, 0.022]] },
  { finger: 5, at: [[0.7, 0.021, -0.027], [0.54, 0.036, -0.028], [0.31, 0.026, -0.025]] },
  { finger: 3, at: [[0.94, 0.026, 0.006], [0.68, 0.048, 0.005], [0.42, 0.044, 0.012]] },
];
export const HAND_SPOTS = SPOTS.length;
const OF_HAND = 6;

/** The spots of one hand of the length `long` as its fingers are now, from the wrist. */
export const handSpots = (rig: CharacterRig, side: 0 | 1, long: number, out: ArmSpot[]): ArmSpot[] => {
  SPOTS.forEach(({ finger, at }, i) => {
    const bend = fingerTarget(rig, side * OF_HAND + finger);
    const [a, b, k] = bend < HALF ? [at[0], at[1], Math.max(0, (bend - EASE) / (HALF - EASE))] : [at[1], at[2], Math.min(1, (bend - HALF) / (FIST - HALF))];
    out[i] = { out: -(a[1] + (b[1] - a[1]) * k), down: (a[0] + (b[0] - a[0]) * k) * long, ahead: a[2] + (b[2] - a[2]) * k };
  });
  return out;
};
