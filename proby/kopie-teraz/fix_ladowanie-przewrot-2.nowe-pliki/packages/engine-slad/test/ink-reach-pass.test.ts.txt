import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it, vi } from "vitest";
import { FreeCamera, type GeometryBufferRenderer, type PostProcess, Scene, Vector3 } from "../src/babylon";
import { CONTACT_SHADE } from "../src/npr/contact-shade";
import { GB_TYPE, normalDefines } from "../src/npr/gbuffer-formats";
import { INK_FLAT_FRAGMENT, INK_REACH_FRAGMENT, inkLimits } from "../src/npr/ink-reach";
import { LINE_ART_FRAGMENT, LineArt } from "../src/npr/line-art";
import { NIGHT_RIG } from "../src/npr/lighting";
import { PAINTED_INK } from "../src/npr/painted-ink";
import { preprocess } from "./glsl-functions";

/** The painted ink's tiles in the renderer (ADR-0079): when they are drawn, from what, and who is handed them. */

const SIZE = { renderWidth: 1833, renderHeight: 616, textureSize: 512, deterministicLockstep: false, lockstepMaxSteps: 1 };
type Seen = Record<string, unknown>;
/** Records what a pass sets of its effect. */
const effect = (): { seen: Seen; as: never } => {
  const seen: Seen = {};
  const set = (name: string, ...v: unknown[]) => void (seen[name] = v.length === 1 ? v[0] : v);
  const as = new Proxy({}, { get: (_, key) => (String(key).startsWith("set") ? set : undefined) }) as never;
  return { seen, as };
};

const game = ({ painted = true, height = 616, floats = true } = {}) => {
  const engine = new NullEngine({ ...SIZE, renderHeight: height });
  Object.defineProperty(engine, "webGLVersion", { value: 2 });
  Object.assign(engine.getCaps(), { textureFloatRender: floats, textureFloatLinearFiltering: floats, textureHalfFloatRender: true, textureHalfFloatLinearFiltering: true });
  const scene = new Scene(engine);
  const drawnAfter: (() => void)[] = [];
  const buffer = { textures: ["the depths", "the normals"], onAfterUnbindObservable: { add: (f: () => void) => drawnAfter.push(f) } };
  const formats: unknown[] = [];
  scene.enableGeometryBufferRenderer = (_ratio, _depth, wanted) => (formats.push(wanted), { getGBuffer: () => buffer, getTextureIndex: (type: number) => type, normalsAreUnsigned: true }) as unknown as GeometryBufferRenderer;
  const camera = new FreeCamera("eye", new Vector3(1, 2, 3), scene);
  camera.setTarget(new Vector3(4, 0, 9));
  const lineArt = new LineArt(scene, camera, { contactShade: CONTACT_SHADE, painted: painted ? { rig: () => NIGHT_RIG, rim: () => [0, 0, 0, 0] } : null });
  return { engine, scene, camera, lineArt, drawnAfter, formats };
};
/** The passes handed to `directRender` as the geometry buffer is done, and the rest of the call. */
const drawn = (g: ReturnType<typeof game>) => {
  const direct = vi.spyOn(g.scene.postProcessManager, "directRender").mockImplementation(() => {});
  const unbind = vi.spyOn(g.engine, "unBindFramebuffer").mockImplementation(() => {});
  for (const f of g.drawnAfter) f();
  expect(direct).toHaveBeenCalledTimes(1);
  expect(unbind).toHaveBeenCalledTimes(1);
  const [passes, ...rest] = direct.mock.calls[0]!;
  return { passes: passes as PostProcess[], rest };
};
const applied = (pass: PostProcess): Seen => {
  const e = effect();
  pass.onApplyObservable.notifyObservers(e.as);
  return e.seen;
};

