// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import { figureVariant } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Constants, type PostProcess, RawTexture, type ShaderMaterial, ShaderStore } from "../src/babylon";
import { TODAY_LOOK, marksScene } from "../src/npr/city-look";
import { filmShade, filmedHex } from "../src/npr/film-curve";
import { inkLightOf } from "../src/npr/line-art";
import { PAINT, PAINT_MARK, UNPAINTED, paintScale } from "../src/npr/paint-look";
import { outlineProgram } from "../src/npr/paint-pass";
import { INK_MARK, PAINTED_INK } from "../src/npr/painted-ink";
import type { RenderQuality } from "../src/npr/quality";
import type { BabylonRenderer, RendererOptions } from "../src/renderer/babylon-renderer";
import { MapLook } from "../src/renderer/mapcity/map-look";
import { TOWER_FRAGMENT } from "../src/renderer/mapcity/skyline-shader";
import { type CityProps, parseCityProps } from "../src/renderer/city-props";
import { bakeFigure } from "../src/renderer/mapcity/figure-models";
import { type Span, planNearCanyon } from "../src/renderer/mapcity/canyon-plan";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { POLE_CABLE } from "../src/renderer/mapcity/utility-poles";
import { DRESS_FLAG, MeshSink, hexColor } from "../src/renderer/mesh-sink";
import type { ScreenFx } from "../src/renderer/screen-fx";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";
import { preprocess } from "./glsl-functions";
import { toonPixel } from "./toon-pixel";

/** Where the paint (ADR-0143 P1d-1, `?look=farba`) stands among the passes, and what it is told, without a browser. */

let crowd: CityProps | null = null;
const crowdProps = (): CityProps => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL("../../app/public/city/crowd-props.glb", import.meta.url));
  return (crowd ??= parseCityProps(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer));
};
const PAINT_ONLY = { ...TODAY_LOOK, paint: true };
const FULL = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: false, figures: false };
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

describe("the hue of the shadows", () => {
  it("is of the light round the player, and turns with it from one district to the next", () => {
    const { chain, materials } = made(PAINT_ONLY);
    const tone = () => told(chain()[0]!).get("filmTone");
    for (const ambient of ["#433658", "#34405a", "#433658"]) {
      materials.setRig({ ...materials.currentRig, ambient });
      expect(tone()).toEqual([...filmShade(ambient)]);
    }
  });
});

