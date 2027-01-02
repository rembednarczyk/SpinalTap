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

const tipped = new WeakMap<CharacterRig, number>();
/** How far the boot behind the knee of a kneel stands up on its toes, as straight on its shin as at rest (0..1). */
export const onToes = (rig: CharacterRig): number => tipped.get(rig) ?? 0;
export const putOnToes = (rig: CharacterRig, w: number): void => {
  if (w > 0 || tipped.has(rig)) tipped.set(rig, w);
};
/** Another pose has its leg, `w` of the way. */
export const offToes = (rig: CharacterRig, w: number): void => putOnToes(rig, onToes(rig) * (1 - w));

const lifted = new WeakMap<CharacterRig, number>();
/** How far the boot behind is off the ground in a step round on the knee (0..1): so far it is not brought down onto its toes. */
export const liftedToes = (rig: CharacterRig): number => lifted.get(rig) ?? 0;
export const liftToes = (rig: CharacterRig, w: number): void => {
  if (w > 0 || lifted.has(rig)) lifted.set(rig, w);
};

/** How the boots of a crouched step are tipped off lying flat (radians, toes up; left, right) and how much of it they show (0..1). */
interface Tips {
  tip: readonly [number, number];
  w: number;
}
const tips = new WeakMap<CharacterRig, Tips>();
const FLAT: Readonly<Tips> = { tip: STIFF, w: 0 };
export const tipsOf = (rig: CharacterRig): Readonly<Tips> => tips.get(rig) ?? FLAT;
export const tipToes = (rig: CharacterRig, tip: readonly [number, number], w: number): void => {
  const t = tips.get(rig);
  if (t) [t.tip, t.w] = [tip, w];
  else if (w > 0) tips.set(rig, { tip, w });
};
