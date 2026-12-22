import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it, vi } from "vitest";
import { FreeCamera, type Mesh, MeshBuilder, Scene, type ShaderMaterial, type SubMesh, Texture, Vector3 } from "../src/babylon";
import { LineArt } from "../src/npr/line-art";
import { ToonMaterials, type ImportedMaterialOptions } from "../src/npr/toon-material";
import { ShadowMaps } from "../src/npr/shadow-maps";
import { SHADOW_DEPTH_FRAGMENT } from "../src/npr/shadow-depth-shader";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { geometryBufferPass, outlinePass } from "../src/renderer/pass-warmup";
import { GAME_MODEL_FILES, readModelFile } from "./game-models";

/**
 * A cut-out texel (glTF MASK) of a character is a hole in every pass (G-493): the toon pass painted
 * it magenta (the whites of Seki's eyes, Kaito's belt) and black (the cut parts of a one-piece dress).
 */

/** The fragment source with its `#if` branches taken for `defines`, as the compiler sees it. */
const compiled = (defines: readonly string[], source = TOON_FRAGMENT): string => {
  const on = new Set(defines);
  const holds = (cond: string): boolean => cond.split("&&").every((c) => c.split("||").some((d) => on.has(/defined\((\w+)\)/.exec(d)![1]!)));
  const stack: boolean[] = [];
  return source.split("\n")
    .filter((line) => {
      const l = line.trim();
      if (l.startsWith("#ifdef ")) stack.push(on.has(l.slice(7).trim()));
      else if (l.startsWith("#ifndef ")) stack.push(!on.has(l.slice(8).trim()));
      else if (l.startsWith("#if ")) stack.push(holds(l));
      else if (l === "#else") stack.push(!stack.pop()!);
      else if (l === "#endif") stack.pop();
      else return stack.every(Boolean) && !l.startsWith("//");
      return false;
    })
    .join("\n");
};

const stage = () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const camera = new FreeCamera("eye", new Vector3(0, 0, -5), scene);
  const texture = new Texture(null, scene);
  const mesh = (options: ImportedMaterialOptions): Mesh => {
    const m = MeshBuilder.CreateBox("figure", { size: 1 }, scene);
    m.material = new ToonMaterials(scene).forImported("#ffffff", texture, "importedCharacter", options);
    m.renderOutline = true;
    return m;
  };
  // The null engine has no multiple targets, so the geometry buffer is built on one plain target.
  Object.assign(engine.getCaps(), { drawBuffersExtension: true, maxDrawBuffers: 4 });
  Object.assign(engine, {
    createMultipleRenderTarget: (size: number) => {
      const target = engine.createRenderTargetTexture(size, {});
      target.setTextures([0, 1, 2, 3].map(() => target.texture!));
      return target;
    },
    bindAttachments: () => undefined,
    buildTextureLayout: () => [],
    restoreSingleAttachment: () => undefined,
  });
  return { scene, texture, mesh, gbuffer: new LineArt(scene, camera).geometryBuffer };
};

