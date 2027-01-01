import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { Effect } from "@babylonjs/core/Materials/effect";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { EntityId } from "@seki/core";
import { describe, expect, it } from "vitest";
import { RawTexture } from "../src/babylon";
import { TODAY_LOOK, shownLook } from "../src/npr/city-look";
import type { LineArt } from "../src/npr/line-art";
import { DUSK } from "../src/npr/dusk-look";
import { NIGHT_RIG } from "../src/npr/lighting";
import { PAINTED_INK, PAINTED_INK_UNIFORMS } from "../src/npr/painted-ink";
import { PANES } from "../src/npr/toon-panes";
import { ROOMS } from "../src/npr/toon-rooms";
import type { BabylonRenderer, RendererOptions } from "../src/renderer/babylon-renderer";
import { MapLook } from "../src/renderer/mapcity/map-look";
import { MOONLIT } from "../src/renderer/mapcity/skyline-shader";
import type { Stage } from "../src/renderer/stage";
import { PAINT_SAMPLER } from "../src/npr/wall-paint";
import { WEAR_SAMPLER, WORN, WORN_LITE } from "../src/npr/wall-wear";
import { nullRenderer } from "./fixtures/null-renderer";
import { preprocess } from "./glsl-functions";

/** How the trial look of the city (ADR-0143, `?look=`) gets from the renderer's options to its programs, without a browser. */

const FULL = { ink: true, rooms: true, towers: true, facades: true, dusk: true, paint: true, neons: true, wet: true, figures: true };
type Quality = NonNullable<Stage["options"]["quality"]>;
const definesOf = (m: ShaderMaterial): readonly string[] => m.options.defines;
/** What the renderer made of the look: the defines of each program it draws the city with. */
const made = (look: RendererOptions["look"], quality: Quality = "medium") => {
  const r = nullRenderer(look ? { look } : {}, { quality });
  const { materials, lineArt, stage } = r as unknown as { materials: BabylonRenderer["materials"]; lineArt: LineArt | null; stage: Stage };
  const of = (preset: Parameters<typeof materials.get>[0]) => definesOf(materials.get(preset));
  const cityKit = definesOf(materials.forCityKit(RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, stage.scene)));
  // The map's look as `MapCity` makes it, with the materials of this renderer.
  const map = new MapLook({ scene: stage.scene, materials, quality });
  const skyline = stage.scene.getMaterialByName("map-skyline") as ShaderMaterial;
  return {
    map, materials, skyline,
    facade: of("facade"), ground: of("mapGround"), dressing: of("dressing"), figure: definesOf(materials.forImported("#ffffff", null)),
    towers: definesOf(skyline), signs: definesOf(map.signs.material), cityKit, lineArt,
  };
};

