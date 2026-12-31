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

/** The straps of a pack hold her shoulders: they go with the chest, whatever the clip has of their own. Carried a hand's breadth ahead, the sleeve went 8 mm into the strap (G-2149). */
const strapped = new WeakSet<CharacterRig>();
export const shouldersHeld = (rig: CharacterRig): boolean => strapped.has(rig);
export const holdShoulders = (rig: CharacterRig, held: boolean): void => void (held ? strapped.add(rig) : strapped.delete(rig));

export const forgetFull = (rig: CharacterRig): void => {
  levels.delete(rig);
  others.delete(rig);
  strapped.delete(rig);
};
