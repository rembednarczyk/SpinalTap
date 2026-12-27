import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { ankleOf, footUnder, moveAnkle } from "./ground";
import { solesOf } from "../soles";
import { rotationOf } from "./pose-lay";

/*
 * The steps a figure comes to a stand in (G-2070). The simulation stops it dead from a run, with one foot up behind
 * and the other wherever its stride had it, 60 cm from where it stands. The foot in the air is put down
 * first, the other stays where it is on the ground till then and steps after it: neither slides.
 */

/** How fast a foot goes to where it stands, on average (m/s), and the least it takes (s). */
const STEP_SPEED = 2.6;
const STEP_LEAST = 0.1;
/** The foot in the air is on its way down already: it goes on as fast as it was and is down within some 4 frames, or the figure hung in its stride. */
const LAND_SPEED = 6;
const LAND_LEAST = 0.066;
/** How high a foot is lifted over a step, of its length, and at most (m). */
const LIFT = 0.25;
const LIFT_MOST = 0.08;

/** How much higher the ankle is over the toes of a foot left behind (m): the heel up, the hips need not come down for it. */
const HEEL_UP = 0.1;

/** The share of a leg's length a step leaves it bent by: put down quite straight, its knee went back 17 cm in a frame. */
const SPARE = 0.015;

const smooth = (k: number): number => {
  const t = Math.min(1, Math.max(0, k));
  return t * t * (3 - 2 * t);
};

const landing = (k: number): number => 1 - (1 - Math.min(1, Math.max(0, k))) ** 2;

export interface Steps {
  /** Reads where the feet of the pose laid stand (the figure's own): the steps go there. */
  readonly stand: (rig: CharacterRig) => void;
  /** Where each ankle is `t` seconds on, in the root's frame, no further than `most` from where it was last shown. */
  readonly at: (rig: CharacterRig, t: number, most: number) => readonly [Vector3, Vector3];
  /** Keeps where the ankles are shown this frame. */
  readonly shown: (rig: CharacterRig) => void;
  /** How much of the way there is left, 1..0. */
  readonly left: (t: number) => number;
  /** Both feet stand where the figure's own do. */
  readonly there: (t: number) => boolean;
}

/** The steps from the pose the figure has now. */
export const stepsFrom = (rig: CharacterRig): Steps => {
  const from = [ankleOf(rig, 0), ankleOf(rig, 1)] as const;
  const to = [from[0].clone(), from[1].clone()] as const;
  const last = [from[0].clone(), from[1].clone()] as const;
  const root = rig.root.position.clone();
  // The higher foot is the one in the air.
  const first = from[0].y > from[1].y ? 0 : 1;
  let took: readonly [number, number] | null = null;
  const seconds = (side: 0 | 1, least: number, fast: number): number => Math.max(least, Math.hypot(to[side].x - from[side].x, to[side].z - from[side].z) / fast);
  const times = (): readonly [number, number] => (took ??= [seconds(first, LAND_LEAST, LAND_SPEED), seconds(first === 0 ? 1 : 0, STEP_LEAST, STEP_SPEED)]);
  /** The root goes on a little under a foot that stays: where it was, in the root's frame now. */
  const stays = (r: CharacterRig, side: 0 | 1): Vector3 => {
    const gone = r.root.position.subtract(root);
    gone.y = 0;
    return from[side].subtract(gone.applyRotationQuaternion(Quaternion.Inverse(rotationOf(r.root))).scale(1 / (Math.abs(r.root.scaling.y) || 1)));
  };
  const left = (t: number): number => 1 - smooth(t / (times()[0] + times()[1]));
  return {
    left,
    there: (t) => left(t) <= 0 && Vector3.Distance(last[0], to[0]) + Vector3.Distance(last[1], to[1]) < 1e-3,
    stand: (r) => {
      to[0].copyFrom(ankleOf(r, 0));
      to[1].copyFrom(ankleOf(r, 1));
    },
    at: (r, t, most) => {
      const [one, two] = times();
      return ([0, 1] as const).map((side) => {
        const k = side === first ? landing(t / one) : smooth((t - one) / two);
        const was = stays(r, side);
        const long = Math.hypot(to[side].x - was.x, to[side].z - was.z);
        const p = Vector3.Lerp(was, to[side], k);
        // The foot that stays comes down on its toes meanwhile, if it was off the ground too.
        const waits = side === first ? was.y : was.y + (Math.min(was.y, to[side].y + HEEL_UP) - was.y) * smooth(t / one);
        p.y = waits + (to[side].y - waits) * k + Math.min(LIFT_MOST, LIFT * long) * 4 * k * (1 - k);
        // Where it stands moves too, as the stance comes in over the idle.
        const by = p.subtract(last[side]);
        return last[side].add(by.scale(Math.min(1, most / Math.max(1e-6, by.length()))));
      }) as unknown as readonly [Vector3, Vector3];
    },
    shown: (r) => {
      last[0].copyFrom(ankleOf(r, 0));
      last[1].copyFrom(ankleOf(r, 1));
    },
  };
};

/** How far the hips are too high for the leg, stretched to `long` of its length, to reach `to` (m). */
const tooHigh = (rig: CharacterRig, side: 0 | 1, to: Vector3, long: number): number => {
  const { hip, thigh, shin } = solesOf(rig).feet[side];
  const down = hip.applyRotationQuaternion(rotationOf(rig.body)).addInPlace(rig.body.position).subtractInPlace(to);
  const reach = (thigh + shin.length()) * long;
  return down.y - Math.sqrt(Math.max(0, reach ** 2 - down.x ** 2 - down.z ** 2));
};

/** Puts the ankles where the steps have them at `t`; over a stride too wide for the legs the hips come down. */
export const layStep = (rig: CharacterRig, steps: Steps, t: number, most: number): void => {
  const at = steps.at(rig, t, most);
  const left = steps.left(t);
  const long = 1 - SPARE * left;
  for (let i = 0; i < 3; i++) rig.body.position.y -= Math.max(0, tooHigh(rig, 0, at[0], long), tooHigh(rig, 1, at[1], long));
  for (const side of [0, 1] as const) moveAnkle(rig, side, at[side].subtract(ankleOf(rig, side)), left);
  // Never into the ground.
  rig.body.position.y += Math.max(0, footUnder(rig));
};
