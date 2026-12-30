import type { TransformNode } from "../babylon";
import type { CharacterRig } from "./character-rig";

/** The bags hanging from right hands, while they are drawn. Apart from `carried-load.ts`, which poses the arms: a gait only asks whether a hand is taken. */
const bags = new WeakMap<CharacterRig, TransformNode>();
export const hasBag = (rig: CharacterRig): boolean => bags.has(rig);
export const bagOf = (rig: CharacterRig): TransformNode | undefined => bags.get(rig);
export const takeBag = (rig: CharacterRig, node: TransformNode): void => void bags.set(rig, node);
/** Its hand is free again, if it was `node` that hung from it. */
export const leaveBag = (rig: CharacterRig, node: TransformNode): void => {
  if (bags.get(rig) === node) bags.delete(rig);
};
