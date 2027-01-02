import type { Reach, Side } from "../body-lay";
import type { CharacterRig } from "../character-rig";
import { fallingOf, layDeathClip } from "./death-clips";
import type { Fall } from "./death-falls";
import { solesOf } from "../soles";
import { diedDown, layDiedDown, poseKnockdown } from "./knockdown-clips";
import { blankShown, jointsIn, keep, skeletonOf } from "./shown-pose";

/*
 * The room a fall of the death clips takes round the figure (G-1152): how far any of it comes, every
 * way and at three heights, from the clip's own frames on its build. Reckoned once for a clip and a
 * build; `layBody` turns the falling body by it off the walls. One killed while knocked down (G-2194)
 * takes the room of settling onto its back from wherever that had it: reckoned once for each.
 */

/** Ways round the figure, and so the turns tried. */
const WAYS = 24;
const WAY = (2 * Math.PI) / WAYS;
/** Heights the walls are looked for at (m), each for what is under the next line. */
const HEIGHTS = [[0.3, 0.6], [0.9, 1.2], [1.5, Infinity]] as const;
/** The part of the clip looked over: up to it the figure is still on its feet where it stood. */
const FROM = 0.05;
const FRAMES = 11;
/** Hips a body is found and picked up by lie no further from its place (m; ADR-0119 §4). */
const HIPS_WITHIN = 0.6;
/** As thick as the figure is at the joints of `jointsIn` (m): the skull over the head's, the hand past the wrist, the boot past the ankle; the place of the long gun's hold is nothing. */
const THICK = [0, 0.28, 0.14, 0.14, 0.12, 0.12, 0.14, 0.14, 0.1, 0.1, 0.19, 0.19, NaN, 0.22, 0.22] as const;

const reaches = new WeakMap<Fall, Map<string, Reach>>();
const downs = new WeakMap<CharacterRig, Reach>();

/** `lay` poses the figure as it is a share of the way through its fall. */
const reckon = (rig: CharacterRig, lay: (share: number) => void): Reach => {
  const skeleton = skeletonOf([rig.body, rig.head, rig.legL, rig.legR, rig.kneeL, rig.kneeR, rig.armL, rig.armR, rig.elbowL, rig.elbowR, rig.wristL, rig.wristR, rig.gunHold]);
  const [shown, joints] = [blankShown(13), new Float64Array(THICK.length * 3)];
  const need = HEIGHTS.map(() => new Float64Array(WAYS));
  for (let i = 0; i <= FRAMES; i++) {
    lay(FROM + ((1 - FROM) * i) / FRAMES);
    keep(rig, skeleton, shown);
    jointsIn(skeleton, shown, joints);
    THICK.forEach((thick, j) => {
      const [x, y, z] = [joints[j * 3]!, joints[j * 3 + 1]!, joints[j * 3 + 2]!];
      const far = Math.hypot(x, z);
      if (!(thick < far)) return;
      const over = need[HEIGHTS.findIndex(([, under]) => y < under)]!;
      const [way, wide] = [Math.atan2(x, z) / WAY, Math.asin(thick / far) / WAY + 0.5];
      for (let k = Math.ceil(way - wide); k <= way + wide; k++) over[(k + WAYS) % WAYS] = Math.max(over[(k + WAYS) % WAYS]!, far + thick);
    });
  }
  const sides: Side[] = need.flatMap((over, h) => [...over].map((n, k) => ({ way: k * WAY, need: n, high: HEIGHTS[h]![0] }))).filter((s) => s.need > 0);
  const turns = Array.from({ length: WAYS }, (_, k) => (k % 2 ? 1 : -1) * Math.ceil(k / 2) * WAY + 0);
  // The last frame's hips: the legs hang on them.
  const [x, z] = [(joints[6]! + joints[9]!) / 2, (joints[8]! + joints[11]!) / 2];
  // A knockdown carries them further than that already: moved off a wall, no further yet.
  return { sides, turns, hips: { x, z, far: Math.max(HIPS_WITHIN, Math.hypot(x, z)) } };
};

/** The room one killed while down takes; it stays posed as it was. */
const downReach = (rig: CharacterRig): Reach => {
  let reach = downs.get(rig);
  if (reach) return reach;
  downs.set(rig, (reach = reckon(rig, (share) => layDiedDown(rig, share))));
  poseKnockdown(rig);
  return reach;
};

/** The room the fall of a dying figure takes, null for one not dying. Poses one falling with a clip: ask before it is posed for the frame. */
export const deathReach = (rig: CharacterRig): Reach | null => {
  if (diedDown(rig)) return downReach(rig);
  const falling = fallingOf(rig);
  if (!falling) return null;
  const { fall, skip, at } = falling;
  let builds = reaches.get(fall);
  if (!builds) reaches.set(fall, (builds = new Map()));
  // One already low as it died begins its fall further on, from where its hips were.
  const build = [rig.legL.position.y * 1000, solesOf(rig).feet[0].hip.y * 100, skip * 10, (at?.x ?? 0) * 20, (at?.z ?? 0) * 20].map(Math.round).join();
  let reach = builds.get(build);
  if (!reach) builds.set(build, (reach = reckon(rig, (share) => layDeathClip(rig, falling, skip + (fall.clip.cycle - skip) * share))));
  return reach;
};
