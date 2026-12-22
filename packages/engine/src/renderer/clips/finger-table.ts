/**
 * The fingers of the clips (G-2017): how a table row holds them, shared with `tools/animations`,
 * which makes it from the Mixamo files (nothing imported here: the tool runs on plain Node).
 *
 * A finger's value is its bend over a full fist's (`FINGER_BEND`): 0 the bind pose's straight
 * finger, 1 the fist. A row is a run of keys, each its frame and ten whole percents (the left
 * hand's `FINGERS_OF_HAND`, then the right's): as few as follow every frame of the clip within
 * `FINGER_TOLERANCE` degrees with straight lines between, one for a hand that never moves.
 */

export const FINGERS_OF_HAND = ["thumb", "index", "middle", "ring", "little"] as const;
export type Finger = (typeof FINGERS_OF_HAND)[number];
/** Values of both hands: the left's thumb to little finger, then the right's. */
export const BOTH_HANDS = 10;

/** Bend of each joint at a full fist (radians), knuckle to tip; the thumb folds over less. */
export const FINGER_BEND: Readonly<Record<Finger, readonly [number, number, number]>> = {
  thumb: [0.55, 0.45, 0.5],
  index: [1.2, 1.45, 0.9],
  middle: [1.3, 1.5, 0.95],
  ring: [1.35, 1.5, 0.95],
  little: [1.4, 1.5, 0.95],
};

const sum = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0);
/**
 * Degrees each finger of a hand bends in all at a full fist. The thumb's are its two outer joints':
 * its root swings across the palm rather than bends, and goes with them.
 */
export const FIST_DEGREES: readonly number[] = FINGERS_OF_HAND.map((f) => (sum(f === "thumb" ? FINGER_BEND[f].slice(1) : FINGER_BEND[f]) * 180) / Math.PI);

/** Most degrees a key's line may miss a frame of the clip by. */
export const FINGER_TOLERANCE = 5;

/** Numbers of one key: its frame and both hands' values. */
export const FINGER_KEY = 1 + BOTH_HANDS;

/** The ten values (0..1) of a row at `x` frames of a clip of `frames` (0 .. `frames`: past the last frame, on to the first, a loop's). */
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
