import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { onToes, putOnToes } from "../toes-up";
import { ankleOf, bootLow, moveAnkle } from "./ground";
import { rotationOf } from "./pose-lay";

/*
 * Out of a crouched walk down onto the knee (ADR-0145 stage 5a). Mixed over from one to the other, the legs were
 * nearly straight half way, and standing on them the figure rose 5 to 13 cm and sat down again in a tenth of a second.
 * Here the hips only go down, from where they were to the kneel's; the foot in the air steps to its place first,
 * then the other one, which stays where it is on the ground till then.
 */

/** The fastest a foot goes (m/s, 7.5 cm in a sixtieth of a second) and the least a step takes (s). */
const FAST = 4.5;
const LEAST = 0.18;
/** The second foot sets off at this share of the first one's step: that is all but down. */
const OFF_AT = 0.85;
/** How high a foot is carried over its way (m). */
const LIFT = 0.045;
/** A foot this much higher than the other (m) is the one in the air; with both down the one further from its place goes first. */
const IN_AIR = 0.03;
/** The share of its step after which the boot behind comes down onto its toes. */
const TOES_FROM = 0.5;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const smooth = (v: number): number => clamp01(v) ** 2 * (3 - 2 * clamp01(v));
/** The same from a foot under way already: it goes on and only comes to its end softly. */
const landing = (v: number): number => clamp01(v) * (1 + clamp01(v) * (1 - clamp01(v)));

/** The middle of the hips from the body's origin. */
const hipsOff = (rig: CharacterRig): Vector3 => new Vector3(0, rig.legL.position.y, 0).applyRotationQuaternionInPlace(rotationOf(rig.body));

export interface KneelSteps {
  /** Reads the kneel it goes down to, before what is left of the walk is laid over it. */
  readonly stand: (rig: CharacterRig) => void;
  /** How much of the walk's pose there is left `t` seconds on, 1..0. */
  readonly left: (t: number) => number;
  /** Puts the hips and the feet where they are `t` seconds on. */
  readonly lay: (rig: CharacterRig, t: number) => void;
}

/** The way down from the pose the figure has now. */
export const kneelSteps = (rig: CharacterRig): KneelSteps => {
  const scale = Math.abs(rig.root.scaling.y) || 1;
  const world = (v: Vector3): Vector3 => v.scale(scale).applyRotationQuaternionInPlace(rotationOf(rig.root)).addInPlace(rig.root.position);
  const own = (v: Vector3): Vector3 => v.subtract(rig.root.position).applyRotationQuaternionInPlace(Quaternion.Inverse(rotationOf(rig.root))).scaleInPlace(1 / scale);
  const from = [ankleOf(rig, 0), ankleOf(rig, 1)] as const;
  const stood = [world(from[0]), world(from[1])] as const;
  const hips = hipsOff(rig).addInPlace(rig.body.position);
  const to = [from[0], from[1]] as [Vector3, Vector3];
  const [sits, knees] = [hips.clone(), { toes: 0 }];
  /** Which foot goes first, how long each one's step takes and when the second sets off (s), once the kneel is known. */
  let pace: { readonly first: 0 | 1; readonly air: boolean; readonly one: number; readonly off: number; readonly two: number } | null = null;
  const paceOf = (): NonNullable<typeof pace> => {
    if (pace) return pace;
    const far = ([0, 1] as const).map((side) => Math.hypot(to[side].x - from[side].x, to[side].z - from[side].z)) as [number, number];
    const up = from[0].y - from[1].y;
    const air = Math.abs(up) > IN_AIR;
    const first = (air ? up > 0 : far[0] > far[1]) ? 0 : 1;
    // `landing` is a third faster than its mean at most, `smooth` a half.
    const one = Math.max(LEAST, ((air ? 4 / 3 : 1.5) * far[first]) / FAST);
    return (pace = { first, air, one, off: OFF_AT * one, two: Math.max(LEAST, (1.5 * far[first === 0 ? 1 : 0]) / FAST) });
  };
  return {
    stand: (r) => {
      [to[0], to[1]] = [ankleOf(r, 0), ankleOf(r, 1)];
      sits.copyFrom(hipsOff(r)).addInPlace(r.body.position);
      knees.toes = onToes(r);
    },
    left: (t) => 1 - smooth(t / (paceOf().off + paceOf().two)),
    lay: (r, t) => {
      const { first, air, one, off, two } = paceOf();
      const gone = smooth(t / (off + two));
      r.body.position.copyFrom(Vector3.Lerp(hips, sits, gone).subtractInPlace(hipsOff(r)));
      for (const side of [0, 1] as const) {
        const share = clamp01(side === first ? t / one : (t - off) / two);
        const k = (side === first && air ? landing : smooth)(share);
        const at = Vector3.Lerp(own(stood[side]), to[side], k);
        at.y += LIFT * 4 * k * (1 - k);
        if (side === 1) putOnToes(r, knees.toes * smooth((share - TOES_FROM) / (1 - TOES_FROM)));
        // The leg swings there whole to the very end: taken by its knee's side alone once there, the knee jumped.
        moveAnkle(r, side, at.subtractInPlace(ankleOf(r, side)), Math.max(1e-6, 1 - k));
        // Under a shin that leans the boot goes down by its toes or its edge: the heel comes up for it.
        const under = -bootLow(r, side);
        if (under > 0 && onToes(r) * side < 1e-3) moveAnkle(r, side, new Vector3(0, under, 0));
      }
    },
  };
};
