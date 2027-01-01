import type { CharacterRig } from "./character-rig";

/*
 * What the fight clips remember of a figure between its blows, kept apart from the rig: how many
 * blows of the combo it threw as an NPC (ADR-0125 4b2b1), and whether its stagger is new (G-1366).
 */

const thrown = new WeakMap<CharacterRig, number>();

/** The NPC throws a blow: how many it threw before this one (`Swing.nth`). */
export const nextBlow = (rig: CharacterRig): number => {
  const nth = thrown.get(rig) ?? 0;
  thrown.set(rig, nth + 1);
  return nth;
};

const staggered = new WeakSet<CharacterRig>();

/** A stagger begins now. */
export const noteStagger = (rig: CharacterRig): void => void staggered.add(rig);

/** Has a stagger begun since the last pose (then the hit of this frame brought it)? Asked once a frame, it forgets. */
export const takeStagger = (rig: CharacterRig): boolean => staggered.delete(rig);
