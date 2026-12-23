/**
 * The fingers of a Mixamo clip in the engine's terms (G-2017): how far each is bent from the bind
 * pose's straight hand, over a full fist, and as few keys of it as follow the clip (`finger-table.ts`
 * says how a row holds them).
 */
import { BENDS_OF_HAND, BOTH_HANDS, FINGER_BEND, FINGER_TOLERANCE, FIST_DEGREES, THUMB_ROOT_TOLERANCE, fingersAt } from "../../../packages/engine/src/renderer/clips/finger-table.ts";

export type Point = readonly [number, number, number];
/** The wrist and each finger's four joints, knuckle to tip, thumb to little finger. */
export interface HandPoints {
  readonly wrist: Point;
  readonly fingers: readonly (readonly Point[])[];
}

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Point): Point => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const without = (a: Point, axis: Point): Point => {
  const d = dot(a, axis);
  return unit([a[0] - axis[0] * d, a[1] - axis[1] * d, a[2] - axis[2] * d]);
};
const DEG = 180 / Math.PI;

/** The palm's own directions: wrist to the middle knuckle, and across the knuckles towards the thumb. */
const palmOf = ({ wrist, fingers: [, index, middle, , little] }: HandPoints): { along: Point; across: Point } => {
  const along = unit(sub(middle![0]!, wrist));
  return { along, across: without(sub(index![0]!, little![0]!), along) };
};

/**
 * Degrees each finger of a hand is bent, thumb to little finger: towards the palm positive, about
 * the line across the knuckles (so a finger set apart from the next is not bent by it), its joints
 * summed. The thumb's are its two outer joints', which fold about its own axis (its root: `thumbRoot`).
 * `side`: 1 the left hand, -1 the right, whose palm lies the other way round that line.
 */
export const flexion = (hand: HandPoints, side: 1 | -1): number[] => {
  const { along, across } = palmOf(hand);
  return hand.fingers.map((p, i) => {
    const bones = [1, 2, 3].map((j) => unit(sub(p[j]!, p[j - 1]!)));
    if (i === 0) return [1, 2].reduce((s, j) => s + Math.acos(Math.max(-1, Math.min(1, dot(bones[j - 1]!, bones[j]!)))) * DEG, 0);
    const flat = [along, ...bones.map((b) => without(b, across))];
    return [1, 2, 3].reduce((s, j) => s - side * Math.atan2(dot(cross(flat[j - 1]!, flat[j]!), across), dot(flat[j - 1]!, flat[j]!)) * DEG, 0);
  });
};

/** Degrees over the bind pose's, thumb to little finger, as the engine's values: 0 straight (or bent back) .. 1 a fist (or tighter). */
export const amounts = (degrees: readonly number[], bind: readonly number[]): number[] =>
  degrees.map((d, i) => Math.max(0, Math.min(1, (d - bind[i]!) / FIST_DEGREES[i + 1]!)));

/** How far to the side of the hand's middle line the thumb's tip is, over the wrist to the middle knuckle. */
export const thumbAside = (hand: HandPoints): number => {
  const [thumb, , middle] = hand.fingers;
  return dot(sub(thumb![3]!, hand.wrist), palmOf(hand).across) / Math.hypot(...sub(middle![0]!, hand.wrist));
};

/**
 * The thumb of the game's models in the bind pose, root to tip (every VRoid hand has the same bones):
 * along the hand, aside and out of the palm, over the wrist to the middle knuckle. It is longer than
 * a Mixamo hand's and starts nearer the wrist, so the same turn of its root lays it elsewhere.
 */
const GAME_THUMB: readonly Point[] = [[0.036, 0.258, 0.119], [0.545, 0.719, 0.234], [0.879, 0.979, 0.304], [1.112, 1.2, 0.35]];
/** The way the engine folds it (`FingerCurl`): to the middle knuckle, and down into the palm. */
const GAME_FOLD: Point = (([x, y, z]) => [x, y, z + 0.6] as const)(unit(sub([1, 0, 0], GAME_THUMB[0]!)));

