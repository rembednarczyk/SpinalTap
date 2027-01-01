import { type AbstractMesh, type Bone, type Matrix, ShaderStore, type Skeleton, Vector3 } from "../src/babylon";
import { letClothGive } from "../src/npr/cloth-dent";
import type { Pressed } from "./arm-clearance";
import { functionText, glslProgram } from "./glsl-functions";

/* Cloth pressed in by an arm as the engine draws it (G-2110): the shader's own `dentOf` run on the CPU with the arms in the mesh's skeleton. */

type Row = readonly number[];
let arms: readonly (readonly Row[])[] = [];
const shader = () => {
  letClothGive();
  const text = ShaderStore.IncludesShadersStore["bonesDeclaration"]!;
  return glslProgram(["vec2 dentUnder(", "vec3 dentOf("].map((s) => functionText(text, s)).join("\n"), [], { dentRows: (i) => arms[Number(i)] as unknown as number[] });
};
let program: ReturnType<typeof shader> | null = null;

/** An arm further than this from a point does not press it (m): the shader is asked about no others. */
const FAR = 0.2;

const offLine = (p: Vector3, a: Row, b: Row): number => {
  const [x, y, z] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
  const [px, py, pz] = [p.x - a[0]!, p.y - a[1]!, p.z - a[2]!];
  const t = Math.max(0, Math.min(1, (px * x + py * y + pz * z) / (x * x + y * y + z * z || 1)));
  return Math.hypot(px - x * t, py - y * t, pz - z * t);
};

export const pressedIn: Pressed = (mesh, at, room) => {
  const pose = poseOf(mesh);
  if (!pose) return at;
  const p = Vector3.TransformCoordinates(at, pose.into);
  if (!pose.rows.some((r) => [0, 1].some((k) => offLine(p, r[k]!, r[k + 1]!) < FAR))) return at;
  arms = pose.rows;
  const { value } = (program ??= shader()).call("dentOf", [[p.x, p.y, p.z], room], { vDent: [0, 0] });
  const [x, y, z] = value as [number, number, number];
  return Vector3.TransformCoordinates(p.addInPlaceFromFloats(x, y, z), mesh.getWorldMatrix());
};

/** A mesh's dents and the way into it, as read last, and the numbers they were read from: thousands of its points are asked for in one pose. */
interface Pose { readonly from: Float64Array; readonly rows: Row[][]; readonly into: Matrix }
const bones = new WeakMap<Skeleton, readonly Bone[]>();
const poses = new WeakMap<AbstractMesh, Pose>();

const dentsOf = (skeleton: Skeleton): readonly Bone[] => {
  const known = bones.get(skeleton);
  if (known) return known;
  const found = ["dent-left", "dent-right"].flatMap((name) => skeleton.bones.find((b) => b.name === name) ?? []);
  // Not kept until both are there: a dent is hung on a skeleton after it is made.
  if (found.length === 2) bones.set(skeleton, found);
  return found;
};

const poseOf = (mesh: AbstractMesh): Pose | null => {
  const found = mesh.skeleton ? dentsOf(mesh.skeleton) : [];
  if (found.length < 2) return null;
  const all = [mesh.getWorldMatrix(), found[0]!.getLocalMatrix(), found[1]!.getLocalMatrix()].map((m) => m.m);
  const known = poses.get(mesh);
  if (known && all.every((m, i) => { for (let k = 0; k < 16; k++) if (known.from[i * 16 + k] !== m[k]) return false; return true; })) return known;
  const pose: Pose = {
    from: Float64Array.from(all.flatMap((m) => Array.from(m))),
    rows: [all[1]!, all[2]!].map((m) => [0, 1, 2, 3].map((k) => Array.from(m.slice(k * 4, k * 4 + 4)))),
    into: mesh.getWorldMatrix().clone().invert(),
  };
  poses.set(mesh, pose);
  return pose;
};