describe("cut-out texels of the characters (G-493)", () => {
  it.each([["plain", []], ["tinted", ["TINT"]]] as const)("leaves the hole out of the toon pass before it takes any colour: %s", (_, extra) => {
    const source = compiled(["TEXTURE", "UV1", "ALPHATEST", ...extra]);
    const after = source.slice(source.indexOf("texture2D(baseSampler, vUV)")).split("\n").slice(1);
    const hole = /^if \(texel\.a < ([\d.]+)\) discard;$/.exec(after[0]!.trim());
    expect(hole, after[0]).not.toBeNull();
    // Both sides of the edge: a texel just under the files' 0.5 is a hole, one at it is painted.
    const cut = Number(hole![1]);
    expect(0.499 < cut).toBe(true);
    expect(0.5 < cut).toBe(false);
    expect(source).not.toContain("vec3(1.0, 0.0, 1.0)");
    // The shadow's holes have the same edge.
    expect(compiled(["ALPHATEST"], SHADOW_DEPTH_FRAGMENT)).toContain(`if (texture2D(baseSampler, vUV).a < ${hole![1]}) discard;`);
    expect(compiled([], SHADOW_DEPTH_FRAGMENT)).not.toContain("discard");
  });

  it("cuts nothing where the file does not ask for it", () => {
    expect(compiled(["TEXTURE", "UV1"])).not.toContain("texel.a <");
    expect(compiled(["TEXTURE", "UV1", "ALPHABLEND"])).not.toContain("texel.a <");
  });

  it("matches the edge every cut-out material of the game's character files names", () => {
    let cut = 0;
    for (const file of GAME_MODEL_FILES) {
      const b = readModelFile(file);
      const length = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true);
      const gltf = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + length))) as { materials: { name: string; alphaMode?: string; alphaCutoff?: number }[] };
      for (const m of gltf.materials.filter((x) => x.alphaMode === "MASK")) {
        cut++;
        expect(m.alphaCutoff ?? 0.5, `${file} ${m.name}`).toBe(0.5);
      }
    }
    expect(cut).toBeGreaterThan(40);
  });

  it("cuts the ink hull and the line art's depth and normals by the same texture, and only of cut-out materials", async () => {
    const { scene, texture, mesh, gbuffer } = stage();
    // Its shaders come in a chunk of their own.
    await vi.waitFor(() => expect((gbuffer as unknown as { _shadersLoaded: boolean })._shadersLoaded).toBe(true));
    const passes = [geometryBufferPass(scene, gbuffer), outlinePass(scene)];
    const definesOf = (sub: SubMesh): string[] => {
      const seen: string[] = [];
      const engine = scene.getEngine();
      const create = vi.spyOn(engine, "createEffect");
      for (const p of passes) p.ready(sub, false);
      for (const [name, options] of create.mock.calls) seen.push(`${String(name)}\n${(options as { defines: string }).defines}`);
      create.mockRestore();
      return seen;
    };
    for (const options of [{ alphaTest: true }, { alphaTest: true, tint: true }]) {
      const m = mesh(options);
      expect(m.material!.getAlphaTestTexture()).toBe(texture);
      const defines = definesOf(m.subMeshes[0]!);
      expect(defines.map((d) => d.split("\n")[0])).toEqual(["geometry", "outline"]);
      for (const d of defines) expect(d).toContain("#define ALPHATEST");
    }
    const whole = mesh({});
    expect(whole.material!.getAlphaTestTexture()).toBeNull();
    for (const d of definesOf(whole.subMeshes[0]!)) expect(d).not.toContain("ALPHATEST");
    // A thin layer stays blended (blush, lashes), never cut.
    const layer = mesh({ alphaTest: true, alphaBlend: true });
    expect(layer.material!.needAlphaTestingForMesh(layer)).toBe(false);
  });

  it("keeps the depth of cut-out meshes in the line art's buffer, so no hidden seam is inked through the cloth over it", () => {
    const { scene, mesh, gbuffer } = stage();
    const drawn: string[] = [];
    vi.spyOn(gbuffer, "isReady").mockImplementation((sub) => {
      drawn.push(`${sub.getMesh().name}: ${scene.getEngine().getDepthWrite() ? "depth" : "no depth"}`);
      return false;
    });
    mesh({}).name = "eye";
    mesh({ alphaTest: true }).name = "iris";
    const target = gbuffer.getGBuffer();
    target.renderList = scene.meshes;
    for (let frame = 0; frame < 2; frame++) target.render();
    expect(drawn).toEqual(["eye: depth", "iris: depth", "eye: depth", "iris: depth"]);
  });

  it("lets the moon through the holes: a cut-out caster's depth is tested by the texture it wears now", () => {
    const { scene, texture, mesh } = stage();
    const maps = new ShadowMaps(scene, 16, scene.activeCamera!);
    const cut = mesh({ alphaTest: true });
    const whole = mesh({});
    for (const m of [cut, whole]) maps.addMoving(m);
    const other = new Texture(null, scene);
    const bound: [string, unknown][] = [];
    const drawn = (): void => {
      for (const m of [cut, whole]) {
        const depth = m._internalAbstractMeshDataInfo._materialForRenderPass![maps.statics.renderPassId] as ShaderMaterial;
        expect(depth.isReadyForSubMesh(m, m.subMeshes[0]!)).toBe(true);
        const effect = m.subMeshes[0]!.effect!;
        const set = vi.spyOn(effect, "setTexture");
        depth.bind(m.getWorldMatrix(), m, undefined, m.subMeshes[0]!);
        bound.push([/#define ALPHATEST/.test(effect.defines) ? "cut" : "whole", set.mock.calls.find(([n]) => n === "baseSampler")?.[1]]);
        set.mockRestore();
      }
    };
    drawn();
    // Dressed in another cloth meanwhile (a variant borrows a top): its holes, not the old one's.
    cut.material = new ToonMaterials(scene).forImported("#ffffff", other, "importedCharacter", { alphaTest: true });
    drawn();
    expect(bound).toEqual([["cut", texture], ["whole", undefined], ["cut", other], ["whole", undefined]]);
  });
});
