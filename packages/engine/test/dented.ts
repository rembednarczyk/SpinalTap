import { type AbstractMesh, ShaderStore, Vector3 } from "../src/babylon";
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
  const [from, along] = [new Vector3(a[0], a[1], a[2]), new Vector3(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!)];
  const t = Math.max(0, Math.min(1, Vector3.Dot(p.subtract(from), along) / (along.lengthSquared() || 1)));
  return Vector3.Distance(p, from.addInPlace(along.scaleInPlace(t)));
};

export const pressedIn: Pressed = (mesh, at, room) => {
  const rows = rowsOf(mesh);
  if (!rows) return at;
  const world = mesh.getWorldMatrix();
  const p = Vector3.TransformCoordinates(at, world.clone().invert());
  if (!rows.some((r) => [0, 1].some((k) => offLine(p, r[k]!, r[k + 1]!) < FAR))) return at;
  arms = rows;
  const { value } = (program ??= shader()).call("dentOf", [[p.x, p.y, p.z], room], { vDent: [0, 0] });
  const [x, y, z] = value as [number, number, number];
  return Vector3.TransformCoordinates(p.addInPlaceFromFloats(x, y, z), world);
};

const rowsOf = (mesh: AbstractMesh): Row[][] | null => {
  const found = ["dent-left", "dent-right"].map((name) => mesh.skeleton?.bones.find((b) => b.name === name)?.getLocalMatrix().m);
  return found.every((m) => m) ? found.map((m) => [0, 1, 2, 3].map((k) => Array.from(m!.slice(k * 4, k * 4 + 4)))) : null;
};
