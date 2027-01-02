import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { solesOf } from "../soles";
import { toesUp, turnToes } from "../toes-up";
import { ankleOf, footUnder, hipsAt, legOver, levelToes, moveAnkle, raiseKnee } from "./ground";
import { smooth } from "./lay-frame";
import { turnTowards } from "./leg-pose";
import { rotationOf } from "./pose-lay";

/*
 * The legs of a figure in a death clip (ADR-0090) against the ground. The clip's own legs are thin
 * lines between joints: laid down with them, the shins and the boots of a dressed body were 3 to 11 cm
 * in the ground, a trouser leg thinned to a point and the boot stood apart from it (G-2155).
 */

/** A trouser leg over the ankle is this thick from the shin (m): so far over the ground the shin lies. */
const CALF = 0.07;
/** The feet are flat to the ground while the hips are over the first share of their standing height, stiff on the shins under the second. */
const FEET = { flat: 0.75, stiff: 0.45 } as const;

const uprightOf = (rig: CharacterRig): number => Math.min(1, Math.max(0, (hipsAt(rig) / rig.legL.position.y - FEET.stiff) / (FEET.flat - FEET.stiff)));

/** How high each boot is at the least (m). */
export type Over = readonly [number, number];
const DOWN: Over = [0, 0];

/** So far the toes of a boot on a shin lying on its front point back (radians): stiff on it, they held the shin up 20 cm at the ankle. */
const POINTS = 0.95;

/** Under the first height of its ankle (m) a shin on its front comes to rest on the ground, over the second it is still in the air. */
const RESTS = [0.2, 0.45] as const;
/** Lays the shin on its front down about its knee until it is on the ground, `w` of the way: a dressed body's knee is thicker than the clip's, and its boot hung in the air. */
const restShin = (rig: CharacterRig, side: 0 | 1, w: number): void => {
  const { knee, ankle, prone } = legOver(rig, side);
  const long = solesOf(rig).feet[side].shin.length();
  const down = Math.max(0, ankle - CALF) * w * smooth(prone) * (1 - smooth((ankle - RESTS[0]) / (RESTS[1] - RESTS[0])));
  if (down < 1e-4) return;
  const lean = (to: number): number => Math.asin(Math.min(1, Math.max(-1, to / long)));
  const shin = side === 0 ? rig.kneeL : rig.kneeR;
  turnTowards(shin, rotationOf(shin).multiply(Quaternion.RotationAxis(Vector3.RightReadOnly, lean(ankle - down - knee) - lean(ankle - knee))), 1);
};

/** Brings each shin and boot up out of the ground, as far as it has to, or as high as `over` has it; `w` of the way from how the poses under the clip had the feet. `points`: one on its front comes down onto it too, its toes back. */
export const legsOnGround = (rig: CharacterRig, w = 1, over = DOWN, points = false): void => {
  const upright = uprightOf(rig);
  const [left, right] = toesUp(rig);
  turnToes(rig, 0, 0);
  levelToes(rig, upright);
  const [l, r] = toesUp(rig);
  if (points) for (const side of [0, 1] as const) restShin(rig, side, w * (1 - upright));
  const back = (side: 0 | 1): number => (points ? POINTS * (1 - upright) * smooth(legOver(rig, side).prone) : 0);
  turnToes(rig, left + (l + back(0) - left) * w, right + (r + back(1) - right) * w);
  for (const side of [0, 1] as const) {
    const { ankle, boot, lies } = legOver(rig, side);
    const under = Math.max(CALF * lies - ankle, over[side] - boot);
    if (under > 0) moveAnkle(rig, side, new Vector3(0, under * w, 0));
  }
};

/** How high over the ground (m) a point of the trunk's middle is, `up` of the way from the feet up as it stands (m). */
const trunkAt = (rig: CharacterRig, up: number): number => rig.body.position.y + new Vector3(0, up, 0).applyRotationQuaternion(rotationOf(rig.body)).y;
/** The shoulders' middle over the ground (m): of a trunk coming down, what comes to it first. */
export const shouldersAt = (rig: CharacterRig): number => trunkAt(rig, rig.reach ? (rig.reach.shoulderL.y + rig.reach.shoulderR.y) / 2 : rig.armL.position.y);

/** How thick a knee and the hips are from their bones, of the thigh's length: a big body is as much thicker. */
const [KNEE, HIPS] = [0.14, 0.33] as const;
/** A boot behind a shin that lies on its front is no bearing, so far over the ground it is taken for (m): it is laid down after the knee (`restShin`), however high the clip has it. */
const TRAILS = 0.3;
/**
 * One going down over its knees is on the ground all the way: on the lower boot, as far as the boots bear it yet (0..1), then on a knee,
 * then on its chest, whose shoulders lie `chest` high (m). The clip's hips come down for its own thighs: a dressed body knelt up to 10 cm
 * over the ground, and raised for its chest to lie on it, flew 16 over it from the knees to there.
 */
