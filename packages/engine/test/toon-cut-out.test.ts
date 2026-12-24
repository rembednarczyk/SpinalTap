import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Effect } from "@babylonjs/core/Materials/effect";
import { describe, expect, it, vi } from "vitest";
import { Bone, FreeCamera, Matrix, type Mesh, MeshBuilder, Scene, type ShaderMaterial, ShaderStore, Skeleton, type SubMesh, Texture, Vector3, VertexBuffer } from "../src/babylon";
import { CUT_EDGE } from "../src/npr/cut-outs";
import { LineArt } from "../src/npr/line-art";
import { ToonMaterials, type ImportedMaterialOptions } from "../src/npr/toon-material";
import { ShadowMaps } from "../src/npr/shadow-maps";
import { ShadowSquare } from "../src/npr/shadow-square";
import { SHADOW_DEPTH_FRAGMENT, SHADOW_DEPTH_VERTEX } from "../src/npr/shadow-depth-shader";
import { TOON_VERTEX } from "../src/npr/toon-shader";
import { geometryBufferPass, outlinePass } from "../src/renderer/pass-warmup";
import { GAME_MODEL_FILES, readModelFile } from "./game-models";
import { type Env, compiled, mainOf, program, varying } from "./glsl-run";
import { texelRule } from "./toon-rules";

/**
 * A cut-out texel (glTF MASK) of a character is a hole in every pass (G-493): the toon pass painted
 * it magenta (the whites of Seki's eyes, Kaito's belt) and black (the cut parts of a one-piece dress).
 */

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
  it("leaves the hole out of the toon pass, tinted or not, and paints the texel at the edge as it is", () => {
    const at = (alpha: number, defines: readonly string[]) => texelRule(defines)({ baseSampler: [0.8, 0.6, 0.5, alpha], vUV: [0, 0], baseColor: [1, 1, 1] });
    const luma = 0.3 + 0.85 * (0.299 * 0.8 + 0.587 * 0.6 + 0.114 * 0.5);
    for (const [defines, painted] of [[[], [0.8, 0.6, 0.5]], [["TINT"], [luma, luma, luma]]] as const) {
      // Both sides of the edge: a texel just under the files' 0.5 is a hole, one at it is painted.
      expect([at(0, ["ALPHATEST", ...defines]), at(0.499, ["ALPHATEST", ...defines])]).toEqual([null, null]);
      expect([at(0.5, ["ALPHATEST", ...defines]), at(1, ["ALPHATEST", ...defines])]).toEqual([painted, painted]);
      // Where the file does not ask for it, or the layer is blended, nothing is cut and no texel changes colour.
      for (const other of [[], ["ALPHABLEND"]]) expect([at(0, [...other, ...defines]), at(0.499, [...other, ...defines])]).toEqual([painted, painted]);
    }
  });

  it("cuts the moon's shadow by the same rule, at the texel the mesh wears there", () => {
    const at = (alpha: number, defines: readonly string[]) => program(mainOf(compiled(SHADOW_DEPTH_FRAGMENT, defines)))({ baseSampler: [1, 1, 1, alpha], vUV: [0, 0], vDepth: 0.3 });
    expect([at(0, ["ALPHATEST"]), at(0.499, ["ALPHATEST"]), at(0.5, ["ALPHATEST"]), at(1, ["ALPHATEST"])]).toEqual([true, true, false, false]);
    expect([at(0, []), at(1, [])]).toEqual([false, false]);
    for (const [vertex, defines] of [[SHADOW_DEPTH_VERTEX, ["ALPHATEST"]], [TOON_VERTEX, ["TEXTURE", "UV1", "ALPHATEST"]]] as const) {
      const env: Env = { uv: [0.2, 0.7] };
      varying(vertex, defines, "vUV")(env);
      expect(env.vUV).toEqual([0.2, 0.7]);
    }
  });

  it("matches the edge every cut-out material of the game's character files names", () => {
    let cut = 0;
    for (const file of GAME_MODEL_FILES) {
      const b = readModelFile(file);
      const length = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true);
      const gltf = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + length))) as { materials: { name: string; alphaMode?: string; alphaCutoff?: number }[] };
      for (const m of gltf.materials.filter((x) => x.alphaMode === "MASK")) {
        cut++;
        expect(m.alphaCutoff ?? 0.5, `${file} ${m.name}`).toBe(CUT_EDGE);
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

  it("draws the line art's depth and normals with the edge of the toon pass, not Babylon's own 0.4", async () => {
    const { scene, mesh, gbuffer } = stage();
    await vi.waitFor(() => expect((gbuffer as unknown as { _shadersLoaded: boolean })._shadersLoaded).toBe(true));
    const m = mesh({ alphaTest: true });
    const target = gbuffer.getGBuffer();
    target.renderList = [m];
    const floats = vi.spyOn(Effect.prototype, "setFloat");
    target.render();
    const edges = floats.mock.calls.filter(([name]) => name === "alphaCutOff").map(([, edge]) => edge);
    floats.mockRestore();
    expect(edges).toEqual([CUT_EDGE]);
    expect(ShaderStore.ShadersStore.geometryPixelShader).toMatch(/texture2D\(diffuseSampler,vUV\)\.a<alphaCutOff\)\s*discard/);
    expect(scene.meshes).toContain(m);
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
    const maps = new ShadowMaps(scene, 16, scene.activeCamera!, new ShadowSquare(Vector3.Right(), Vector3.Up()));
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

  it.each([
    ["cut-out", true],
    ["whole (the faces' skin)", false],
  ])("casts each figure's shadow in its own pose: two %s casters, drawn one after the other by one material", (_, alphaTest) => {
    const { scene, mesh } = stage();
    const maps = new ShadowMaps(scene, 16, scene.activeCamera!, new ShadowSquare(Vector3.Right(), Vector3.Up()));
    const figures = [1, 2].map((x) => {
      const m = mesh({ alphaTest });
      const n = m.getTotalVertices();
      m.setVerticesData(VertexBuffer.MatricesIndicesKind, new Float32Array(4 * n), false);
      m.setVerticesData(VertexBuffer.MatricesWeightsKind, Float32Array.from({ length: 4 * n }, (_, i) => (i % 4 === 0 ? 1 : 0)), false);
      m.skeleton = new Skeleton(`bones ${x}`, `${x}`, scene);
      m.skeleton.useTextureToStoreBoneMatrices = false;
      new Bone("hips", m.skeleton, null, Matrix.Identity()).setPosition(new Vector3(x, 0, 0));
      m.skeleton.prepare();
      maps.addMoving(m);
      return m;
    });
    const depth = figures.map((m) => m._internalAbstractMeshDataInfo._materialForRenderPass![maps.moving.renderPassId] as ShaderMaterial);
    expect(depth[0]).toBe(depth[1]);
    const bones = vi.spyOn(Effect.prototype, "setMatrices");
    // Where the hips' bone of the figure drawn stands, twice round: a frame draws them in turn.
    const drawn = [...figures, ...figures].map((m) => {
      expect(depth[0]!.isReadyForSubMesh(m, m.subMeshes[0]!)).toBe(true);
      bones.mockClear();
      depth[0]!.bind(m.getWorldMatrix(), m, undefined, m.subMeshes[0]!);
      return bones.mock.calls.filter(([name]) => name === "mBones").at(-1)?.[1][12];
    });
    bones.mockRestore();
    expect(drawn).toEqual([1, 2, 1, 2]);
  });
});
