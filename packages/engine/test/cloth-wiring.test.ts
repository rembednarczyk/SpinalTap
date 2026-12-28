import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterAll, describe, expect, it } from "vitest";
import { Scene, ShaderStore, VertexBuffer } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { buildSkirt } from "../src/renderer/model-accessories";
import { DentRows, clothSkeletons } from "../src/renderer/cloth-room";
import { clothBones, tube } from "./cloth-figure";
import { functionText, glslProgram } from "./glsl-functions";

/* Where the giving clothes (G-2110) are plugged in: nothing here writes the dent into the engine but what the game does. */

const declaration = (): string => ShaderStore.IncludesShadersStore["bonesDeclaration"]!;
const scene = new Scene(new NullEngine());
afterAll(() => scene.getEngine().dispose());

describe("the dent in the engine", () => {
  it("is there from the first toon materials on, in the skinning and in the light on edges", () => {
    // As the engine has it before any (another test's may have been first).
    const parts = ShaderStore.IncludesShadersStore;
    const was = { ...parts };
    Object.assign(parts, { bonesDeclaration: "uniform mat4 mBones[BonesPerMesh];", bonesVertex: "finalWorld=finalWorld*influence;" });
    const materials = new ToonMaterials(scene);
    const now = { ...parts };
    Object.assign(parts, was);
    expect(now["bonesDeclaration"]).toContain("mat4 dentRows(");
    expect(now["bonesVertex"]).toContain("dentOf(");
    const { fragmentSource } = (materials.get("charVertexColor") as unknown as { _shaderPath: { fragmentSource: string } })._shaderPath;
    expect(fragmentSource).toContain("rimStrength * dentEdge()");
  });

  /** The matrices the engine sends for a skeleton, one after another: a row each, told by its first number. */
  it.each([["a uniform", []], ["a texture", ["BONETEXTURE"]]] as const)("reads the arms from the skeleton's last two bones, sent in %s", (_, defines) => {
    const skeleton = clothBones(scene);
    const { bones } = skeleton;
    tube(skeleton, "torso", { from: 0.8, to: 1, radius: 0.1 });
    const rows = new DentRows([skeleton], [0, 0]);
    const arm = (x: number) => ({ points: Float32Array.from([x, 0, 0, 0, 0, 0, 0, 0, 0]), fore: 0.05, hand: 0.04 });
    rows.set([arm(11), arm(22)], 1, 1);
    // One more than it has bones: the engine puts an identity after them (`BonesPerMesh`).
    const sent = [...bones.map((b) => Array.from(b.getLocalMatrix().m)), [1]];
    const program = glslProgram(functionText(declaration(), "mat4 dentRows("), defines, { readMatrixFromRawSampler: (_sampler, i) => sent[i as number]! });
    const first = (i: number): number => (program.call("dentRows", [i], { mBones: sent as unknown as number[], BonesPerMesh: sent.length, boneSampler: 0, boneTextureInfo: [4 * sent.length, 1] }).value as number[])[0]!;
    expect([first(0), first(1)]).toEqual([11, 22]);
    expect(clothSkeletons(scene.meshes)).toContain(skeleton);
  });
});

describe("the long skirt", () => {
  it("has a row of points every 6 cm, or the hand pressed in all of it as one", () => {
    const skirt = buildSkirt(scene, "skirt", 1.6, 1, "#333333");
    const at = skirt.getVerticesData(VertexBuffer.PositionKind)!;
    const rows = [...new Set(Array.from({ length: at.length / 3 }, (_, v) => at[v * 3 + 1]!.toFixed(3)))].map(Number).sort((a, b) => a - b);
    const gaps = rows.slice(1).map((y, i) => y - rows[i]!);
    expect(Math.max(...gaps)).toBeLessThan(0.065);
    expect(Math.min(...gaps)).toBeGreaterThan(0.05);
  });
});