describe("the trial look on its way to the programs", () => {
  it("compiles the ink into the facades, the ground, the dressing and the characters, the rooms into the facades alone", () => {
    const m = made(FULL);
    for (const program of [m.facade, m.ground, m.dressing, m.figure, m.cityKit, m.signs]) expect(program).toContain(PAINTED_INK);
    expect(m.facade).toContain(ROOMS);
    for (const program of [m.ground, m.dressing, m.figure, m.cityKit]) expect(program).not.toContain(ROOMS);
    expect(m.towers).toContain(MOONLIT);
  });

  it("marks the letters of the signs on a phone too, where the ink is off and the brush alone would go over them", () => {
    const m = made(FULL, "low");
    expect([m.materials.cityLook.ink, m.materials.cityLook.paint]).toEqual([false, true]);
    expect(m.signs).toContain(PAINTED_INK);
    expect(made({ ...FULL, paint: false }, "low").signs).not.toContain(PAINTED_INK);
  });

  it("leaves the player's game without a word of it", () => {
    const m = made(undefined);
    for (const program of [m.facade, m.ground, m.dressing, m.figure, m.towers, m.cityKit, m.signs]) for (const word of [PAINTED_INK, ROOMS, MOONLIT, DUSK, PANES]) expect(program).not.toContain(word);
    expect(m.materials.cityLook).toEqual(TODAY_LOOK);
  });

  it.each([["ink", PAINTED_INK], ["rooms", ROOMS], ["towers", MOONLIT], ["dusk", DUSK]] as const)("compiles %s on its own", (part, word) => {
    const m = made({ ...TODAY_LOOK, [part]: true });
    const all = [m.facade, m.towers].flat();
    expect(all).toContain(word);
    for (const other of [PAINTED_INK, ROOMS, MOONLIT, DUSK].filter((w) => w !== word)) expect(all).not.toContain(other);
  });

  it("hands the fronts of 2077 on to the cells and compiles the panes of the superstructures over them (P3b-2) into the facades alone, on a phone too", () => {
    const m = made({ ...TODAY_LOOK, facades: true });
    expect(m.materials.cityLook.facades).toBe(true);
    for (const quality of ["low", "medium", "high"] as const) expect(made({ ...TODAY_LOOK, facades: true }, quality).facade, quality).toContain(PANES);
    for (const program of [m.ground, m.dressing, m.figure, m.towers, m.cityKit, m.signs]) expect(program).not.toContain(PANES);
    for (const program of [m.facade, m.ground, m.dressing, m.figure, m.towers]) for (const word of [PAINTED_INK, ROOMS, MOONLIT]) expect(program).not.toContain(word);
  });

  it("compiles the wear of the fronts of 2077 (P3a-3) into the facades alone, the plain one on a phone, with its patterns", () => {
    const LOOK = { ...TODAY_LOOK, facades: true };
    const textures = (m: ShaderMaterial) => (m as unknown as { _textures: Record<string, RawTexture> })._textures;
    for (const [quality, lite, size] of [["low", true, 256], ["medium", false, 512], ["high", false, 512]] as const) {
      const m = made(LOOK, quality);
      expect([m.facade.includes(WORN), m.facade.includes(WORN_LITE)], quality).toEqual([true, lite]);
      for (const program of [m.ground, m.dressing, m.figure, m.towers, m.cityKit, m.signs]) expect(program).not.toContain(WORN);
      const own = textures(m.materials.get("facade"));
      const wear = own[WEAR_SAMPLER]!;
      expect([wear.getSize().width, wear.wrapU, wear.wrapV, wear.anisotropicFilteringLevel], quality).toEqual([size, 1, 1, 4]);
      // The strokes are in the paint's texture, which comes along without the paint.
      expect(own[PAINT_SAMPLER]!.getSize().width, quality).toBe(256);
      // Both with their mipmaps: without them the patterns flicker from afar.
      expect([wear, own[PAINT_SAMPLER]!].map((t) => t.getInternalTexture()!.generateMipMaps), quality).toEqual([true, true]);
      expect(textures(m.materials.get("mapGround"))[WEAR_SAMPLER]).toBeUndefined();
      expect(textures(m.materials.get("mapGround"))[PAINT_SAMPLER]).toBeUndefined();
    }
    const today = made(undefined);
    expect(today.facade).not.toContain(WORN);
    expect([textures(today.materials.get("facade"))[WEAR_SAMPLER], textures(today.materials.get("facade"))[PAINT_SAMPLER]]).toEqual([undefined, undefined]);
  });

  it("compiles the dusk into all the city is drawn with, on Low too: it is no pass of its own (P1b)", () => {
    for (const quality of ["low", "medium"] as const) {
      const m = made({ ...TODAY_LOOK, dusk: true }, quality);
      for (const program of [m.facade, m.ground, m.dressing, m.figure, m.towers, m.cityKit, m.signs]) expect(program, quality).toContain(DUSK);
      expect(m.lineArt === null).toBe(made(undefined, quality).lineArt === null);
    }
  });

  it("burns the signs brighter by night alone", () => {
    const m = made({ ...TODAY_LOOK, dusk: true });
    const gain = () => (m.map.signs.material as unknown as { _floats: Record<string, number> })._floats["neonGain"]!;
    const at = (daylight: number, indoors: number) => {
      m.materials.dusk.setLook(daylight, indoors);
      m.materials.dusk.applyNeon(m.map.signs.material);
      return gain();
    };
    expect(at(0, 0)).toBeGreaterThan(1.25);
    expect(at(0, 0)).toBeLessThan(1.8);
    expect([at(1, 0), at(0, 1)]).toEqual([1, 1]);
  });

  it("marks no alpha for an ink pass that is not there: Low has the rooms and the towers, without the ink", () => {
    const low = made({ ...FULL, paint: false }, "low");
    expect(low.lineArt).toBeNull();
    for (const program of [low.facade, low.ground, low.dressing, low.figure, low.cityKit, low.signs]) expect(program).not.toContain(PAINTED_INK);
    expect(low.facade).toContain(ROOMS);
    expect(made(FULL, "medium").lineArt).not.toBeNull();
    expect(shownLook(FULL, false)).toEqual({ ...FULL, ink: false });
    expect(shownLook(FULL, true)).toEqual(FULL);
    expect(shownLook(undefined, true)).toBe(TODAY_LOOK);
  });

  // The materials mark their alpha for the ink; a pass without it would leave the marks in the picture.
  it.each(["medium", "high"] as const)("draws the ink in the line art's own pass at %s, and keeps it as the player switches the contact shade", (quality) => {
    // Medium builds no contact shade; with one, the pass is compiled anew each time it goes off and on.
    const [inked, todays] = [made(FULL, quality).lineArt!, made(undefined, quality).lineArt!];
    expect(inked.hasContactShade).toBe(quality === "high");
    // What the pass was made with, and after a change of the setting what it was compiled with last.
    const compiled = (art: LineArt): string => {
      const p = art.postProcess as unknown as { _postProcessDefines?: string | null; _effectWrapper: { options: { defines: string } } };
      return p._postProcessDefines ?? p._effectWrapper.options.defines;
    };
    const word = new RegExp(`^#define ${PAINTED_INK}$`, "m");
    for (const on of quality === "high" ? [true, false, true] : [false]) {
      for (const art of [inked, todays]) art.setContactShade(on);
      expect(compiled(inked)).toMatch(word);
      expect(compiled(todays)).not.toMatch(word);
      for (const art of [inked, todays]) expect(/^#define SHADED$/m.test(compiled(art))).toBe(on);
    }
  });

  it("tells a neon sign that comes into the game that it is a light, with the ink on", () => {
    const sign = (look: RendererOptions["look"]) => {
      const r = nullRenderer(look ? { look } : {});
      r.spawn(7 as EntityId, { kind: "neon", size: { x: 2, y: 1, z: 0.1 }, color: "#ffb000", facing: "z-" }, { position: { x: 0, y: 3, z: 0 }, yaw: 0, pitch: 0, speed: 0 });
      const { stage } = r as unknown as { stage: Stage };
      return stage.scene.getMaterialByName("e7-mat")!.pluginManager?.getPlugin("LightMark") ?? null;
    };
    expect(sign(FULL)).not.toBeNull();
    expect(sign(undefined)).toBeNull();
    expect(sign({ ...FULL, ink: false, paint: false })).toBeNull();
    // The brush goes by the same mark.
    expect(sign({ ...TODAY_LOOK, paint: true })).not.toBeNull();
  });

  it("sets the ink's uniforms each time the pass is drawn, and none of them in the player's game", () => {
    const set = (look: RendererOptions["look"]) => {
      const names = new Set<string>();
      const effect = new Proxy({}, { get: () => (name: string) => names.add(name) }) as Effect;
      const { lineArt } = made(look);
      lineArt!.postProcess.onApplyObservable.notifyObservers(effect);
      return names;
    };
    const [inked, todays] = [set(FULL), set(undefined)];
    for (const name of PAINTED_INK_UNIFORMS) expect([inked.has(name), todays.has(name)], name).toEqual([true, false]);
    expect(todays.has("inkColor")).toBe(true);
  });

  it("works out a tower's haze and height at its corners: the fragment has nothing else to take them from", () => {
    const vertex = (look: RendererOptions["look"]) => (made(look).skyline as unknown as { _shaderPath: { vertexSource: string } })._shaderPath.vertexSource;
    const main = (defines: readonly string[]) => preprocess(vertex(FULL), defines).split("void main(void)")[1]!;
    expect(vertex(FULL)).toBe(vertex(undefined));
    expect(main([MOONLIT])).toMatch(/^\s*moonlit\(position, uv2\.y\);$/m);
    expect(main([])).not.toMatch(/moonlit/);
  });

  it("hands the towers the rig's own light: its direction and colour", () => {
    const m = made(FULL);
    m.map.update(0.016, false);
    const { _vectors3, _colors3 } = m.skyline as unknown as { _vectors3: Record<string, Vector3>; _colors3: Record<string, { toHexString(): string }> };
    const { x, y, z } = _vectors3["moonDir"]!;
    expect({ x, y, z }).toEqual({ x: NIGHT_RIG.sunDir.x, y: NIGHT_RIG.sunDir.y, z: NIGHT_RIG.sunDir.z });
    expect(_colors3["moonColor"]!.toHexString().toLowerCase()).toBe(NIGHT_RIG.sunColor);
    expect(_colors3["cityGlow"]).toBeDefined();
  });
});
