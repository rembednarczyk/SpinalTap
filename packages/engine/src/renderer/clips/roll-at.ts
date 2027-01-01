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
/** Seconds into the roll the figure is in, null outside one. */
export const rollAt = (rig: CharacterRig): number | null => rig.roll ?? landingRollAt(rig);
