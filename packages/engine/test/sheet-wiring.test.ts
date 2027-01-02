import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { RawTexture, Scene } from "../src/babylon";
import { TODAY_LOOK } from "../src/npr/city-look";
import { NIGHT_RIG } from "../src/npr/lighting";
import { PAINTED_INK } from "../src/npr/painted-ink";
import { SHEET, SHEET_MAP, SHEET_SAMPLER, SHEET_TONES } from "../src/npr/sheet-tones";
import { ToonMaterials } from "../src/npr/toon-material";
import * as light from "../src/npr/toon-shader-light";
import { CrowdViews } from "../src/renderer/crowd-views";
import { nullRenderer } from "./fixtures/null-renderer";

/** Who hands the sheet shading on, and `?shading=dawne` (ADR-0142): the renderer to its materials, its shadow and its line, and what each quality keeps of its own. */

describe("the renderer", () => {
  /** What the screen's line is compiled with. */
  const lineOf = (sheetShading?: boolean): string => (nullRenderer({ sheetShading }).lineArt!.postProcess as unknown as { _effectWrapper: { options: { defines: string } } })._effectWrapper.options.defines;
  it("has the sheet's own hems in the screen's line only with the sheet, and never the shade or the ink its quality and look have not", () => {
    const [sheet, today] = [lineOf(), lineOf(false)];
    expect([sheet, today].map((d) => d.includes("#define SHEET_INK"))).toEqual([true, false]);
    for (const d of [sheet, today]) expect([d.includes("SHADED"), d.includes(PAINTED_INK)]).toEqual([false, false]);
  });

  it.each([["low", 1024, true], ["medium", 1024, false]] as const)("in %s has a shadow of %i and a street that mirrors itself only without a line", (quality, size, itself) => {
    const renderer = nullRenderer({}, { quality });
    expect(renderer.shadow.texture.getSize()).toEqual({ width: size, height: size });
    expect((renderer.materials as unknown as { mirrorsItself: boolean }).mirrorsItself).toBe(itself);
    expect(renderer.materials.sheet).toBe(true);
  });

  it("keeps the figures' shadow apart from the city's in the sheet, and the two in one map without it", () => {
    const apart = (sheetShading?: boolean) => (nullRenderer({ sheetShading }).shadow as unknown as { maps: { apart: boolean } }).maps.apart;
    expect([apart(), apart(true), apart(false)]).toEqual([true, true, false]);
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
  it("shade a figure's own surfaces by what they paint, and leave the city and every surface without the sheet alone", () => {
    const today = new ToonMaterials(scene, NIGHT_RIG, null, undefined, true, false);
    const shadeOf = (m: object) => (m as { _colors3: Record<string, { asArray(): number[] }> })._colors3.sheetShade?.asArray() ?? null;
    const own = (["skin", "heroineHair", "eyes", "umeJacket"] as const).map((p) => [shadeOf(sheet.get(p)), shadeOf(today.get(p))]);
    expect(own).toEqual([SHEET_TONES.skin, SHEET_TONES.hair, SHEET_TONES.eye, SHEET_TONES.cloth].map((t) => [[...t.shade], null]));
    for (const p of ["facade", "streetProp", "dressing"] as const) expect(sheet.get(p).options.defines).not.toContain(SHEET);
    // A file whose material says nothing of its tone has its preset's.
    expect(shadeOf(sheet.forImported("#ffffff", null, "heroineHair"))).toEqual([...SHEET_TONES.hair.shade]);
  });
  it("are written for the card with a point in every number of a light, and take eight lamps", () => {
    // A whole number is for a count or a place in a list alone: as a light's it does not compile.
    for (const line of Object.values(light).filter((v) => typeof v === "string" && v.includes(";")).flatMap((v) => (v as string).replace(/\/\*[^]*?\*\//g, "").split("\n"))) {
      const code = line.replace(/\/\/.*|^\s*#.*|\bint\b[^;]*;|\bi < \d+|\[[^\]]*\]/g, "");
      expect(code.match(/(?<![\w.]|e[-+])\d+(?![\w.])/), line).toBeNull();
    }
    expect(light.MAX_POINT_LIGHTS).toBe(8);
  });
});

describe("the second light in the sheet", () => {
  it("is looked for under a roof where the figure stands", () => {
    const m = new ToonMaterials(new Scene(new NullEngine()), NIGHT_RIG, null, { ...TODAY_LOOK, neons: true, figures: true }, true, true), asked: number[][] = [];
    m.neon.solids = (...box) => (asked.push(box), []);
    m.neon.figures!.follow({}, { x: -7, y: 0, z: 3 }, 0);
    expect(asked).toContainEqual([-7, 3, -7, 3]);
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