const turned = (v: Point, axis: Point, angle: number): Point => {
  const [c, s, d, x] = [Math.cos(angle), Math.sin(angle), dot(v, axis), cross(axis, v)];
  return [0, 1, 2].map((i) => v[i]! * c + x[i]! * s + axis[i]! * d * (1 - c)) as unknown as Point;
};

/** How far aside the tip of the game's thumb is (as `thumbAside`) with its root and its outer joints closed that far. */
export const gameThumbAside = (root: number, outer: number): number => {
  const bones = [1, 2, 3].map((j) => sub(GAME_THUMB[j]!, GAME_THUMB[j - 1]!));
  // From the last joint back: each turns all that follows it.
  const tip = bones.reduceRight<Point>((rest, bone, j) => turned([bone[0] + rest[0], bone[1] + rest[1], bone[2] + rest[2]], unit(cross(unit(bone), GAME_FOLD)), FINGER_BEND.thumb[j]! * (j === 0 ? root : outer)), [0, 0, 0]);
  return GAME_THUMB[0]![1] + tip[1];
};

/**
 * How far the thumb's root is closed: as far as lays the tip of the game's thumb, its outer joints bent
 * by `outer`, as far aside as the clip's is; 0 for one set further out than the bind pose's, 1 for one
 * further across the palm than a fist's.
 */
export const thumbRoot = (aside: number, outer: number): number => {
  let [out, across] = [0, 1];
  for (let i = 0; i < 12; i++) {
    const mid = (out + across) / 2;
    if (gameThumbAside(mid, outer) > aside) out = mid;
    else across = mid;
  }
  return (out + across) / 2;
};

/** A hand's `BENDS_OF_HAND` against the same hand in the bind pose. */
export const bendsOf = (hand: HandPoints, bind: HandPoints, side: 1 | -1): number[] => {
  const fingers = amounts(flexion(hand, side), flexion(bind, side));
  return [thumbRoot(thumbAside(hand), fingers[0]!), ...fingers];
};

const FIST = (i: number): number => FIST_DEGREES[i % BENDS_OF_HAND.length]!;
/** Degrees a key's line may miss a frame by: less for the thumb's root, which carries the whole thumb. */
const TOLERANCE = BENDS_OF_HAND.map((b) => (b === "thumbRoot" ? THUMB_ROOT_TOLERANCE : FINGER_TOLERANCE));
/** Percents a key's values go by where the tolerance allows (fewer different numbers, a smaller file). */
const KEY_STEP = 2;

/** Most degrees a row misses the frames by, each of `BENDS_OF_HAND` on either hand. */
export const rowErrors = (row: readonly number[], frames: readonly (readonly number[])[]): number[] => {
  const most = BENDS_OF_HAND.map(() => 0);
  frames.forEach((frame, f) => fingersAt(row, frames.length, f).forEach((v, i) => (most[i % most.length] = Math.max(most[i % most.length]!, Math.abs(v - frame[i]!) * FIST(i)))));
  return most;
};

/**
 * The whole percents finger `i` may have at frame `to` so that the straight line from `value` at
 * frame `from` passes every frame between within the tolerance: least and most, null when none.
 */
const reachable = (frames: readonly (readonly number[])[], i: number, value: number, from: number, to: number): readonly [number, number] | null => {
  const off = (TOLERANCE[i % TOLERANCE.length]! / FIST(i)) * 100;
  let lo = -Infinity;
  let hi = Infinity;
  for (let f = from + 1; f <= to; f++) {
    const share = (to - from) / (f - from);
    const v = frames[f]![i]! * 100;
    lo = Math.max(lo, value + (v - off - value) * share);
    hi = Math.min(hi, value + (v + off - value) * share);
  }
  const range = [Math.max(0, Math.ceil(lo)), Math.min(100, Math.floor(hi))] as const;
  return range[0] <= range[1] ? range : null;
};

