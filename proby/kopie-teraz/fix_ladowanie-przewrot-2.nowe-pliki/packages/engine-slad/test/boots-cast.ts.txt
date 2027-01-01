import { type AbstractMesh, type Matrix, type Scene, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterModels } from "../src/renderer/character-models";
import { type CharacterRig, animateRig } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { figureSeed } from "../src/renderer/clips/pose-lay";
import { Loadouts } from "../src/renderer/loadout";
import type { CharacterModelManifest, CharacterModelSpec } from "../src/renderer/model-library";
import { ModelLibrary } from "../src/renderer/model-library";
import { LONG_GUN, WeaponMounts } from "../src/renderer/weapon-mount";
import { modelScene, readModelFile, serveModels } from "./game-models";
import { DT, type Held } from "./stance-rig";
import { until } from "./two-hand-cast";
import { weightsOf } from "./weights-of";

/* The game's cast dressed in their models, and where their boots are over the floor, measured on the skinned mesh. */

export const GAME = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
export type Build = (scene: Scene, materials: ToonMaterials, name: string) => CharacterRig;

export interface Dressed {
  readonly rig: CharacterRig;
  /** Poses the figure and its model for a frame, as the game does. */
  readonly frame: (speed?: number, crouch?: number, aim?: number) => void;
  /** Each boot's lowest point over the floor (m), left and right. */
  readonly boots: () => [number, number];
  bone(name: string): TransformNode;
  /** How far the left ankle is over the foot's ball with the boot flat on the ground, as the file has it (degrees). */
  readonly flat: number;
  /** How far each foot is bent at the ankle off the way the file has it on the shin (degrees), left and right. */
  readonly bent: () => [number, number];
}

let stage: { scene: Scene; materials: ToonMaterials; models: CharacterModels } | null = null;
const stageOf = () => {
  serveModels();
  // Files of one worker share this module, and the one before may have closed every scene (`disposeModelScenes`).
  if (stage && !stage.scene.isDisposed) return stage;
  const scene = modelScene();
  const materials = new ToonMaterials(scene);
  const library = new ModelLibrary(scene, materials);
  const loadouts = new Loadouts(scene, materials, new WeaponMounts(library, {}), () => {});
  const models = new CharacterModels({ library, loadouts, addCaster: () => {}, scene, materials });
  models.setManifest(GAME);
  return (stage = { scene, materials, models });
};

/** Directions a boot is stood on: up to 60° ahead or back, 30° aside. */
const DOWN = [-60, -45, -30, -20, -10, -5, 0, 5, 10, 20, 30, 45, 60].flatMap((x) => [-30, -15, 0, 15, 30].map((z) => {
  const [a, b] = [(x * Math.PI) / 180, (z * Math.PI) / 180];
  return new Vector3(Math.sin(b), -Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b));
}));

interface Point { readonly p: Vector3; readonly by: readonly { readonly bone: TransformNode; readonly inv: Matrix; readonly w: number }[]; readonly mesh: AbstractMesh; readonly at: Vector3 }

/** Which vertices those are, by file and side. */
const standOnThem = new Map<string, number[]>();
/** The vertices a boot can stand on: the furthest each way down, of those its foot and toe bones move most. */
const solePoints = (meshes: readonly AbstractMesh[], side: "L" | "R"): Point[] => {
  const all: Point[] = [];
  for (const mesh of meshes) {
    const sk = mesh.skeleton;
    if (!sk || !mesh.isEnabled() || !mesh.getTotalVertices()) continue;
    const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!;
    const ix = mesh.getVerticesData(VertexBuffer.MatricesIndicesKind)!;
    const ws = weightsOf(mesh)!;
    const feet = new Set(sk.bones.flatMap((b, i) => (new RegExp(`J_Bip_${side}_(Foot|ToeBase)`).test(b.name) ? [i] : [])));
    mesh.computeWorldMatrix(true);
    for (const v of new Set(mesh.getIndices()!)) {
      let own = 0;
      for (let k = 0; k < 4; k++) if (feet.has(ix[v * 4 + k]!)) own += ws[v * 4 + k]!;
      if (own < 0.5) continue;
      const by = [0, 1, 2, 3].flatMap((k) => (ws[v * 4 + k]! > 0 ? [{ bone: sk.bones[ix[v * 4 + k]!]!.getTransformNode()!, inv: sk.bones[ix[v * 4 + k]!]!.getAbsoluteInverseBindMatrix(), w: ws[v * 4 + k]! }] : []));
      const p = new Vector3(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!);
      const q: Point = { p, by, mesh, at: Vector3.Zero() };
      q.at.copyFrom(worldAt(q));
      all.push(q);
    }
  }
  // The boots stand in the same way each time a file is put on, but for its size.
  const key = `${meshes.map((m) => m.name.replace(/^[^-]*-?/, "")).join()}/${all.length}/${side}`;
  const known = standOnThem.get(key);
  if (known) return known.map((i) => all[i]!);
  const kept = new Set<Point>();
  for (const d of DOWN) {
    let best: Point | null = null;
    for (const q of all) if (!best || Vector3.Dot(q.at, d) > Vector3.Dot(best.at, d)) best = q;
    if (best) kept.add(best);
  }
  standOnThem.set(key, [...kept].map((q) => all.indexOf(q)));
  return [...kept];
};

