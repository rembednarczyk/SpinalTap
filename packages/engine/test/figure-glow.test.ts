import { afterEach, describe, expect, it } from "vitest";
import { GeometryBufferRenderer, ShaderStore, glowMapGenerationPixelShader } from "../src/babylon";
import { FIGURE_GLOW_FRAGMENT, glowNearnessFragment } from "../src/npr/figure-glow";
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
  const blurred = lights.map((l) => mapped(l).map((v, k) => (k === 3 && (l.alpha ?? 1) < 1 ? 1 : v) * (l.share ?? 0.25))).reduce((a, b) => a.map((v, k) => v + b[k]!), [0, 0, 0, 0]);
  const read = (sampler: Value): Value => (sampler === 2 ? [d, 0, 0, 1] : sampler === 3 ? [0.5, 0.5, 1, mark] : blurred.map((v) => v / 2));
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
  });
  it("is Babylon's own in the shading from before, and on a phone, which has no such buffer", () => {
    for (const { near, dark, made, bound } of [layer(false, "medium"), layer(true, "low")]) expect([near, dark, made[0], bound]).toEqual([false, 1, "glowMapMerge", ["offset", "offset"]]);
  });
});