describe("the passes of the painted ink's tiles", () => {
  it("are not there with today's line", () => {
    const g = game({ painted: false });
    expect(g.drawnAfter).toHaveLength(0);
    for (const pass of g.camera._postProcesses) {
      expect(applied(pass!)).not.toHaveProperty("reachSampler");
      const { _samplers, _parameters } = pass as unknown as { _samplers: string[]; _parameters: string[] };
      expect([..._samplers, ..._parameters].filter((name) => name === "reachSampler" || name === "tiles")).toEqual([]);
      expect(pass!.getEffect().defines).not.toContain(PAINTED_INK);
    }
  });

  it("draw after the geometry buffer, two of them into the next one's input, off the camera's chain", () => {
    const g = game();
    const { passes, rest } = drawn(g);
    expect(passes.map((p) => p.name)).toEqual(["ink-flat", "ink-reach", "ink-tiles"]);
    // No target of their own, the whole of it, and only two drawn.
    expect(rest).toEqual([null, true, 0, 0, false, 2]);
    expect(g.camera._postProcesses.map((p) => p?.name)).toEqual(["contact-occlusion", "contact-blur", "line-art"]);
    // A quarter of the picture each way; the second is asked halfway between two tiles, the last one by its texel.
    expect(passes.map((p) => [(p as unknown as { _options: number })._options, p.renderTargetSamplingMode])).toEqual([[1, 1], [0.25, 2], [0.25, 1]]);
    expect(passes[0]!.externalTextureSamplerBinding).toBe(true);
    // The last one only holds the result: no program is built for it.
    expect(passes.map((p) => !p.getEffect())).toEqual([false, false, true]);
    // Until the others' are there it is empty, whatever the scene is cleared to: no line is left out.
    expect(passes[2]!.clearColor.asArray()).toEqual([0, 0, 0, 0]);
    // The normals are stored as n * 0.5 + 0.5 here.
    expect(passes[0]!.getEffect().defines).toContain(normalDefines(true));
  });

  it("are told the buffer, the lens and the limits, and all that their programs ask for", () => {
    for (const [height, wide] of [[616, false], [720, false], [1080, true]] as const) for (const floats of [true, false]) {
      const g = game({ height, floats });
      expect((g.formats[0] as Record<number, { textureType: number }>)[0]!.textureType).toBe(floats ? GB_TYPE.float : GB_TYPE.halfFloat);
      const [flat, reach] = drawn(g).passes as [PostProcess, PostProcess];
      // Whatever is drawn into just then, it is the picture's size that counts.
      Object.assign(g.engine, { _currentRenderTarget: { width: 7, height: 5 } });
      const [f, r] = [applied(flat), applied(reach)];
      const lens = g.camera.getProjectionMatrix().m;
      expect(f).toMatchObject({ depthSampler: "the depths", normalSampler: "the normals", texel: [1 / 1833, 1 / height], tiles: [458, height / 4], shares: [916, height / 2], lens: [lens[0], lens[5], lens[8], lens[9]], limits: [...inkLimits(wide, !floats)] });
      expect(r).toEqual({ tiles: [458, height / 4], wide: wide ? 1 : 0 });
      const view = g.camera.getViewMatrix();
      const turned = (v: Vector3) => Vector3.TransformNormal(v, view).asArray();
      expect((f["upView"] as Vector3).asArray()).toEqual(turned(Vector3.Up()).map((c) => expect.closeTo(c, 6) as number));
      expect((f["inkSide"] as Vector3).asArray()).toEqual(turned(new Vector3(0.33, 0.87, 0.37).normalize()).map((c) => expect.closeTo(c, 6) as number));
      for (const [glsl, seen, own] of [[INK_FLAT_FRAGMENT, f, flat], [INK_REACH_FRAGMENT, r, reach]] as const)
        for (const [, type, name] of glsl.matchAll(/^uniform (\w+) (\w+);/gm)) {
          const { _samplers, _parameters } = own as unknown as { _samplers: string[]; _parameters: string[] };
          if (name !== "textureSampler") expect(seen).toHaveProperty(name!);
          expect(type === "sampler2D" ? _samplers : _parameters).toContain(name);
        }
    }
  });

  it("hand the tiles to the blur and to the ink, whose program asks for no more than it is given", () => {
    const g = game();
    const [drawnOnce, , tiles] = drawn(g).passes as [PostProcess, PostProcess, PostProcess];
    for (const name of ["contact-blur", "line-art"]) expect(applied(g.camera._postProcesses.find((p) => p?.name === name)!)).toMatchObject({ reachSampler: tiles, tiles: [458, 154] });
    // The same direction as the tiles went by, and the contact shade still fades with the distance.
    const side = (name: string) => (applied(name === "ink-flat" ? drawnOnce : g.lineArt.postProcess)["inkSide"] as Vector3).asArray();
    expect(side("line-art")).toEqual(side("ink-flat"));
    expect((applied(g.camera._postProcesses.find((p) => p?.name === "contact-occlusion")!)["shadeParams"] as number[])[3]).toBeGreaterThan(1);
    const { _samplers, _parameters } = g.lineArt.postProcess as unknown as { _samplers: string[]; _parameters: string[] };
    for (const defines of [[PAINTED_INK], [PAINTED_INK, "SHADED"]])
      for (const [, type, name] of preprocess(LINE_ART_FRAGMENT, defines).matchAll(/^uniform (\w+) (\w+);/gm)) expect(type === "sampler2D" ? _samplers : _parameters, name).toContain(name);
  });
});
