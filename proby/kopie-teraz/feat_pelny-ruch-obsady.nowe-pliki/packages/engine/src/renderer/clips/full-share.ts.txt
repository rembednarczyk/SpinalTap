import type { CharacterRig } from "../character-rig";

/*
 * How much of its clips' bones each figure shows (G-2252): eased by `full-reach.ts` as it comes nearer, read by the poses.
 */

const levels = new WeakMap<CharacterRig, number>();
const others = new WeakSet<CharacterRig>();

/** Those who may show every bone, and how far each does: 1 wholly, 0 not at all, and below while its feet let go of the last of it. */
export const fullLevel = (rig: CharacterRig): number | undefined => levels.get(rig);
export const setFullLevel = (rig: CharacterRig, level: number): void => void levels.set(rig, level);
/** How much of every bone shows (0..1); all of it for one that nothing eases. */
export const fullShare = (rig: CharacterRig): number => Math.max(0, levels.get(rig) ?? 1);

/** Its head and its free arms keep out of the ground and off its thighs in those clips: other bodies than the heroine's, whose were looked over as they are. */
export const fullClears = (rig: CharacterRig): boolean => others.has(rig);
export const keepClear = (rig: CharacterRig): void => void others.add(rig);

export const forgetFull = (rig: CharacterRig): void => {
  levels.delete(rig);
  others.delete(rig);
};
