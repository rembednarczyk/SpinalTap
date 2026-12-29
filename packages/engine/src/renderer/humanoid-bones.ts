import { type TransformNode, Vector3 } from "../babylon";
import { HEAD, normaliseBoneName } from "./bone-names";

/* The bones of a humanoid model by their names in the file, for the rig that drives them (`model-rig.ts`). */

/** Humanoid bones driven by the procedural rig. Upper limbs come before their lower limbs. */
export const DRIVEN = ["head", "upperLegL", "lowerLegL", "upperLegR", "lowerLegR", "upperArmL", "lowerArmL", "upperArmR", "lowerArmR"] as const;
export type Driven = (typeof DRIVEN)[number];

/** Normalised bone names of VRoid/VRM, Mixamo and Blender (Rigify-like) exports. */
const ALIASES: Record<Driven, readonly string[]> = {
  head: HEAD,
  upperLegL: ["lupperleg", "leftupleg", "leftupperleg", "thighl", "lthigh", "upperlegl"],
  lowerLegL: ["llowerleg", "leftleg", "leftlowerleg", "shinl", "calfl", "lcalf", "lowerlegl"],
  upperLegR: ["rupperleg", "rightupleg", "rightupperleg", "thighr", "rthigh", "upperlegr"],
  lowerLegR: ["rlowerleg", "rightleg", "rightlowerleg", "shinr", "calfr", "rcalf", "lowerlegr"],
  upperArmL: ["lupperarm", "leftarm", "leftupperarm", "upperarml"],
  lowerArmL: ["llowerarm", "leftforearm", "leftlowerarm", "forearml", "lowerarml"],
  upperArmR: ["rupperarm", "rightarm", "rightupperarm", "upperarmr"],
  lowerArmR: ["rlowerarm", "rightforearm", "rightlowerarm", "forearmr", "lowerarmr"],
};

export const HAND = { L: ["lhand", "lefthand", "handl"], R: ["rhand", "righthand", "handr"] } as const;
export const FOOT = { L: ["lfoot", "leftfoot", "footl"], R: ["rfoot", "rightfoot", "footr"] } as const;
/** The collar bones, the left and the right. */
export const COLLAR = { L: ["lshoulder", "leftshoulder"], R: ["rshoulder", "rightshoulder"] } as const;
/** The right middle finger's knuckle under the hand: where the palm ends. */
export const RIGHT_MIDDLE_KNUCKLE = ["rmiddle1", "righthandmiddle1"];

/** Upper torso bones, best first: garment add-ons on the chest hang from the first one found. */
export const CHEST = ["cupperchest", "upperchest", "spine2", "cchest", "chest", "spine1"];

export const findHumanoidBones = (nodes: readonly TransformNode[], prefix = ""): Partial<Record<Driven, TransformNode>> => {
  const out: Partial<Record<Driven, TransformNode>> = {};
  for (const node of nodes) {
    const n = normaliseBoneName(node.name, prefix);
    for (const key of DRIVEN) if (!out[key] && ALIASES[key].includes(n)) out[key] = node;
  }
  return out;
};

/**
 * Shortest upper arm, forearm to elbow, thigh or neck-to-hip distance of a skeleton the rig can drive, in
 * metres. The shortest in the game's files is over 10 cm; a file of loose parts has every bone at zero.
 */
export const MIN_LIMB = 0.03;

/** What each limb is measured between: its length turns the limb down and solves the hold, so none may be zero. */
const LIMBS: readonly (readonly [Driven, Driven])[] = [
  ["upperLegL", "lowerLegL"],
  ["upperLegR", "lowerLegR"],
  ["upperArmL", "lowerArmL"],
  ["upperArmR", "lowerArmR"],
  ["upperLegL", "head"],
];

const worldPosition = (node: TransformNode): Vector3 => {
  if (node.parent) worldPosition(node.parent as TransformNode);
  node.computeWorldMatrix(true);
  return node.getAbsolutePosition().clone();
};

/**
 * Why the rig cannot drive a model, in words for the log, or null when it can: bones it does not find, or a
 * skeleton whose bones sit in one point (the generator's `parts.glb`, ADR-0132). Such a file used to pass and
 * collapse the character to a knot at the feet.
 */
export const skeletonProblem = (root: TransformNode, prefix = ""): string | null => {
  const found = findHumanoidBones(root.getDescendants(false).filter((n): n is TransformNode => "rotation" in n), prefix);
  const missing = DRIVEN.filter((k) => !found[k]);
  if (missing.length > 0) return `no humanoid bones found (missing: ${missing.join(", ")})`;
  const at = new Map(DRIVEN.map((k) => [k, worldPosition(found[k]!)]));
  const flat = LIMBS.filter(([a, b]) => !(Vector3.Distance(at.get(a)!, at.get(b)!) > MIN_LIMB));
  if (flat.length === 0) return null;
  return `the skeleton's bones sit in one point (${flat.map(([a, b]) => `${a} to ${b}`).join(", ")}: under ${MIN_LIMB * 100} cm); it is a file of parts, not a character`;
};

/** Whether a bone is the left (0) or the right (1) foot, by its name in the file. */
export const isFootBone = (name: string, side: 0 | 1): boolean => (FOOT[side === 0 ? "L" : "R"] as readonly string[]).includes(normaliseBoneName(name));

/** Whether a bone is a collar bone, by its name in the file. */
export const isCollarBone = (name: string): boolean => ([...COLLAR.L, ...COLLAR.R] as readonly string[]).includes(normaliseBoneName(name));

/** Which joint of an arm a bone is, left (0) or right (1), by its name in the file; null for any other. */
export const armBoneOf = (name: string): { readonly side: 0 | 1; readonly joint: "upper" | "lower" | "hand" } | null => {
  const n = normaliseBoneName(name);
  for (const [side, s] of [[0, "L"], [1, "R"]] as const) {
    if (ALIASES[`upperArm${s}`].includes(n)) return { side, joint: "upper" };
    if (ALIASES[`lowerArm${s}`].includes(n)) return { side, joint: "lower" };
    if ((HAND[s] as readonly string[]).includes(n)) return { side, joint: "hand" };
  }
  return null;
};
