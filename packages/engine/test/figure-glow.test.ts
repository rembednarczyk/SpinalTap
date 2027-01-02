import "@babylonjs/core/Engines/Extensions/engine.alpha";
import { ThinEngine } from "@babylonjs/core/Engines/thinEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { EntityId } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Color3, Constants, Effect, GeometryBufferRenderer, type GlowLayer, type Mesh, MeshBuilder, type Scene, ShaderStore, StandardMaterial, type Texture, glowMapGenerationPixelShader } from "../src/babylon";
import { Effects } from "../src/effects/effects";
import { TrailMeshes } from "../src/effects/trail-meshes";
import { FIGURE_GLOW_FRAGMENT, glowNearnessFragment } from "../src/npr/figure-glow";
import { Lasers } from "../src/renderer/lasers";
import { nullRenderer } from "./fixtures/null-renderer";
import { type Value, glslProgram } from "./glsl-functions";

/** The city's glow stays behind the figures (G-2396): the lights' map says how near they are, and a figure's pixel leaves out the blur of what is behind it. Worked out on the CPU. */

type V3 = readonly [number, number, number];
interface Light { readonly hue: V3; readonly d: number; readonly alpha?: number; /** Its share of the blur on the pixel. */ readonly share?: number }
const [GREEN, RED]: readonly [V3, V3] = [[0.1, 1, 0.5], [1, 0.2, 0.1]];
const own = glowMapGenerationPixelShader.shader;
/** Without Babylon's own lines for its pieces, none of which a plain light has. */
const plain = (source: string): string => source.replace(/^#(include|define).*$/gm, "").replace(/;/g, ";\n");
const map = glslProgram(plain(glowNearnessFragment(own)), ["GLOW", "GLOW_NEARNESS"]);
const today = glslProgram(plain(own), ["GLOW"]);
/** A light's pixel of the glow map. */
const mapped = ({ hue, d, alpha = 1 }: Light, program = map): number[] =>
  program.call("main", [], { glowColor: [...hue, alpha], glowIntensity: 1, gl_FragCoord: [0, 0, 0.5, 1 / d], gl_FragColor: [0, 0, 0, 0] } as never).out["gl_FragColor"] as number[];

/** What the glow adds to a pixel: the lights blurred on it, over a figure \`d\` metres off (mark 0) or the city (mark 1). */
const added = (lights: readonly Light[], { d, mark = 0 }: { d: number; mark?: number }): number[] => {
  return laid(lights.map((l) => mapped(l).map((v, k) => (k === 3 && (l.alpha ?? 1) < 1 ? 1 : v) * (l.share ?? 0.25))).reduce((a, b) => a.map((v, k) => v + b[k]!), [0, 0, 0, 0]), { d, mark });
};
/** The same of a pixel of the blur. */
const laid = (blurred: readonly number[], { d, mark = 0 }: { d: number; mark?: number }): number[] => {
  const read = (sampler: Value): Value => (sampler === 2 ? [d, 0, 0, 1] : sampler === 3 ? [0.5, 0.5, 1, mark] : blurred.map((v) => v * (sampler === 0 ? 0.7 : 0.3)));
  const merge = glslProgram(FIGURE_GLOW_FRAGMENT, [], { texture2D: read } as never);
  const [r, g, b, a] = merge.call("main", [], { textureSampler: 0, textureSampler2: 1, depthSampler: 2, normalSampler: 3, offset: 0.85, vUV: [0.5, 0.5], gl_FragColor: [0, 0, 0, 0] } as never).out["gl_FragColor"] as [number, number, number, number];
  return [r * a, g * a, b * a];
};
/** The share of its glow that is left, the city's being 1. */
const kept = (lights: readonly Light[], d: number): number => added(lights, { d })[1]! / added(lights, { d, mark: 1 })[1]!;

describe("the city's glow on a figure", () => {
  it("is none of a sign behind it, and all of one before it", () => {
    expect([1.3, 2, 5].map((d) => kept([{ hue: GREEN, d: 12 }], d))).toEqual([0, 0, 0]);
    expect(kept([{ hue: GREEN, d: 4 }], 9)).toBe(1);
  });
  it("begins to go out half a metre behind it and is gone at one: what glows on the figure glows as it did", () => {
    const at = (behind: number) => kept([{ hue: GREEN, d: 2 + behind }], 2);
    expect([-0.3, 0.1, 0.49].map(at)).toEqual([1, 1, 1]);
    expect(at(0.75)).toBeCloseTo(0.5, 5);
    expect([at(0.55) < 1, at(0.95) > 0, at(1.01)]).toEqual([true, true, 0]);
  });
  it("is told less finely from 4 m on, as the map knows far lights less well", () => {
    const at = (d: number, behind: number) => kept([{ hue: GREEN, d: d + behind }], d);
    expect([at(3.9, 1.01), at(4.4, 1.05) > 0, at(20, 2.4), at(20, 5.1)]).toEqual([0, true, 1, 0]);
  });
  it("is the lights' own, whatever their hue, and however dark the blur", () => {
    for (const share of [0.3, 0.01]) expect(kept([{ hue: RED, d: 12, share }, { hue: GREEN, d: 12, share }], 2)).toBe(0);
    expect(kept([{ hue: RED, d: 2.1 }, { hue: GREEN, d: 2.1 }], 2)).toBe(1);
  });
  it("stays of a laser, which is see-through, before what is behind as well", () => {
    expect(kept([{ hue: RED, d: 1.5, alpha: 0.75 }], 2)).toBe(1);
    expect(mapped({ hue: RED, d: 1.5, alpha: 0.75 })[3]).toBe(0.75);
  });
  it("lies on the city and the sky as Babylon lays it", () => {
    const lights = [{ hue: GREEN, d: 12 }, { hue: RED, d: 3 }];
    // Babylon's: both blurs times the strength, mixed in by their alphas, 1 each.
    const babylon = [0, 1, 2].map((k) => lights.reduce((sum, l) => sum + mapped(l, today)[k]! * 0.25, 0) * 0.85 * 2 * 0.85);
    for (const pixel of [{ d: 2, mark: 1 }, { d: 0, mark: 0 }]) added(lights, pixel).forEach((v, k) => expect(v).toBeCloseTo(babylon[k]!, 6));
  });
});

describe("Babylon's glow layer", () => {
  afterEach(() => void (ShaderStore.ShadersStore[glowMapGenerationPixelShader.name] = own));
  it("has its map's shader as it was but for the alpha, and says when it is another", () => {
    expect(mapped({ hue: GREEN, d: 7 }).slice(0, 3)).toEqual(mapped({ hue: GREEN, d: 7 }, today).slice(0, 3));
    expect(glowNearnessFragment(glowNearnessFragment(own))).toBe(glowNearnessFragment(own));
    expect(() => glowNearnessFragment("void main(){}")).toThrow(/glow map/);
  });
  interface Thin { _addCustomEffectDefines(d: string[]): void; _createMergeEffect(): unknown; _internalCompose(e: unknown): void }
  /** What the game's glow layer draws with. */
  const layer = (sheetShading: boolean, quality: "low" | "medium") => {
    const { glow, engine, scene } = (nullRenderer({ sheetShading }, { quality }) as unknown as { stage: { glow: { neutralColor: { a: number }; _thinEffectLayer: Thin }; engine: { createEffect: (...of: unknown[]) => unknown }; scene: { enableGeometryBufferRenderer(): object } } }).stage;
    Object.assign(scene.enableGeometryBufferRenderer(), { getTextureIndex: (type: number) => type, getGBuffer: () => ({ textures: { [GeometryBufferRenderer.DEPTH_TEXTURE_TYPE]: "depth", [GeometryBufferRenderer.NORMAL_TEXTURE_TYPE]: "normals" } }) });
    const [defines, made, bound]: [string[], unknown[], string[]] = [[], [], []], thin = glow._thinEffectLayer, create = engine.createEffect.bind(engine);
    thin._addCustomEffectDefines(defines);
    engine.createEffect = (...of) => { made.push(of[0], of[3]); return create(...of); };
    thin._createMergeEffect();
    thin._internalCompose({ setTexture: (name: string, of: unknown) => void (typeof of === "string" && bound.push(`${name} ${of}`)), setFloat: (name: string) => bound.push(name) });
    expect(defines).toContain("#define GLOW");
    return { near: defines.includes("#define GLOW_NEARNESS"), dark: glow.neutralColor.a, made, bound };
  };
  it("tells the figures in the sheet shading, from the geometry buffer", () => {
    const { near, dark, made, bound } = layer(true, "medium");
    expect([near, dark, made[0]]).toEqual([true, 0, "seekiFigureGlow"]);
    expect(made[1]).toEqual(["textureSampler", "textureSampler2", "depthSampler", "normalSampler"]);
    expect(bound).toEqual(["depthSampler depth", "normalSampler normals", "offset", "offset"]);
    expect(ShaderStore.ShadersStore[glowMapGenerationPixelShader.name]).toContain("GLOW_NEARNESS");
    // The blur lies on the screen from corner to corner.
    const corner = (x: number, y: number) => glslProgram(ShaderStore.ShadersStore["seekiFigureGlowVertexShader"]!.replace(/^(attribute|varying).*$/gm, "")).call("main", [], { position: [x, y], vUV: [0, 0], gl_Position: [0, 0, 0, 0] } as never).out;
    expect([corner(-1, -1)["vUV"], corner(1, 1)["vUV"], corner(1, -1)["gl_Position"]]).toEqual([[0, 0], [1, 1], [1, -1, 0, 1]]);
  });
  it("is Babylon's own in the shading from before, and on a phone, which has no such buffer", () => {
    for (const { near, dark, made, bound } of [layer(false, "medium"), layer(true, "low")]) expect([near, dark, made[0], bound]).toEqual([false, 1, "glowMapMerge", ["offset", "offset"]]);
  });
});

describe("what is drawn into the lights' map", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    ShaderStore.ShadersStore[glowMapGenerationPixelShader.name] = own;
  });
  interface Thin { _renderSubMesh(subMesh: unknown, blended?: boolean): void }
  const FULL = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: false, figures: false };
  type Factors = readonly [number, number, number, number];
  type Make = (scene: Scene, glow: GlowLayer) => void;
  /** The light just made: the renderer has beams and sparks of its own, none of them lit. */
  const lit = (scene: Scene, glow: GlowLayer): Mesh => scene.meshes.find((m) => glow.hasMesh(m) && m.isEnabled() && m.material && m.name !== "laser-glint-1") as Mesh;
  /** The game's renderer with an engine that blends as in the browser. */
  const game = (sheetShading: boolean, full: boolean) => {
    const { engine, scene, glow } = (nullRenderer({ sheetShading, ...(full ? { look: FULL } : {}) }) as unknown as { stage: { engine: ThinEngine; scene: Scene; glow: GlowLayer } }).stage;
    engine.setAlphaMode = ThinEngine.prototype.setAlphaMode.bind(engine);
    const { alphaState } = engine as unknown as { alphaState: { alphaBlend: boolean; _blendFunctionParameters: number[] } };
    return { engine, scene, glow, blend: (): Factors | null => (alphaState.alphaBlend ? (alphaState._blendFunctionParameters.slice(0, 4) as unknown as Factors) : null) };
  };
  /** GL's blend: ONE, ZERO, SRC_ALPHA and ONE_MINUS_SRC_ALPHA. */
  const over = (to: readonly number[], of: readonly number[], factors: Factors | null): number[] => {
    if (!factors) return [...of];
    const by = (f: number): number => ({ 0: 0, 1: 1, 770: of[3]!, 771: 1 - of[3]! })[f]!;
    return of.map((v, k) => v * by(factors[k < 3 ? 0 : 2]) + to[k]! * by(factors[k < 3 ? 1 : 3]));
  };
  /** A light's pixel, `d` metres off, drawn over what the map has there, as the scene's blending asks: the light is what `make` makes. */
  const pixel = async (make: Make, { sheet = true, full = false, d = 2.1, under = [0, 0, 0, 0], mode = Constants.ALPHA_DISABLE as number } = {}): Promise<number[]> => {
    const { engine, scene, glow, blend } = game(sheet, full);
    make(scene, glow);
    const m = lit(scene, glow), material = m.material!, drawn: number[][] = [];
    m.computeWorldMatrix(true);
    let colour: number[] = [];
    vi.spyOn(Effect.prototype, "setFloat4").mockImplementation(function (this: Effect, uniform, ...of) { if (uniform === "glowColor") colour = of; return this; });
    vi.spyOn(engine, "drawElementsType").mockImplementation(() => {
      const [r, g, b, alpha] = colour as [number, number, number, number];
      drawn.push(over(under, mapped({ hue: [r, g, b], d, alpha }, sheet ? map : today), blend()));
    });
    const { _thinEffectLayer: thin } = glow as unknown as { _thinEffectLayer: Thin };
    // Babylon fetches the layer's shaders at its first draw.
    await vi.waitFor(() => {
      engine.setAlphaMode(mode);
      thin._renderSubMesh(m.subMeshes[0], material.needAlphaBlendingForMesh(m));
      expect(drawn).toHaveLength(1);
    }, { interval: 1 });
    return drawn[0]!;
  };
  const [a, b] = [new Vector3(-1, 0, 2), new Vector3(1, 0, 2)];
  const trail = (kind: "dash" | "reflect"): Make => (scene, glow) => new TrailMeshes(scene, glow).update([{ kind, from: a, to: b, ttl: 0.1, life: 1, follow: null, lift: 0, followFor: 0 }]);
  const tracer: Make = (scene, glow) => { const fx = new Effects(scene, glow); fx.tracer(a, b); fx.update(0.02); };
  const spark: Make = (scene, glow) => { const fx = new Effects(scene, glow); fx.hitSpark(a, false); fx.update(0.04); };
  const laser: Make = (scene, glow) => { new Lasers(scene, glow).start(1 as EntityId, 2 as EntityId, 9); scene.getMeshByName("laser-1")!.setEnabled(true); };
  const fading = { dash: trail("dash"), reflect: trail("reflect"), tracer, spark };
  const LOOKS = [{ look: "the plain game", full: false }, { look: "the full look, which keeps marks", full: true }];
  const under = [0.2, 0.3, 0.4, 0.05];

  it.each(LOOKS)("has the colours it had, of a light that fades and of a laser, and a figure behind it keeps them: $look", async ({ full }) => {
    for (const [what, make] of [...Object.entries(fading), ["laser", laser] as const]) {
      const before = await pixel(make, { full, sheet: false, under }), now = await pixel(make, { full, under });
      now.slice(0, 3).forEach((v, k) => expect(v, what).toBeCloseTo(before[k]!, 6));
      laid(now, { d: 2 }).forEach((v, k) => expect(v, what).toBeCloseTo(laid(now, { d: 2, mark: 1 })[k]!, 6));
    }
  });
  it.each(LOOKS)("says how near a fading light is: behind a figure it is out, whatever was drawn before it: $look", async ({ full }) => {
    for (const [what, make] of Object.entries(fading)) for (const mode of [Constants.ALPHA_DISABLE, Constants.ALPHA_COMBINE]) {
      const [x] = laid((await pixel(make, { full, d: 9, mode })).map((v) => v * 0.25), { d: 2 });
      expect(x, what).toBe(0);
    }
  });
  const of = (change: (m: StandardMaterial, box: Mesh) => void): Make => (scene, glow) => {
    const box = MeshBuilder.CreateBox("pane", {}, scene), m = new StandardMaterial("pane", scene);
    m.emissiveColor = new Color3(1, 0.5, 0.2);
    box.material = m;
    change(m, box);
    glow.addIncludedOnlyMesh(box);
  };
  const withCorners = (box: Mesh): void => { box.setVerticesData("color", new Float32Array(box.getTotalVertices() * 4).fill(1)); box.hasVertexAlpha = true; };
  it("says how near a solid light is, a cut one with an alpha in its corners as well", async () => {
    for (const make of [of(() => {}), of((m, box) => { withCorners(box); m.transparencyMode = StandardMaterial.MATERIAL_ALPHATEST; })]) {
      const sign = await pixel(make, { full: true, d: 9, under });
      expect(sign.slice(0, 3)).toEqual([1, 0.5, 0.2]);
      expect(laid(sign, { d: 2 })).toEqual([0, 0, 0]);
    }
  });
  it("adds up the alpha of what is see-through by its material or its corners, and never takes it for a distance", async () => {
    const corners = of((_m, box) => withCorners(box));
    const texture = of((m) => void (m.opacityTexture = { level: 1, coordinatesIndex: 0, getTextureMatrix: () => null, isReadyOrNotBlocking: () => true, isReady: () => true } as unknown as Texture));
    for (const { full } of LOOKS) {
      expect((await pixel(laser, { full, under }))[3]).toBeCloseTo(0.8, 6);
      for (const make of [corners, texture]) {
        const [r, , , alpha] = await pixel(make, { full, under });
        expect(alpha).toBeCloseTo(1.05, 2);
        expect(Math.round(r! * 255)).toBe(255);
      }
    }
  });
  it("leaves the scene's own blending as it was: what is see-through there keeps the marks under it", () => {
    for (const [full, factors] of [[false, [770, 771, 1, 1]], [true, [770, 771, 0, 1]]] as const) {
      const { engine, scene, glow, blend } = game(true, full);
      laser(scene, glow);
      const m = lit(scene, glow);
      m.computeWorldMatrix(true);
      (glow as unknown as { _thinEffectLayer: Thin })._thinEffectLayer._renderSubMesh(m.subMeshes[0], true);
      expect(blend()).toBeNull();
      engine.setAlphaMode(Constants.ALPHA_COMBINE);
      expect(blend()).toEqual(factors);
    }
  });
});
