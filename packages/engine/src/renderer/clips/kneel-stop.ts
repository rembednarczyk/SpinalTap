import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { onToes, putOnToes } from "../toes-up";
import { ankleOf, bootLow, moveAnkle, settle } from "./ground";
import { rotationOf } from "./pose-lay";

/*
 * Out of a crouched walk down onto the knee (ADR-0145 stage 5a). Mixed over from one to the other, the legs were
 * nearly straight half way, and standing on them the figure rose 5 to 13 cm and sat down again in a tenth of a second.
 * Here the hips only go down, from where they were to the kneel's; the foot in the air steps to its place first,
 * then the other one, which stays where it is on the ground till then. The one in the air goes on at the speed it has: stopped with the figure, its
 * knee changed its speed by 9 cm a frame.
 */

/** The fastest a foot goes (m/s, 7.5 cm in a sixtieth of a second) and the least a step takes (s). */
const FAST = 4.5;
const LEAST = 0.18;
/** A foot in the air goes on for so long (s) before it is on its way to its place. */
const TURNS_IN = 0.04;
/** Both legs are swung there whole from so long on (s). */
const SWINGS_BY = 0.06;
/** The second foot sets off at this share of the first one's step: that is all but down. */
const OFF_AT = 0.85;
/** How high a foot is carried over its way (m). */
const LIFT = 0.042;
/** A foot this much higher than the other (m) is the one in the air; with both down one this much faster (m/s) is on its way, else the one further from its place goes first. */
const IN_AIR = 0.03;
const ON_ITS_WAY = 0.8;
/** As the second foot sets off both may be this far off the ground (m). */
const LETS = 0.012;
/** What both boots were off the ground by is gone in so long (s). */
const SETTLES_IN = 0.1;
/** The share of its step after which the boot behind comes down onto its toes. */
const TOES_FROM = 0.5;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const smooth = (v: number): number => clamp01(v) ** 2 * (3 - 2 * clamp01(v));
/** How far a foot goes on at the speed it had, a share of what it would in all of its step. */
const goesOn = (v: number): number => clamp01(v) * (1 - clamp01(v)) ** 2;

/** The middle of the hips from the body's origin. */
const hipsOff = (rig: CharacterRig): Vector3 => new Vector3(0, rig.legL.position.y, 0).applyRotationQuaternionInPlace(rotationOf(rig.body));

