import { type LegClip, type LegJoint, type RawClip, legLength } from "./clip-math.ts";

/**
 * The steps of a crouched turn on the spot (ADR-0145 stage 5a) in the engine's terms: how far round
 * each foot has gone, how high it is carried, how much nearer or further, and how its knee swings
 * out for it, so the game can turn a figure by any angle and put each foot down where it stands.
 * The clips turn about the world's origin, where the root is.
 */
export interface FootSteps {
  /** Per frame, how much of the clip's turn the foot has gone round, 0..1; it only grows, and standing it stays. */
  readonly round: readonly number[];
  /** Per frame, how much higher than standing the ankle is (leg lengths), none while it stands. */
  readonly lift: readonly number[];
  /** Per frame, how much further out from the root than standing, a share of that, none while it stands. */
  readonly out: readonly number[];
  /** Per frame, how far the knee swings about the line from the hip to the ankle (radians, a right-handed turn about it in the rig's axes), none while the foot stands. */
  readonly knee: readonly number[];
}
export interface TurnSteps {
  readonly cycle: number;
  readonly frames: number;
  /** Radians the clip turns. */
  readonly turn: number;
  /** Per frame, how much of it the hips have turned, 0..1; it only grows. */
  readonly hips: readonly number[];
  readonly feet: readonly [FootSteps, FootSteps];
}

type V3 = readonly [number, number, number];
const at = (a: readonly number[], f: number): V3 => [a[f * 3]!, a[f * 3 + 1]!, a[f * 3 + 2]!];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const less = (a: V3, along: V3): V3 => {
  const k = dot(a, along) / dot(along, along);
  return [a[0] - along[0] * k, a[1] - along[1] * k, a[2] - along[2] * k];
};
const round3 = (v: number): number => Math.round(v * 1000) / 1000 || 0;
const unwrap = (d: number): number => Math.atan2(Math.sin(d), Math.cos(d));
/** The turned share of a foot under the first of these and over the second is its standing (a boot rolls on its toes by some of it before it lifts). */
const STANDS = [0.17, 0.97] as const;

/** A row with the ends of every stretch `moves` taken off it: none where the foot stands. */
const overEnds = (row: readonly number[], moves: readonly boolean[]): number[] => {
  const out = row.map(() => 0);
  for (let a = 0; a < row.length; a++) {
    if (!moves[a]) continue;
    let b = a;
    while (moves[b + 1]) b++;
    // From the last frame it stood to the first it stands again.
    const [from, to] = [Math.max(0, a - 1), Math.min(row.length - 1, b + 1)];
    for (let f = a; f <= b; f++) out[f] = row[f]! - (row[from]! + ((row[to]! - row[from]!) * (f - from)) / (to - from));
    a = b;
  }
  return out;
};

export const toTurnSteps = (raw: RawClip): TurnSteps => {
  const unit = legLength(raw);
  const frames = Array.from({ length: raw.frames }, (_, f) => f);
  const bearing = (a: readonly number[], f: number, from: readonly number[] | null = null): number => Math.atan2(a[f * 3 + 2]! - (from?.[f * 3 + 2] ?? 0), a[f * 3]! - (from?.[f * 3] ?? 0));
  const gained = (a: readonly number[], from: readonly number[] | null = null): number[] => frames.map((f) => unwrap(bearing(a, f, from) - bearing(a, 0, from)));
  const hips = gained(raw.joints.hipR, raw.joints.hipL);
  const turn = hips[raw.frames - 1]!;
  let most = 0;
  const grown = (v: number): number => (most = Math.max(most, Math.min(1, v)));
  const share = hips.map((v) => grown(v / turn));
  const foot = (side: "L" | "R"): FootSteps => {
    const joint = (j: string): readonly number[] => raw.joints[`${j}${side}` as LegJoint];
    const ankle = joint("ankle");
    most = 0;
    const gone = gained(ankle);
    const turned = gone.map((v) => grown(Math.max(0, (v / turn - STANDS[0]) / (STANDS[1] - STANDS[0]))));
    const moves = frames.map((f) => turned[f]! - (turned[f - 1] ?? 0) > 0.008 || (turned[f + 1] ?? 1) - turned[f]! > 0.008);
    moves[0] = moves[raw.frames - 1] = false;
    const far = frames.map((f) => Math.hypot(at(ankle, f)[0], at(ankle, f)[2]) / Math.hypot(at(ankle, 0)[0], at(ankle, 0)[2]));
    // The knee's side of the line from the hip to the ankle, against where it was before the turn, gone round with the foot.
    const bent = (f: number): V3 => less(sub(at(joint("knee"), f), at(joint("hip"), f)), sub(at(ankle, f), at(joint("hip"), f)));
    const first = bent(0);
    const knee = frames.map((f) => {
      const line = sub(at(ankle, f), at(joint("hip"), f));
      const [c, s] = [Math.cos(gone[f]!), Math.sin(gone[f]!)];
      const was = less([first[0] * c - first[2] * s, first[1], first[0] * s + first[2] * c], line);
      const now = bent(f);
      return Math.atan2(dot(cross(was, now), line) / Math.hypot(...line), dot(was, now));
    });
    return {
      round: turned.map(round3),
      lift: overEnds(frames.map((f) => at(ankle, f)[1] / unit), moves).map((v) => round3(Math.max(0, v))),
      out: overEnds(far, moves).map(round3),
      knee: overEnds(knee, moves).map(round3),
    };
  };
  return { cycle: round3(raw.cycle), frames: raw.frames, turn: round3(Math.abs(turn)), hips: share.map(round3), feet: [foot("L"), foot("R")] };
};

/** The generated module of the engine's crouched legs. */
export const crouchLegsModule = (walks: Readonly<Record<string, LegClip>>, turns: Readonly<Record<string, TurnSteps>>, sources: Readonly<Record<string, string>>): string => {
  const rows = (of: Readonly<Record<string, object>>): string[] => Object.entries(of).map(([k, c]) => `  ${k}: ${JSON.stringify(c)},`);
  return [
    "// Generated by tools/animations (ADR-0145 stage 5a) from Mixamo clips; do not edit by hand.",
    `// Sources: ${Object.entries(sources)
      .map(([k, v]) => `${k} <- ${v}`)
      .join("; ")}.`,
    'import type { LegClip, TurnSteps } from "./leg-clip";',
    "",
    "export const CROUCH_LEGS = {",
    ...rows(walks),
    "} as const satisfies Readonly<Record<string, LegClip>>;",
    "",
    "export const CROUCH_TURNS = {",
    ...rows(turns),
    "} as const satisfies Readonly<Record<string, TurnSteps>>;",
    "",
  ].join("\n");
};