describe("the film grain", () => {
  it("is half as strong on the paint, whose dabs it would break up, also after a glitch, and the player's own without it", () => {
    const grain = (look: RendererOptions["look"] | undefined) => {
      const { grading } = made(look).fx;
      const begun = grading.pipeline.grain.intensity;
      grading.glitch();
      grading.update(0.4);
      const glitched = grading.pipeline.grain.intensity;
      for (let i = 0; i < 40; i++) grading.update(0.1);
      return [begun, grading.pipeline.grain.intensity, glitched - begun > 5];
    };
    expect(grain(PAINT_ONLY)).toEqual([3, 3, true]);
    for (const look of [undefined, { ...FULL, paint: false }]) expect(grain(look)).toEqual([6, 6, true]);
  });
});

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

  it("stay under everything see-through: whatever blends its colour in leaves the target's alpha, in every mode of the engine", () => {
    const factors = (look: RendererOptions["look"] | undefined, mode: number, own?: readonly [number, number, number, number]) => {
      const { alphaState } = made(look).stage.engine as unknown as { alphaState: { _blendFunctionParameters: number[]; setAlphaMode: (mode: number, target: number) => void; setAlphaBlendFunctionParameters: (...f: number[]) => void } };
      alphaState.setAlphaMode(mode, 0);
      if (own) alphaState.setAlphaBlendFunctionParameters(...own);
      return alphaState._blendFunctionParameters.slice(0, 4);
    };
    // GL: SRC_ALPHA 770, ONE_MINUS_SRC_ALPHA 771. The steam and the smoke, a car's glass, the eyes' lights and lasers, the rain.
    expect(factors(undefined, Constants.ALPHA_COMBINE)).toEqual([770, 771, 1, 1]);
    for (const look of [PAINT_ONLY, FULL]) {
      expect(factors(look, Constants.ALPHA_COMBINE)).toEqual([770, 771, 0, 1]);
      expect(factors(look, Constants.ALPHA_PREMULTIPLIED)).toEqual([1, 771, 0, 1]);
      expect(factors(look, Constants.ALPHA_ADD)).toEqual([770, 1, 0, 1]);
      expect(factors(look, Constants.ALPHA_ONEONE)).toEqual([1, 1, 0, 1]);
      // The tubes under the cornices put theirs in at the bind, and those hold (MARK_BLEND).
      expect(factors(look, Constants.ALPHA_ONEONE_ONEZERO, [1, 1, 0, 771])).toEqual([1, 1, 0, 771]);
    }
    expect(factors({ ...FULL, ink: false, paint: false }, Constants.ALPHA_COMBINE)).toEqual([770, 771, 1, 1]);
  });

  it("are the weapon's own though it is drawn among the see-through, since its file has colours with an alpha", () => {
    const drawn = (look: RendererOptions["look"] | undefined, preset: "importedProp" | "importedCharacter", then?: number) => {
      const { materials, stage } = made(look);
      const { alphaMode } = materials.forImported("#ffffff", null, preset);
      const { alphaState } = stage.engine as unknown as { alphaState: { _blendFunctionParameters: number[]; setAlphaMode: (mode: number, target: number) => void } };
      for (const mode of [alphaMode, ...(then === undefined ? [] : [then])]) alphaState.setAlphaMode(mode, 0);
      return alphaState._blendFunctionParameters.slice(0, 4);
    };
    for (const look of [PAINT_ONLY, FULL]) {
      // GL: ONE 1, ZERO 0. All of it goes in, and what is drawn after it blends as ever.
      expect(drawn(look, "importedProp")).toEqual([1, 0, 1, 0]);
      expect(drawn(look, "importedProp", Constants.ALPHA_COMBINE)).toEqual([770, 771, 0, 1]);
      expect(drawn(look, "importedCharacter")).toEqual([770, 771, 0, 1]);
    }
    for (const look of [undefined, { ...FULL, ink: false, paint: false }]) expect(drawn(look, "importedProp")).toEqual([770, 771, 1, 1]);
  });

  it("are on the weapons, in a hand and in the player's view, however plain their preset", () => {
    const { materials } = made(PAINT_ONLY);
    const texture = RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, made(PAINT_ONLY).stage.scene);
    const defines = (m: ShaderMaterial) => m.options.defines;
    for (const m of [materials.forImported("#808080", null, "importedProp"), materials.forImported("#ffffff", texture, "importedProp")]) expect(defines(m)).toContain(UNPAINTED);
    expect(defines(materials.get("streetProp"))).not.toContain(UNPAINTED);
    for (const look of [undefined, { ...FULL, ink: false, paint: false }]) expect(defines(made(look).materials.forImported("#808080", null, "importedProp"))).not.toContain(UNPAINTED);
    const mark = (own: readonly string[]) => toonPixel({ defines: [PAINTED_INK, ...own] })[3];
    expect([mark([]), mark([UNPAINTED])]).toEqual([1, Number(PAINT_MARK.clean.toFixed(5))]);
  });

  it("are on the still people of the street furniture, sitting, standing and smoking, on a phone as well", () => {
    const clean = Number(PAINT_MARK.clean.toFixed(5));
    const mark = (vColor: readonly number[], defines: readonly string[] = [PAINTED_INK]) => toonPixel({ defines: ["VERTEXCOLOR", "DRESS_FLAGS", ...defines], with: { vColor } });
    for (const quality of ["high", "low"] as const) for (const pose of ["sit", "perch", "stand", "smoke"] as const) {
      const sink = new MeshSink();
      const f = { pose, body: "a", seat: 0.45, look: 6 } as const;
      expect(bakeFigure(sink, crowdProps(), { prop: "figure", x: 0, y: 0, z: 0, yaw: 0, shape: 0, scale: 1, variant: figureVariant(f) }, quality)).toBe(true);
      const colors = new Map(Array.from({ length: sink.vertexCount }, (_, i) => sink.colors.slice(4 * i, 4 * i + 4)).map((c) => [c.join(), c]));
      expect(colors.size).toBeGreaterThan(3);
      let embers = 0;
      for (const c of colors.values()) {
        // The ember glows, a light; the rest of the person is as clean as a character's outline.
        if (c[3] === 0) embers++;
        expect(mark(c)[3], `${pose} ${quality} ${c}`).toBe(c[3] === 0 ? INK_MARK.glow : clean);
        // The colour is the one a plain surface of the same paint has, in the player's game and in the dusk.
        if (c[3] !== 0) for (const defines of [[], ["DUSK"]]) expect(mark(c, defines).slice(0, 3)).toEqual(mark([...c.slice(0, 3), 1], defines).slice(0, 3));
      }
      expect(embers).toBe(pose === "smoke" ? 1 : 0);
    }
    // The furniture baked before it stays the world's: a bench is painted, the one who sits on it is not.
    const street = new MeshSink();
    street.box({ x: 0, y: 0.4, z: 0 }, 1, 0.1, 0.4, [0.5, 0.4, 0.3, DRESS_FLAG.solid]);
    const [bench, count] = [[...street.colors], street.vertexCount];
    expect(bakeFigure(street, crowdProps(), { prop: "figure", x: 0, y: 0, z: 0, yaw: 0, shape: 0, scale: 1, variant: figureVariant({ pose: "sit", body: "a", seat: 0.45, look: 6 }) }, "high")).toBe(true);
    expect(street.vertexCount).toBeGreaterThan(count);
    expect(street.colors.slice(0, 4 * count)).toEqual(bench);
    // On both sides of the flag: a door's paint in the dusk look and plain paint are the world's.
    for (const a of [1, 0.99, 0.95, 0.9]) expect(mark([0.5, 0.4, 0.3, a])[3], String(a)).toBe(1);
    for (const a of [0.958, 0.982]) expect(mark([0.5, 0.4, 0.3, a])[3], String(a)).toBe(clean);
  });
});

describe("the haze in the far ink", () => {
  it("is the haze as the paint shows it, made anew only as the light changes", () => {
    const { materials } = made(FULL);
    const { rig } = inkLightOf(materials)!;
    expect(rig().fogColor).toBe(filmedHex(materials.currentRig.fogColor, materials.currentRig.ambient));
    expect(rig()).toBe(rig());
    const last = rig();
    materials.setRig({ ...materials.currentRig, fogColor: "#406080" });
    expect(rig()).not.toBe(last);
    expect(rig().fogColor).toBe(filmedHex("#406080", materials.currentRig.ambient));
    // Without the paint nothing comes between the light and the ink.
    const plain = made({ ...FULL, paint: false }).materials;
    expect(inkLightOf(plain)!.rig()).toBe(plain.currentRig);
  });
});
