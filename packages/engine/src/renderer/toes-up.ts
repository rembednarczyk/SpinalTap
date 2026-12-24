import type { CharacterRig } from "./character-rig";

/*
 * How far a dressed model's feet are turned at the ankles off their bind turn on the shins (radians
 * about the shins' x, toes up negative; left, right), set anew each frame: 0 but where the toes would
 * go into the ground (`levelToes`). The rig's own box shoes stay stiff.
 */
const turned = new WeakMap<CharacterRig, [number, number]>();
const STIFF: readonly [number, number] = [0, 0];

export const toesUp = (rig: CharacterRig): readonly [number, number] => turned.get(rig) ?? STIFF;

export const turnToes = (rig: CharacterRig, left: number, right: number): void => {
  const t = turned.get(rig);
  if (t) [t[0], t[1]] = [left, right];
  else if (left !== 0 || right !== 0) turned.set(rig, [left, right]);
};

/** Another pose has the legs after `levelToes`, `w` of the way (a car's seat, a fall, the ragdoll): the feet are stiff in it again. */
export const looseToes = (rig: CharacterRig, w: number): void => {
  const t = turned.get(rig);
  if (t) [t[0], t[1]] = [t[0] * (1 - w), t[1] * (1 - w)];
};