/** The key at frame `to` after `key`, each finger as near its frame as the line to it allows; null when it would pass a frame by too far. */
const keyAfter = (frames: readonly (readonly number[])[], key: readonly number[], to: number): number[] | null => {
  const out = [to];
  for (let i = 0; i < BOTH_HANDS; i++) {
    const range = reachable(frames, i, key[i + 1]!, key[0]!, to);
    if (!range) return null;
    out.push(Math.max(range[0], Math.min(range[1], Math.round((frames[to]![i]! * 100) / KEY_STEP) * KEY_STEP)));
  }
  return out;
};

/**
 * The row of a clip's frames (both hands' `bendsOf`): each key as far from the one before as a straight
 * line between them follows every frame within the tolerance. Null for a file whose fingers never
 * leave the bind pose: it has no fingers' motion, only straight hands.
 */
export const fingerRow = (frames: readonly (readonly number[])[]): number[] | null => {
  if (frames.every((f) => f.every((v, i) => i % BENDS_OF_HAND.length < 2 || v < 0.01))) return null;
  // One key: the middle of what each finger does.
  const mid = frames[0]!.map((_, i) => Math.round(((Math.min(...frames.map((f) => f[i]!)) + Math.max(...frames.map((f) => f[i]!))) / 2) * 100));
  if (rowErrors([0, ...mid], frames).every((e, i) => e <= TOLERANCE[i]!)) return [0, ...mid];
  let key: number[] = [0, ...frames[0]!.map((v) => Math.round(v * 100))];
  const row = [...key];
  while (key[0]! < frames.length - 1) {
    let next = keyAfter(frames, key, key[0]! + 1)!;
    for (let to = next[0]! + 1; to < frames.length; to++) {
      const further = keyAfter(frames, key, to);
      if (!further) break;
      next = further;
    }
    row.push(...next);
    key = next;
  }
  return row;
};

/** The frames of a clip turned left for right and half a loop on (`mirrored` of the legs). */
export const mirroredFingers = (frames: readonly (readonly number[])[]): number[][] => {
  const half = Math.floor(frames.length / 2);
  return frames.map((_, f) => {
    const from = frames[(f + half) % frames.length]!;
    return [...from.slice(BOTH_HANDS / 2), ...from.slice(0, BOTH_HANDS / 2)];
  });
};

/** The rows of the clips by name: the leg clips' and the body clips'. */
export type FingerRows = Record<"legs" | "body", Record<string, readonly number[]>>;

/** The generated module of the engine's fingers. */
export const fingerClipsModule = (rows: FingerRows): string =>
  [
    "// Generated by tools/animations (G-2017) from the Mixamo clips of the leg and body tables; do not edit by hand.",
    "// A row is a run of keys: the frame and twelve percents of a fist, the left hand's thumb root and thumb to little finger, then the right's (`finger-table.ts`).",
    "export const FINGER_CLIPS = {",
    ...(["legs", "body"] as const).flatMap((t) => [`  ${t}: {`, ...Object.entries(rows[t]).map(([k, r]) => `    ${k}: ${JSON.stringify(r)},`), "  },"]),
    "} as const satisfies Readonly<Record<\"legs\" | \"body\", Readonly<Record<string, readonly number[]>>>>;",
    "",
  ].join("\n");

/** The rows a generated module holds (an import of some clips only keeps the rest). */
export const keptFingers = (module: string): FingerRows => {
  const rows: FingerRows = { legs: {}, body: {} };
  let table: keyof FingerRows = "legs";
  for (const line of module.split("\n")) {
    const t = /^ {2}(legs|body): \{$/.exec(line);
    if (t) table = t[1] as keyof FingerRows;
    const r = /^ {4}(\w+): (\[.*\]),$/.exec(line);
    if (r) rows[table][r[1]!] = JSON.parse(r[2]!) as number[];
  }
  return rows;
};
