import { describe, expect, it } from "vitest";
import { Constants, type PostProcess, RawTexture, type ShaderMaterial, ShaderStore } from "../src/babylon";
import { TODAY_LOOK, marksScene } from "../src/npr/city-look";
import { filmedHex } from "../src/npr/film-curve";
import { inkLightOf } from "../src/npr/line-art";
import { PAINT, PAINT_MARK, paintScale } from "../src/npr/paint-look";
import { KEEP_BLEND, outlineProgram } from "../src/npr/paint-pass";
import { INK_MARK, PAINTED_INK } from "../src/npr/painted-ink";
import type { RenderQuality } from "../src/npr/quality";
import type { BabylonRenderer, RendererOptions } from "../src/renderer/babylon-renderer";
import { MapLook } from "../src/renderer/mapcity/map-look";
import { TOWER_FRAGMENT } from "../src/renderer/mapcity/skyline-shader";
import { type Span, planNearCanyon } from "../src/renderer/mapcity/canyon-plan";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { POLE_CABLE } from "../src/renderer/mapcity/utility-poles";
import { MeshSink, hexColor } from "../src/renderer/mesh-sink";
import type { ScreenFx } from "../src/renderer/screen-fx";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";
import { preprocess } from "./glsl-functions";
import { toonPixel } from "./toon-pixel";

/** Where the paint (ADR-0143 P1d-1, `?look=farba`) stands among the passes, and what it is told, without a browser. */

const PAINT_ONLY = { ...TODAY_LOOK, paint: true };
const FULL = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true };
type Parts = Pick<BabylonRenderer, "materials" | "lineArt"> & { stage: Stage; rig: { camera: { _postProcesses: (PostProcess | null)[] } }; fx: ScreenFx };
const made = (look: RendererOptions["look"] | undefined, quality: RenderQuality = "medium") => {
  const parts = nullRenderer(look ? { look } : {}, { quality }) as unknown as Parts;
  const chain = () => parts.rig.camera._postProcesses.filter((p): p is PostProcess => p !== null);
  return { ...parts, chain, names: () => chain().map((p) => p.name) };
};
/** What a pass sets when it is drawn. */
const told = (pass: PostProcess): Map<string, unknown[]> => {
  const set = new Map<string, unknown[]>();
  pass.onApplyObservable.notifyObservers(new Proxy({}, { get: () => (name: string, ...values: unknown[]) => set.set(name, values) }) as never);
  return set;
};

describe("the paint among the passes", () => {
  it.each(["high", "medium", "low"] as const)("is drawn first on %s, before the shade and the ink, on the picture the scene is multisampled in", (quality) => {
    const { names, chain } = made(FULL, quality);
    const today = made(undefined, quality);
    expect(names()[0]).toBe("paint");
    const samples = (c: readonly PostProcess[]) => c.map((p) => p.samples);
    expect(samples(chain())[0]).toBe(samples(today.chain())[0]);
    expect(Math.max(...samples(chain()).slice(1))).toBe(1);
    // On Low the speed lines had to stay in the chain, as its first pass, with nothing to draw; behind the paint they go out of it, and there is no pass more.
    expect(names().slice(1)).toEqual(today.names().slice(quality === "low" ? 1 : 0));
  });

  it("is not there in the player's game, nor in a look without it", () => {
    for (const look of [undefined, { ...FULL, paint: false }]) expect(made(look).names()).not.toContain("paint");
  });

  it("stays first with its samples as the player switches the contact shade off and on", () => {
    const { names, chain, lineArt } = made(FULL, "high");
    const before = [names(), chain()[0]!.samples];
    lineArt!.setContactShade(false);
    expect([names()[0], chain()[0]!.samples]).toEqual(["paint", before[1]]);
    expect(names()).toContain("line-art");
    lineArt!.setContactShade(true);
    expect([names(), chain()[0]!.samples]).toEqual(before);
  });
});

