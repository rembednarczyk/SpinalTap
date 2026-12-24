import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Matrix, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildGanger, buildHeroine } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { legLengths } from "../src/renderer/soles";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { figureSeed } from "../src/renderer/clips/pose-lay";
import { toesUp } from "../src/renderer/toes-up";
import { LONG_GUN } from "../src/renderer/weapon-mount";

/* Figures standing as in the game with what they hold, and what the stance tests measure of them. */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
export const DT = 1 / 60;
/** The rig's own shin (`legLengths`). */
const shin = (knee: CharacterRig["kneeL"]): Vector3 => new Vector3(0, (knee.position.y * 0.42) / 0.44, 0);

export type Held = "nothing" | "pistol" | "rifle" | "fists" | "baton";

export const at = (r: CharacterRig, n: CharacterRig["wristR"], along: Vector3 = Vector3.Zero()): Vector3 => {
  r.root.computeWorldMatrix(true);
  return Vector3.TransformCoordinates(along, n.computeWorldMatrix(true));
};
export const ankles = (r: CharacterRig): [Vector3, Vector3] => [at(r, r.kneeL, shin(r.kneeL)), at(r, r.kneeR, shin(r.kneeR))];
/** The points `x` aside of and `z` ahead of the ankles on the shoes' soles, turned at the ankles as the dressed model's feet are (`toes-up.ts`). */
const solesAt = (r: CharacterRig, x: number, z: number): [Vector3, Vector3] => {
  const { shin: low, ankle } = legLengths(r);
  const point = (up: number): Vector3 => Vector3.TransformCoordinates(new Vector3(x, -ankle, z), Matrix.RotationX(up)).add(new Vector3(0, -low, 0));
  return [at(r, r.kneeL, point(toesUp(r)[0])), at(r, r.kneeR, point(toesUp(r)[1]))];
};
/** The shoes' tips: on the ground as the figure is built. */
export const toes = (r: CharacterRig): [Vector3, Vector3] => solesAt(r, 0, 0.2);
/** How far over the ground the lowest corner of each shoe is (m), as wide as the figure stands on it. */
export const shoes = (r: CharacterRig): [number, number] => {
  const corners = [-0.02, 0.02].flatMap((x) => [0.2, -0.07].map((z) => solesAt(r, x, z)));
  return [Math.min(...corners.map((c) => c[0].y)), Math.min(...corners.map((c) => c[1].y))];
};
const lowest = (r: CharacterRig): number => Math.min(...ankles(r).map((a) => a.y));
/** Where a node faces against the figure's front, degrees. */
export const facing = (r: CharacterRig, n: CharacterRig["body"]): number => {
  at(r, n);
  const d = Vector3.TransformNormal(Vector3.Forward(), n.getWorldMatrix());
  return (Math.atan2(d.x, d.z) * 180) / Math.PI;
};
/** How far the chest leans off upright, degrees. */
export const tilt = (r: CharacterRig): number => {
  at(r, r.body);
  return (Math.acos(Math.min(1, Vector3.TransformNormal(Vector3.Up(), r.body.getWorldMatrix()).normalize().y)) * 180) / Math.PI;
};
/** Every joint and both ankles. */
export const joints = (r: CharacterRig): Vector3[] => [r.head, r.legL, r.legR, r.kneeL, r.kneeR, r.armL, r.armR, r.elbowL, r.elbowR, r.wristL, r.wristR].map((n) => at(r, n)).concat(ankles(r));
/** The furthest any joint went between two of `joints`, m. */
export const furthest = (a: readonly Vector3[], b: readonly Vector3[]): number => Math.max(...a.map((p, i) => Vector3.Distance(p, b[i]!)));

/** A name whose figure stands in idle `i` of `of` (`figureSeed`). */
const nameFor = (prefix: string, i: number, of: number): string => {
  for (let k = 0; ; k++) if (Math.floor(figureSeed({ root: { name: `${prefix}${k}` } } as unknown as CharacterRig) * of) === i) return `${prefix}${k}`;
};

export interface Figure {
  readonly rig: CharacterRig;
  /** One frame as the game draws it; an armed NPC in a fight aims all along, one hiding in cover or on its round does not (`aimed` 0). */
  readonly frame: (speed?: number, crouch?: number, motion?: Parameters<typeof animateRig>[5], aimed?: number) => void;
  /** How far over the ground the lower foot is (m, negative under it), against the figure as built. */
  readonly foot: () => number;
}

/** A man in the men's idle `idle`, or Seki in one of hers, standing for `seconds` already. */
export const figure = (who: "man" | "seki", idle: number, held: Held, seconds = 2, crouch = 0): Figure => {
  const man = who === "man";
  const rig = (man ? buildGanger : buildHeroine)(scene, materials, nameFor(`${who}-`, idle, man ? 5 : 2));
  const ground = lowest(rig);
  rig.melee = held === "fists" || held === "baton";
  rig.fists = held === "fists";
  if (held === "rifle") rig.grip = LONG_GUN.rifle!;
  rig.drawTarget = held !== "nothing";
  rig.snapDraw = true;
  const aim = held === "pistol" || held === "rifle" ? 1 : 0;
  const frame: Figure["frame"] = (speed = 0, low = crouch, motion = {}, aimed = aim) => {
    animateRig(rig, speed, DT, low, { aim: aimed }, motion);
    poseLegsFromClips(rig, { x: 0, z: 0 }, speed, DT, low);
    poseBodyFromClips(rig, speed, DT, low);
  };
  for (let t = 0; t < seconds; t += DT) frame();
  return { rig, frame, foot: () => lowest(rig) - ground };
};