/** A vertex in the world, skinned by its bones' nodes as they stand. */
const worldAt = (q: Point): Vector3 => {
  const out = Vector3.Zero();
  for (const { bone, inv, w } of q.by) out.addInPlace(Vector3.TransformCoordinates(Vector3.TransformCoordinates(q.p, inv), bone.getWorldMatrix()).scale(w));
  return out;
};

const fresh = (n: TransformNode): void => {
  if (n.parent) fresh(n.parent as TransformNode);
  n.computeWorldMatrix(true);
};

/** A name whose figure stands in idle `i` of `of`. */
const nameFor = (prefix: string, i: number, of: number): string => {
  for (let k = 0; ; k++) if (Math.floor(figureSeed({ root: { name: `${prefix}${k}` } } as unknown as CharacterRig) * of) === i) return `${prefix}${k}`;
};

let count = 0;
export const dressed = async (spec: CharacterModelSpec, build: Build, idle: number, held: Held): Promise<Dressed> => {
  const { scene, materials, models } = stageOf();
  models.setManifest({ ...GAME, cast: { kaito: spec } });
  const women = /base-female|civilian|mori|seki/.test(spec.url);
  const rig = build(scene, materials, nameFor(`b${count++}-`, idle, women ? 2 : 5));
  models.dress(rig, { fallback: "civilian", cast: "kaito" }, rig.root.name);
  await until(() => models.loadingCount === 0);
  const meshes = models.of(rig)!.model.meshes;
  const nodes = models.of(rig)!.model.root.getDescendants(false) as TransformNode[];
  for (const n of nodes) fresh(n);
  const soles = [solePoints(meshes, "L"), solePoints(meshes, "R")] as const;
  rig.melee = held === "fists" || held === "baton";
  rig.fists = held === "fists";
  if (held === "rifle") rig.grip = LONG_GUN.rifle!;
  rig.drawTarget = held !== "nothing";
  rig.snapDraw = true;
  const bone = (name: string) => nodes.find((x) => x.name.endsWith(`J_Bip_${name}`))!;
  const feet = [["L_Foot", "L_ToeBase"], ["R_Foot", "R_ToeBase"]].map((s) => s.map(bone));
  const arch = feet[0]![0]!.getAbsolutePosition().subtract(feet[0]![1]!.getAbsolutePosition());
  /** The angle between each shin and its foot, degrees. */
  const angles = (): [number, number] => ["L", "R"].map((s) => {
    const [knee, ankle, ball] = ["LowerLeg", "Foot", "ToeBase"].map((b) => {
      fresh(bone(`${s}_${b}`));
      return bone(`${s}_${b}`).getAbsolutePosition().clone();
    }) as [Vector3, Vector3, Vector3];
    return (Math.acos(Vector3.Dot(ankle.subtract(knee).normalize(), ball.subtract(ankle).normalize())) * 180) / Math.PI;
  }) as [number, number];
  const own = angles();
  return {
    rig,
    bone,
    bent: () => angles().map((a, i) => Math.abs(a - own[i]!)) as [number, number],
    flat: (Math.atan2(arch.y, Math.hypot(arch.x, arch.z)) * 180) / Math.PI,
    frame: (speed = 0, crouch = 0, aim = 0) => {
      animateRig(rig, speed, DT, crouch, { aim }, {});
      poseLegsFromClips(rig, rig.root.position, speed, DT, crouch);
      poseBodyFromClips(rig, speed, DT, crouch);
      models.of(rig)!.retarget.update(0);
    },
    boots: () => {
      for (const s of feet) for (const n of s) fresh(n);
      return soles.map((s) => Math.min(...s.map((q) => worldAt(q).y))) as [number, number];
    },
  };
};