describe("what the paint is told", () => {
  it.each(["high", "medium", "low"] as const)("on %s: the brush by its quality and the picture's size", (quality) => {
    const { chain, stage } = made(PAINT_ONLY, quality);
    const [w, h] = [stage.engine.getRenderWidth(), stage.engine.getRenderHeight()];
    const set = told(chain()[0]!);
    const [x, y, much] = set.get("paint") as [number, number, number];
    expect(x * w).toBeCloseTo(PAINT.tiers[quality].radius * paintScale(w, h), 6);
    expect(y * h).toBeCloseTo(x * w, 6);
    expect(much).toBe(1);
    // The depth is the line art's, and Low has no line art.
    expect(set.has("depthSampler")).toBe(quality !== "low");
  });

  it("leaves the marks for the ink alone, or hands on a solid picture, and asks for a depth only where there is one", () => {
    const program = (look: RendererOptions["look"], quality: RenderQuality) => {
      made(look, quality);
      const text = ShaderStore.ShadersStore["sekiPaintFragmentShader"]!;
      return [/gl_FragColor = vec4\(color, (.+)\);/.exec(text)![1], text.includes("depthSampler")];
    };
    expect(program(FULL, "medium")).toEqual(["base.a", true]);
    expect(program(PAINT_ONLY, "medium")).toEqual(["1.0", true]);
    expect(program(FULL, "low")).toEqual(["1.0", false]);
  });

  it("the scanner takes the paint off as it comes on", () => {
    const { chain, fx } = made(PAINT_ONLY);
    const much = () => told(chain()[0]!).get("paint")![2] as number;
    expect(much()).toBe(1);
    fx.setScanning(true);
    let last = 1;
    for (let i = 0; i < 4; i++) {
      fx.fx.update(0.05);
      expect(much()).toBeLessThan(last);
      last = much();
    }
    for (let i = 0; i < 60; i++) fx.fx.update(0.05);
    expect(much()).toBeCloseTo(0, 6);
  });
});

