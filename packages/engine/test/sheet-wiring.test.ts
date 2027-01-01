import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { RawTexture, Scene } from "../src/babylon";
import { NIGHT_RIG } from "../src/npr/lighting";
import { PAINTED_INK } from "../src/npr/painted-ink";
import { SHEET_MAP, SHEET_SAMPLER } from "../src/npr/sheet-tones";
import { ToonMaterials } from "../src/npr/toon-material";
import { MAX_POINT_LIGHTS, SHEET_GLSL } from "../src/npr/toon-shader-light";
import { CrowdViews } from "../src/renderer/crowd-views";
import { nullRenderer } from "./fixtures/null-renderer";

/** Who hands `?shading=sheet` on (ADR-0142): the renderer to its materials, its shadow and its line, and what each quality keeps of its own. */

describe("the renderer", () => {
  /** What the screen's line is compiled with. */
  const lineOf = (shading?: "sheet"): string => (nullRenderer({ shading }).lineArt!.postProcess as unknown as { _effectWrapper: { options: { defines: string } } })._effectWrapper.options.defines;
  it("has the sheet's own hems in the screen's line only with the sheet, and never the shade or the ink its quality and look have not", () => {
    const [sheet, today] = [lineOf("sheet"), lineOf()];
    expect([sheet, today].map((d) => d.includes("#define SHEET_INK"))).toEqual([true, false]);
    for (const d of [sheet, today]) expect([d.includes("SHADED"), d.includes(PAINTED_INK)]).toEqual([false, false]);
  });

  it.each([["low", 1024, true], ["medium", 1024, false]] as const)("in %s has a shadow of %i and a street that mirrors itself only without a line", (quality, size, itself) => {
    const renderer = nullRenderer({ shading: "sheet" }, { quality });
    expect(renderer.shadow.texture.getSize()).toEqual({ width: size, height: size });
    expect((renderer.materials as unknown as { mirrorsItself: boolean }).mirrorsItself).toBe(itself);
    expect(renderer.materials.sheet).toBe(true);
  });
});

describe("the materials of the sheet", () => {
  const scene = new Scene(new NullEngine());
  const sheet = new ToonMaterials(scene, NIGHT_RIG, null, undefined, true, true);
  const texture = () => RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene);
  it("read a painted shade only where the file has a picture to lay it on", () => {
    const [bare, painted] = [null, texture()].map((t) => sheet.forImported("#ffffff", t, "importedCharacter", { tone: "face", shade: texture() }).options);
    expect([bare!, painted!].map((o) => [o.defines.includes(SHEET_MAP), o.samplers.includes(SHEET_SAMPLER)])).toEqual([[false, false], [true, true]]);
  });
  it("are written for the card with a point in every number of a colour, and take eight lamps", () => {
    for (const [colour] of SHEET_GLSL.matchAll(/vec3\([\d., ]+\)/g)) for (const n of colour.slice(5, -1).split(",")) expect(n, colour).toContain(".");
    expect(MAX_POINT_LIGHTS).toBe(8);
  });
});

describe("the crowd of the sheet", () => {
  it("has each resident's own look", () => {
    const scene = new Scene(new NullEngine());
    const shape = (look: number) => {
      const crowd = new CrowdViews({ scene, materials: new ToonMaterials(scene, NIGHT_RIG, null, undefined, true, true), eye: () => ({ x: 0, z: 0 }), drawDistance: 30, lift: () => 0 });
      crowd.spawn(1, { kind: "crowd", look, umbrella: false }, { position: { x: 1, y: 0, z: 1 }, yaw: 0, pitch: 0, speed: 0 });
      crowd.update(0.016);
      return [...crowd.meshOrNull!.getVerticesData("color")!];
    };
    expect(shape(11)).toEqual(shape(11));
    expect(shape(11)).not.toEqual(shape(12));
  });
});
