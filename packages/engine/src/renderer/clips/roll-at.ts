import type { CharacterRig } from "../character-rig";

/*
 * Where a figure is in a roll, the dodge's (`roll-clips.ts`) or a hard landing's (`air-clips.ts`), for whatever lays a pose
 * around it: taken for steps of a run, a landing's had her pulled down after her feet, head first into the ground (G-2303).
 */

/** Seconds into a hard landing's roll, for those in one. */
const landings = new WeakMap<CharacterRig, number>();

export const setLandingRoll = (rig: CharacterRig, t: number | null): void => void (t === null ? landings.delete(rig) : landings.set(rig, t));
/** Seconds into the landing's roll the figure is in, null outside one. */
export const landingRollAt = (rig: CharacterRig): number | null => landings.get(rig) ?? null;
/** Past the frame it lands in: into that the figure goes over from its fall. */
export const inLandingRoll = (rig: CharacterRig): boolean => (landingRollAt(rig) ?? 0) > 0;
/** Seconds a landing's roll takes to have all of the figure, as the dodge's (`roll-clips.ts`). */
const COMES = 0.12;
/** Into a landing's roll, its clip still coming in: the simulation slows the figure for it a frame or two after the landing's, and nearly upright it goes over into that as from any other run. */
export const landsInRoll = (rig: CharacterRig): boolean => inLandingRoll(rig) && landingRollAt(rig)! < COMES;
/** Seconds into the roll the figure is in, null outside one. */
export const rollAt = (rig: CharacterRig): number | null => rig.roll ?? landingRollAt(rig);

/** Those whose landing's roll lies under a kick's clip, from where that has all of her until the kick is over. */
const covered = new WeakSet<CharacterRig>();
export const coverRoll = (rig: CharacterRig, whole: boolean): void => void (whole && inLandingRoll(rig) ? covered.add(rig) : covered.delete(rig));
/** Kicking in a landing's roll, the hips go after the feet as out of one: the roll's way, with the kick's legs, put them 28 cm down and let them up again in a frame (G-2303). */
export const rollCovered = (rig: CharacterRig): boolean => covered.has(rig) && inLandingRoll(rig) && rig.roll === null;
