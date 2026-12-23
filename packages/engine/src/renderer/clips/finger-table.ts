/**
 * The fingers of the clips (G-2017): how a table row holds them, shared with `tools/animations`,
 * which makes it from the Mixamo files (nothing imported here: the tool runs on plain Node).
 *
 * A finger's value is its bend over a full fist's (`FINGER_BEND`): 0 the bind pose's straight
 * finger, 1 the fist. The thumb has two: its root's (how far it lies across the palm) and its two
 * outer joints'. A row is a run of keys, each its frame and twelve whole percents (the left hand's
 * `BENDS_OF_HAND`, then the right's): as few as follow every frame of the clip within
 * `FINGER_TOLERANCE` degrees (its thumb's root `THUMB_ROOT_TOLERANCE`) with straight lines between, one for a hand that never moves.
 */

export const FINGERS_OF_HAND = ["thumb", "index", "middle", "ring", "little"] as const;
export type Finger = (typeof FINGERS_OF_HAND)[number];
/** What bends on a hand, in the order of its values: the thumb's root apart from its two outer joints, then a finger whole. */
export const BENDS_OF_HAND = ["thumbRoot", ...FINGERS_OF_HAND] as const;
/** Values of both hands: the left's `BENDS_OF_HAND`, then the right's. */
export const BOTH_HANDS = 2 * BENDS_OF_HAND.length;
/** Which of a hand's values bends joint `at` (1 the knuckle .. 3 the last) of finger `f`. */
export const bendOf = (f: Finger, at: number): number => (f === "thumb" && at === 1 ? 0 : 1 + FINGERS_OF_HAND.indexOf(f));

/** Bend of each joint at a full fist (radians), knuckle to tip; the thumb folds over less. */
export const FINGER_BEND: Readonly<Record<Finger, readonly [number, number, number]>> = {
  thumb: [0.55, 0.45, 0.5],
  index: [1.2, 1.45, 0.9],
  middle: [1.3, 1.5, 0.95],
  ring: [1.35, 1.5, 0.95],
  little: [1.4, 1.5, 0.95],
};

/** Degrees each of `BENDS_OF_HAND` turns in all at a full fist. */
export const FIST_DEGREES: readonly number[] = BENDS_OF_HAND.map((_, i) =>
  FINGERS_OF_HAND.reduce((sum, f) => sum + FINGER_BEND[f].reduce((s, bend, j) => s + (bendOf(f, j + 1) === i ? (bend * 180) / Math.PI : 0), 0), 0),
);

/** Most degrees a key's line may miss a frame of the clip by. */
export const FINGER_TOLERANCE = 5;
/** The same for the thumb's root: it carries the whole thumb aside. */
export const THUMB_ROOT_TOLERANCE = 3;

/** Numbers of one key: its frame and both hands' values. */
export const FINGER_KEY = 1 + BOTH_HANDS;

/** The values (0..1) of a row at `x` frames of a clip of `frames` (0 .. `frames`: past the last frame, on to the first, a loop's). */
export const fingersAt = (row: readonly number[], frames: number, x: number): number[] => {
  const n = row.length / FINGER_KEY;
  let at = 0;
  while (at + 1 < n && row[(at + 1) * FINGER_KEY]! <= x) at++;
  const from = at * FINGER_KEY;
  // Past the last key: held to the clip's last frame, then over to the first of the next loop.
  const next = at + 1 < n ? from + FINGER_KEY : 0;
  const last = frames - 1;
  const k = at + 1 < n ? (x - row[from]!) / (row[next]! - row[from]!) : Math.max(0, Math.min(1, x - last));
  const out: number[] = [];
  for (let i = 1; i <= BOTH_HANDS; i++) out.push((row[from + i]! * (1 - k) + row[next + i]! * k) / 100);
  return out;
};
