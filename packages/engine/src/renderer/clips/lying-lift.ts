import type { CharacterRig } from "../character-rig";
import { hipsAt } from "./ground";
import { smooth } from "./lay-frame";
import { LYING_LIFTS } from "./lying-lift.generated";

/*
 * How far a lying figure is raised (or let down) for its skin to lie on the ground (G-2193). The clips and the poses lay
 * thin lines between joints at one height for everyone; a broad chest, a coat or a pair of heavy boots went 4 to 12 cm into
 * the ground, a slight one hung as high over it. Measured on the skinned models by `lying-skin.test.ts`, for each figure of
 * the manifest and each way it lies; the skirts and the hair, which hang by their own springs, are left out.
 */

/** Killed from the front, from behind and in the head; knocked out onto the chest; down on its back from a knockdown. */
export const LYING_WAYS = ["front", "back", "head", "prone", "down"] as const;
export type LyingWay = (typeof LYING_WAYS)[number];

const worn = new WeakMap<CharacterRig, readonly number[]>();
/** The figure of the manifest over the rig, null for the rig's own shapes: they lie as the pose has them. */
export const wearLying = (rig: CharacterRig, who: string | null): void => {
  const lifts = who === null ? undefined : LYING_LIFTS[who];
  if (lifts) worn.set(rig, lifts);
  else worn.delete(rig);
};

/** The hips lie under the first share of their standing height, and are over the second as long as the feet carry the figure. */
const LOW = { lying: 0.25, up: 0.55 } as const;

/** Raises the figure lying `way`, as far as its hips have come down, `w` of the way. */
export const raiseLying = (rig: CharacterRig, way: LyingWay, w = 1): void => {
  const lift = worn.get(rig)?.[LYING_WAYS.indexOf(way)] ?? 0;
  if (lift === 0) return;
  const high = hipsAt(rig) / rig.legL.position.y;
  rig.body.position.y += (lift / 1000) * w * smooth((LOW.up - high) / (LOW.up - LOW.lying));
};
