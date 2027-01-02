import { describe, expect, it } from "vitest";
import { GAME_MODEL_FILES, readModelFile } from "./game-models";

/** The whole body with its base layer (ADR-0132 E14a) is the adult heroine's alone, and the game does not draw it yet. */

interface Gltf {
  readonly nodes: { readonly mesh?: number }[];
  readonly meshes: { readonly name: string; readonly primitives: { readonly extras?: { readonly warstwa?: number; readonly strefy?: object } }[] }[];
}

const gltfOf = (file: string): Gltf => {
  const b = readModelFile(file);
  return JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true)))) as Gltf;
};
const layered = ({ meshes }: Gltf): number[] => meshes.flatMap((m, i) => (m.name === "Cialo.baked" || m.primitives.some((q) => q.extras?.warstwa !== undefined) ? [i] : []));

describe("the base layer of the body (ADR-0132 E14a)", () => {
  it("no file but the heroine's has it", () => {
    expect(GAME_MODEL_FILES).toContain("seki.vrm");
    expect(GAME_MODEL_FILES.filter((file) => layered(gltfOf(file)).length > 0)).toEqual(["seki.vrm"]);
  });

  it("no node of her file uses it, so nothing of it is drawn", () => {
    const gltf = gltfOf("seki.vrm");
    const [mesh, ...more] = layered(gltf);
    expect(more).toEqual([]);
    expect(gltf.nodes.filter((n) => n.mesh === mesh)).toEqual([]);
    expect(Object.keys(Object.assign({}, ...gltf.meshes[mesh!]!.primitives.map((q) => q.extras!.strefy)))).toHaveLength(24);
  });
});