export const bearOnGround = (rig: CharacterRig, chest: number, boots: number): void => {
  const { feet } = solesOf(rig);
  const bears = ([0, 1] as const).map((side) => {
    const { knee, boot, prone } = legOver(rig, side);
    return Math.min(knee - KNEE * feet[side].thigh, boot + TRAILS * prone * (1 - boots));
  });
  const trunk = Math.min(shouldersAt(rig) - chest, trunkAt(rig, feet[0].hip.y) - HIPS * feet[0].thigh);
  rig.body.position.y -= Math.max(Math.min(trunk, 0), Math.min(trunk, ...bears));
  for (const side of [0, 1] as const) raiseKnee(rig, side, KNEE * feet[side].thigh);
};
/** How much the boots bear one standing that goes down over its knees: as long as they are flat to the ground. */
export const bootsBear = uprightOf;

/** Getting up or falling, the hands or the back hold the figure while its hips are under the first share of their standing height, and the feet alone over the second. */
const CARRIED = { hands: 0.7, feet: 0.9 } as const;

/** Getting up or knocked off its feet, a clip `w` of the way over the figure: as far as its feet carry it the lower one is down on the ground, and neither is ever in it (G-2211); `down`: as far as that one comes down. */
export const riseOnFeet = (rig: CharacterRig, w: number, down = w): void => {
  const carry = smooth((hipsAt(rig) / rig.legL.position.y - CARRIED.hands) / (CARRIED.feet - CARRIED.hands));
  rig.body.position.y -= Math.max(0, -footUnder(rig)) * carry * down;
  legsOnGround(rig, w);
};

/** A foot takes so long (s) from where it was as its figure died to where the fall has it, the second one begins so much later, and goes so high over the ground and so far out past the other leg (m) on a way of `STRIDE` (m) and more. */
const STEP = { takes: 0.28, after: 0.14, high: 0.08, out: 0.06 } as const;
const STRIDE = 0.25;
/** On a longer way than this (m), from a lunge, a foot takes longer, as fast as on this one. */
const FAR = 0.45;

/** Where the ankles are (the root's frame, m). */
export type Ankles = readonly [Vector3, Vector3];
/** The feet of a figure as it died: where, and which one goes first, the one in the air, or the one with further to go. */
export interface Stood {
  readonly ankles: Ankles;
  readonly boots: readonly [number, number];
  first: 0 | 1 | null;
}
/** A foot in the air as its figure died is this much higher than the other (m). */
const AIR = 0.03;

/**
 * Each foot stands where it was as the figure died until it steps to where the fall has it (`to`, x and z), one after the other,
 * and then stays there as the clip's own does, for a body whose hips and thighs are not quite the clip's: `w` of the way, as far as
 * the feet carry the hips. Returns how high each boot goes.
 */
export const stepFeet = (rig: CharacterRig, stood: Stood, to: Ankles, t: number, w: number): Over => {
  const ways = [0, 1].map((side) => Math.hypot(to[side]!.x - stood.ankles[side]!.x, to[side]!.z - stood.ankles[side]!.z)) as [number, number];
  const [left, right] = stood.boots;
  stood.first ??= Math.abs(left - right) > AIR ? (left > right ? 0 : 1) : ways[0] > ways[1] ? 0 : 1;
  const over: [number, number] = [0, 0];
  if (w <= 0) return over;
  for (const side of [0, 1] as const) {
    const k = Math.min(1, Math.max(0, (t - (side === stood.first ? 0 : STEP.after)) / (STEP.takes * Math.max(1, ways[side] / FAR))));
    const at = Vector3.Lerp(stood.ankles[side], to[side], smooth(k));
    const now = ankleOf(rig, side);
    const goes = Math.sin(Math.PI * k) * Math.min(1, ways[side] / STRIDE);
    at.x += (side === 0 ? -1 : 1) * STEP.out * goes;
    moveAnkle(rig, side, new Vector3((at.x - now.x) * w, 0, (at.z - now.z) * w), 1 - k);
    over[side] = STEP.high * goes * w;
  }
  return over;
};

/**
 * One crouched goes down over the knee behind: that foot stays where it is on its toes until the knee is on the ground, and then goes
 * after it along it; the one ahead goes back under it meanwhile, at once. From when and how long (s) each, and how high the one ahead goes (m).
 */
const LETS = { ahead: [0, 0.36], behind: [0.26, 0.24], high: 0.05 } as const;
/** How much the boots bear one crouched, `t` seconds into its fall: until the knee behind is down. */
export const crouchedBear = (t: number): number => 1 - smooth((t - 0.16) / 0.24);
/** Seconds after the last of it that the feet are the fall's own again. */
const LET_GO = 0.15;
export const letFeet = (rig: CharacterRig, { ankles }: Stood, to: Ankles, t: number): Over => {
  const over: [number, number] = [0, 0];
  const w = 1 - smooth((t - LETS.behind[0] - LETS.behind[1]) / LET_GO);
  if (w <= 0) return over;
  const ahead = ankles[0].z > ankles[1].z ? 0 : 1;
  for (const side of [0, 1] as const) {
    const [from, takes] = side === ahead ? LETS.ahead : LETS.behind;
    const k = smooth((t - from) / takes);
    const now = ankleOf(rig, side);
    const at = Vector3.Lerp(ankles[side], new Vector3(to[side]!.x, now.y, to[side]!.z), k);
    moveAnkle(rig, side, at.subtractInPlace(now).scaleInPlace(w), 1 - k);
    if (side === ahead) over[side] = LETS.high * 4 * k * (1 - k);
  }
  return over;
};
