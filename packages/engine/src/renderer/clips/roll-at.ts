import type { CharacterRig, Swing } from "../character-rig";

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
/** So long into a roll (s) it has all of the figure, and what is under it does not show. */
const OVER_BY = 0.45;
/** On its way down into a roll: no crouched step is laid then (`crouch-feet.ts`), its boots took the toes up to 5.6 cm into the ground; it comes up out of the roll into one. */
export const goesOver = (rig: CharacterRig): boolean => (rollAt(rig) ?? OVER_BY) < OVER_BY;

/** Kicks and heavy blows that took the place of a landing's roll (`air-clips.ts`). */
export const outOfLanding = new WeakSet<Swing>();
