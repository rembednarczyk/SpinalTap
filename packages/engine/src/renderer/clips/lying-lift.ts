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

/** Killed from the front, from behind and in the head; knocked out onto the chest; killed or knocked out down on its back from a knockdown; killed in the head from behind, from a side and crouched, from the front too (ADR-0145 stage 5b); and on the way up, woken off its chest and after a knockdown (G-2211). */
export const LYING_WAYS = ["front", "back", "head", "prone", "down", "headBack", "side", "crouch", "crouchFront", "woken", "knocked"] as const;
export type LyingWay = (typeof LYING_WAYS)[number];

/**
 * The hips lie under the first share of their standing height, and are over the second as long as the feet carry the figure. One whose
 * head came down over its knees just as the lift went is off the ground by another as it gets up: Seki, high on her wide trousers (ADR-0132 E8s).
 */
const LOW = { lying: 0.25, up: 0.55 } as const;
const RISEN: Readonly<Record<string, number>> = { heroine: 0.36 };
const RISING: readonly LyingWay[] = ["woken", "knocked"];

const worn = new WeakMap<CharacterRig, { readonly lifts: readonly number[]; readonly risen: number }>();
/** The figure of the manifest over the rig; without one, the rig's own shapes lie as the pose has them. */
export const wearLying = (rig: CharacterRig, who: string): void => void worn.set(rig, { lifts: LYING_LIFTS[who] ?? [], risen: RISEN[who] ?? LOW.up });

/** Raises the figure lying `way`, as far as its hips have come down, `w` of the way. */
export const raiseLying = (rig: CharacterRig, way: LyingWay, w = 1): void => {
  const on = worn.get(rig);
  if (!on) return;
  const lift = on.lifts[LYING_WAYS.indexOf(way)] ?? 0;
  const high = hipsAt(rig) / rig.legL.position.y;
  const up = RISING.includes(way) ? on.risen : LOW.up;
  rig.body.position.y += (lift / 1000) * w * smooth((up - high) / (up - LOW.lying));
};

/** How far down on the ground a dying figure is (0..1), and how high the ground is there, for its clothes to lie on it (`spring-bones.ts`); null for one that is not. */
export const laidOf = (rig: CharacterRig): { readonly w: number; readonly ground: number } | null => {
  if (rig.dying === null) return null;
  const w = smooth((LOW.up - hipsAt(rig) / rig.legL.position.y) / (LOW.up - LOW.lying));
  return w > 0 ? { w, ground: rig.root.position.y } : null;
};