describe("the marks the paint goes by", () => {
  it("are written with the paint alone too, on Low as well, and never in the player's game", () => {
    expect([marksScene(TODAY_LOOK), marksScene({ ...TODAY_LOOK, ink: true }), marksScene(PAINT_ONLY)]).toEqual([false, true, true]);
    for (const quality of ["low", "medium"] as const) {
      const defines = (look?: RendererOptions["look"]) => made(look, quality).materials.get("facade").options.defines;
      expect(defines(PAINT_ONLY)).toContain(PAINTED_INK);
      expect(defines()).not.toContain(PAINTED_INK);
    }
  });

  it("are on a character's outline and not on the scanner's fill, which is blended by its alpha", () => {
    const own = "gl_FragColor=color;\n#define CUSTOM_FRAGMENT_MAIN_END\n}";
    const text = outlineProgram(own);
    expect(text).toContain(`if (gl_FragColor.a >= 1.0) gl_FragColor.a = ${PAINT_MARK.clean.toFixed(5)};`);
    expect(text.indexOf("gl_FragColor=color")).toBeLessThan(text.indexOf(PAINT_MARK.clean.toFixed(5)));
    made(PAINT_ONLY);
    expect(ShaderStore.ShadersStore["outlinePixelShader"]).toContain(PAINT_MARK.clean.toFixed(5));
  });

  it("say of a pane that the brush goes over it lightly, and of the wall round it nothing", () => {
    // Along a row of homes at the height of their windows, the eye 6 m off.
    const row = (defines: readonly string[]) => Array.from({ length: 40 }, (_, i) => toonPixel({ defines: ["FACADE", ...defines], with: { vUV: [i * 0.3, 5.6], vUV2: wallMeta(3.2, 3, 1, 0.41), vWorldPos: [i * 0.3, 5.6, 0], cameraPosition: [i * 0.3, 5.6, 6] } })[3]);
    const marks = row([PAINTED_INK]);
    expect(new Set(marks)).toEqual(new Set([1, Number(PAINT_MARK.thin.toFixed(5))]));
    // A window of 1.2 m or so to 3 m of the wall.
    expect(marks.filter((m) => m !== 1).length / marks.length).toBeGreaterThan(0.25);
    expect(marks.filter((m) => m === 1).length / marks.length).toBeGreaterThan(0.25);
    expect(new Set(row([]))).toEqual(new Set([1]));
  });

  it("keep the cables over the streets out of it, thinner than the brush, and nothing else as dark", () => {
    const sink = new MeshSink();
    const span: Span = { a: { x: 0, z: 0 }, b: { x: 0, z: 14 }, along: { x: 1, z: 0 }, base: 0, top: 20, width: 14, seed: 0.37, clutter: 1, main: false };
    planNearCanyon(sink, [span], true, () => 0);
    const own = sink.colors.slice(0, 4);
    const mark = (vColor: readonly number[], defines: readonly string[] = [PAINTED_INK]) => toonPixel({ defines: ["VERTEXCOLOR", ...defines], with: { vColor } })[3];
    const clean = Number(PAINT_MARK.clean.toFixed(5));
    expect([mark(own), mark(POLE_CABLE)]).toEqual([clean, clean]);
    expect(mark(own, [])).toBe(1);
    // One that lies in the characters' firm line keeps it.
    expect(toonPixel({ defines: ["VERTEXCOLOR", PAINTED_INK], with: { vColor: own, fill: 0.6 } })[3]).toBe(INK_MARK.figure);
    // The nearest darks of the city: a shutter, a post, the paint of a dark door.
    for (const near of ["#1a1a1c", "#111118", "#1a1c22", "#101014"]) expect(mark(hexColor(near)), near).toBe(1);
  });

  it("say the same of the far towers, with the paint alone", () => {
    const towers = (look?: RendererOptions["look"]) => {
      const { materials, stage } = made(look);
      new MapLook({ scene: stage.scene, materials, quality: "medium" });
      return (stage.scene.getMaterialByName("map-skyline") as ShaderMaterial).options.defines;
    };
    expect(towers(PAINT_ONLY)).toContain(PAINTED_INK);
    expect(towers({ ...FULL, paint: false })).not.toContain(PAINTED_INK);
    expect(towers()).not.toContain(PAINTED_INK);
    const last = (defines: readonly string[]) => preprocess(TOWER_FRAGMENT, defines).split("\n").filter((l) => /gl_FragColor/.test(l)).map((l) => l.trim());
    expect(last([])).toEqual(["gl_FragColor = vec4(col, 1.0);"]);
    expect(last([PAINTED_INK])).toEqual(["gl_FragColor = vec4(col, 1.0);", `gl_FragColor.a = ${PAINT_MARK.thin.toFixed(5)};`]);
  });

  it("stay under a character's see-through layers, with the paint alone", () => {
    const layer = (look?: RendererOptions["look"]) => {
      const { materials, stage } = made(look);
      return { stage, m: materials.forImported("#ffffff", RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, stage.scene), "importedCharacter", { alphaBlend: true }) };
    };
    const { stage, m } = layer(PAINT_ONLY);
    const set: number[][] = [];
    (stage.engine.alphaState as { setAlphaBlendFunctionParameters: (...args: number[]) => void }).setAlphaBlendFunctionParameters = (...args) => void set.push(args);
    m.onBindObservable.notifyObservers(null!);
    expect(set).toEqual([[...KEEP_BLEND]]);
    // GL: SRC_ALPHA 770, ONE_MINUS_SRC_ALPHA 771 for the colours, ZERO and ONE for the target's alpha.
    expect(KEEP_BLEND).toEqual([770, 771, 0, 1]);
    for (const look of [undefined, { ...FULL, paint: false }]) expect(layer(look).m.alphaMode).toBe(Constants.ALPHA_COMBINE);
  });
});

describe("the haze in the far ink", () => {
  it("is the haze as the paint shows it, made anew only as the light changes", () => {
    const { materials } = made(FULL);
    const { rig } = inkLightOf(materials)!;
    expect(rig().fogColor).toBe(filmedHex(materials.currentRig.fogColor));
    expect(rig()).toBe(rig());
    const last = rig();
    materials.setRig({ ...materials.currentRig, fogColor: "#406080" });
    expect(rig()).not.toBe(last);
    expect(rig().fogColor).toBe(filmedHex("#406080"));
    // Without the paint nothing comes between the light and the ink.
    const plain = made({ ...FULL, paint: false }).materials;
    expect(inkLightOf(plain)!.rig()).toBe(plain.currentRig);
  });
});