/** Where the figure stands in the world, kept as it was. */
interface Stand {
  readonly at: Vector3;
  readonly turn: Quaternion;
  readonly scale: number;
}
const standOf = (rig: CharacterRig): Stand => ({ at: rig.root.position.clone(), turn: rotationOf(rig.root).clone(), scale: Math.abs(rig.root.scaling.y) || 1 });
const worldOf = (v: Vector3, { at, turn, scale }: Stand): Vector3 => v.scale(scale).applyRotationQuaternionInPlace(turn).addInPlace(at);
/** A figure that goes about crouched as it was last shown: where it stood, where its feet were and how fast they went (m/s). */
interface Walk {
  readonly stand: Stand;
  readonly at: readonly [Vector3, Vector3];
  readonly by: readonly [Vector3, Vector3];
}
const walks = new WeakMap<CharacterRig, Walk>();
/** Follows the feet of a figure that goes about crouched, every frame; `goes`: it does. */
export const followFeet = (rig: CharacterRig, dt: number, goes: boolean): void => {
  if (!goes) {
    walks.delete(rig);
    return;
  }
  if (dt <= 0) return;
  const was = walks.get(rig)?.at;
  const stand = standOf(rig);
  const at = [worldOf(ankleOf(rig, 0), stand), worldOf(ankleOf(rig, 1), stand)] as const;
  const by = (side: 0 | 1): Vector3 => (was ? at[side].subtract(was[side]).scaleInPlace(1 / dt) : Vector3.Zero());
  walks.set(rig, { stand, at, by: [by(0), by(1)] });
};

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
  const walk = walks.get(rig);
  const stand = walk?.stand ?? standOf(rig);
  const own = (v: Vector3): Vector3 => v.subtract(rig.root.position).applyRotationQuaternionInPlace(Quaternion.Inverse(rotationOf(rig.root))).scaleInPlace(1 / stand.scale);
  const from = [ankleOf(rig, 0), ankleOf(rig, 1)] as const;
  const stood = [worldOf(from[0], stand), worldOf(from[1], stand)] as const;
  const going = walk?.by ?? [Vector3.Zero(), Vector3.Zero()];
  const hips = hipsOff(rig).addInPlace(rig.body.position);
  const to = [from[0], from[1]] as [Vector3, Vector3];
  /** How far off the ground both boots were. */
  const over = Math.max(0, Math.min(bootLow(rig, 0), bootLow(rig, 1)));
  /** How far the foot that stands has come down since: caught on its heel or its toes, its boot comes flat, higher under the same ankle. */
  let sunk = 0;
  /** How far the hips have come down for the foot that stands, beside their way to the kneel: they do not go up again. */
  let dip = 0;
  const [sits, knees] = [hips.clone(), { toes: 0 }];
  /** Which foot goes first, how long each one's step takes and when the second sets off (s), once the kneel is known. */
  let pace: { readonly first: 0 | 1; readonly one: number; readonly off: number; readonly two: number } | null = null;
  const paceOf = (): NonNullable<typeof pace> => {
    if (pace) return pace;
    const far = ([0, 1] as const).map((side) => Math.hypot(to[side].x - from[side].x, to[side].z - from[side].z)) as [number, number];
    const up = from[0].y - from[1].y;
    const faster = going[0].length() - going[1].length();
    const first = (Math.abs(up) > IN_AIR ? up > 0 : Math.abs(faster) > ON_ITS_WAY ? faster > 0 : far[0] > far[1]) ? 0 : 1;
    // `smooth` is half as fast again as its mean at most; a foot that goes another way has to turn round first.
    const way = own(stood[first].add(going[first].scale(TURNS_IN))).subtractInPlace(to[first]);
    const one = Math.max(LEAST, (1.5 * Math.max(far[first], Math.hypot(way.x, way.z))) / FAST);
    return (pace = { first, one, off: OFF_AT * one, two: Math.max(LEAST, (1.5 * far[first === 0 ? 1 : 0]) / FAST) });
  };
  return {
    stand: (r) => {
      [to[0], to[1]] = [ankleOf(r, 0), ankleOf(r, 1)];
      sits.copyFrom(hipsOff(r)).addInPlace(r.body.position);
      knees.toes = onToes(r);
    },
    left: (t) => 1 - smooth(t / (paceOf().off + paceOf().two)),
    lay: (r, t) => {
      const { first, one, off, two } = paceOf();
      const gone = smooth(t / (off + two));
      r.body.position.copyFrom(Vector3.Lerp(hips, sits, gone).subtractInPlace(hipsOff(r)));
      r.body.position.y -= dip * (1 - gone);
      const high = over * (1 - smooth(t / SETTLES_IN));
      for (const side of [0, 1] as const) {
        const share = clamp01(side === first ? t / one : (t - off) / two);
        const k = smooth(share);
        const goes = side === first ? going[side].scale(one * goesOn(share)).addInPlace(stood[side]) : stood[side];
        const at = Vector3.Lerp(own(goes), to[side], k);
        at.y += LIFT * 4 * k * (1 - k) - (side === first ? 0 : sunk * (1 - k));
        if (side === 1) putOnToes(r, knees.toes * smooth((share - TOES_FROM) / (1 - TOES_FROM)));
        // The leg swings there whole, from a little after the start to the very end: taken by its knee's side alone once there, or whole at once, the knee jumped.
        moveAnkle(r, side, at.subtractInPlace(ankleOf(r, side)), Math.max(1e-6, (1 - k) * clamp01(t / SWINGS_BY)));
        // Under a shin that leans the boot goes down by its toes or its edge: the heel comes up for it.
        const under = -bootLow(r, side);
        if (under > 0 && onToes(r) * side < 1e-3) moveAnkle(r, side, new Vector3(0, under, 0));
        else if (side !== first && share <= 0 && -under > high) {
          moveAnkle(r, side, new Vector3(0, under + high, 0));
          sunk -= under + high;
        }
      }
      // Hips too high for the foot that stands, or both off the ground as the walk had them: down for the lower one.
      const hung = r.body.position.y;
      settle(r, Math.max(LETS, high));
      if (gone < 1) dip += (hung - r.body.position.y) / (1 - gone);
    },
  };
};
