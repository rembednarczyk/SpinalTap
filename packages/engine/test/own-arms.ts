import type { CharacterRig } from "../src/renderer/character-rig";

/**
 * The figure with its arms its own in a walk and a run too, not the gait's clip's (G-2110): as one arm goes beside a
 * drawn pistol, hurt, backwards or with the other hand busy, so both sides are looked at on one figure.
 */
export const ownArms = <T extends { readonly rig: CharacterRig }>(d: T): T => {
  d.rig.upper = undefined;
  return d;
};
