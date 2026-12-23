import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { describe, expect, it } from "vitest";
import { TODAY_LOOK, shownLook } from "../src/npr/city-look";
import { NIGHT_RIG } from "../src/npr/lighting";
import { PAINTED_INK } from "../src/npr/painted-ink";
import { ROOMS } from "../src/npr/toon-rooms";
import type { BabylonRenderer, RendererOptions } from "../src/renderer/babylon-renderer";
import { MapLook } from "../src/renderer/mapcity/map-look";
import { MOONLIT } from "../src/renderer/mapcity/skyline-shader";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";

/** How the trial look of the city (ADR-0143, `?look=`) gets from the renderer's options to its programs, without a browser. */

const FULL = { ink: true, rooms: true, towers: true, facades: true };
type Quality = NonNullable<Stage["options"]["quality"]>;
const definesOf = (m: ShaderMaterial): readonly string[] => m.options.defines;
/** What the renderer made of the look: the defines of each program it draws the city with. */
const made = (look: RendererOptions["look"], quality: Quality = "medium") => {
  const r = nullRenderer(look ? { look } : {}, { quality });
  const { materials, lineArt, stage } = r as unknown as { materials: BabylonRenderer["materials"]; lineArt: { postProcess: { _postProcessDefines?: string | null } } | null; stage: Stage };
  const of = (preset: Parameters<typeof materials.get>[0]) => definesOf(materials.get(preset));
  // The map's look as `MapCity` makes it, with the materials of this renderer.
  const map = new MapLook({ scene: stage.scene, materials, quality });
  const skyline = stage.scene.getMaterialByName("map-skyline") as ShaderMaterial;
  return {
    map, materials, skyline,
    facade: of("facade"), ground: of("mapGround"), dressing: of("dressing"), figure: definesOf(materials.forImported("#ffffff", null)),
    towers: definesOf(skyline), lineArt,
  };
};

describe("the trial look on its way to the programs", () => {
  it("compiles the ink into the facades, the ground, the dressing and the characters, the rooms into the facades alone", () => {
    const m = made(FULL);
    for (const program of [m.facade, m.ground, m.dressing, m.figure]) expect(program).toContain(PAINTED_INK);
    expect(m.facade).toContain(ROOMS);
    for (const program of [m.ground, m.dressing, m.figure]) expect(program).not.toContain(ROOMS);
    expect(m.towers).toContain(MOONLIT);
  });

  it("leaves the player's game without a word of it", () => {
    const m = made(undefined);
    for (const program of [m.facade, m.ground, m.dressing, m.figure, m.towers]) for (const word of [PAINTED_INK, ROOMS, MOONLIT]) expect(program).not.toContain(word);
    expect(m.materials.cityLook).toEqual(TODAY_LOOK);
  });

  it.each([["ink", PAINTED_INK], ["rooms", ROOMS], ["towers", MOONLIT]] as const)("compiles %s on its own", (part, word) => {
    const m = made({ ...TODAY_LOOK, [part]: true });
    const all = [m.facade, m.towers].flat();
    expect(all).toContain(word);
    for (const other of [PAINTED_INK, ROOMS, MOONLIT].filter((w) => w !== word)) expect(all).not.toContain(other);
  });

  it("hands the fronts of 2077 on to the cells and compiles nothing for them: they are geometry (P3a-1)", () => {
    const m = made({ ...TODAY_LOOK, facades: true });
    expect(m.materials.cityLook.facades).toBe(true);
    for (const program of [m.facade, m.ground, m.dressing, m.figure, m.towers]) for (const word of [PAINTED_INK, ROOMS, MOONLIT]) expect(program).not.toContain(word);
  });

  it("marks no alpha for an ink pass that is not there: Low has the rooms and the towers, without the ink", () => {
    const low = made(FULL, "low");
    expect(low.lineArt).toBeNull();
    for (const program of [low.facade, low.ground, low.dressing, low.figure]) expect(program).not.toContain(PAINTED_INK);
    expect(low.facade).toContain(ROOMS);
    expect(made(FULL, "medium").lineArt).not.toBeNull();
    expect(shownLook(FULL, false)).toEqual({ ...FULL, ink: false });
    expect(shownLook(FULL, true)).toEqual(FULL);
    expect(shownLook(undefined, true)).toBe(TODAY_LOOK);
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
