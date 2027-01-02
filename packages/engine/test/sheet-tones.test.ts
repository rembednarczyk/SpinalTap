import { describe, expect, it } from "vitest";
import { SHEET_TONES, isWorn, presetTone, sheetPaint, toneOf, vertexToned } from "../src/npr/sheet-tones";
import { readModelFile } from "./game-models";

/** What each surface of a character paints on the sheet shading (ADR-0142 C1, `?shading=sheet`). */

/** The names of the materials a model's file draws with. */
const materials = (file: string): string[] => {
  const bytes = readModelFile(file), long = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + long))) as { materials: { name: string }[]; meshes: { primitives: { material?: number }[] }[] };
  return [...new Set(json.meshes.flatMap((m) => m.primitives.map((p) => p.material)))].map((i) => json.materials[i ?? -1]?.name ?? "");
};

describe("the tone of a material", () => {
  it.each(["base-female.vrm", "civilian.vrm", "ganger.vrm", "kaito.vrm", "kurosawa.vrm", "mori.vrm", "ripperdoc.vrm", "seki.vrm"])("is told by the name for every one of %s, skin, hair and cloth among them", (file) => {
    const names = materials(file);
    expect(names.filter((n) => toneOf(n) === null)).toEqual([]);
    const tones = new Set(names.map((n) => toneOf(n)!.replace("face", "skin")));
    expect([...tones]).toEqual(expect.arrayContaining(["skin", "hair", "cloth"]));
  });

  it("goes by what the name says, and is null for a name that says nothing", () => {
    const of = (...names: string[]) => names.map(toneOf);
    expect(of("F00_000_00_Face_00_SKIN", "F00_001_01_Body_00_SKIN")).toEqual(["face", "skin"]);
    expect(of("F00_000_00_FaceMouth_00_FACE", "F00_000_00_FaceBrow_00_FACE", "F00_000_00_FaceEyelash_00_FACE", "F00_000_00_FaceEyeline_00_FACE")).toEqual(["mouth", "hair", "hair", "hair"]);
    expect(of("F00_000_Hair_00_HAIR_01", "F00_000_HairBack_00_HAIR", "F00_000_00_EyeIris_00_EYE", "F00_000_00_EyeWhite_00_EYE")).toEqual(["hair", "hair", "eye", "eye"]);
    expect(of("F00_B_Eye_Mech", "okulary_szklo", "F00_001_01_Tops_01_CLOTH", "Material.001")).toEqual(["glass", "glass", "cloth", null]);
  });

  it("is a preset's own on the figures of ours: skin, hair and eyes named, cloth for the rest", () => {
    expect(["skin", "fixerSkin", "lips", "eyes", "sekiHair", "moriHair", "umeHair", "heroineHair", "importedCharacter"].map(presetTone)).toEqual(["skin", "skin", "skin", "eye", "hair", "hair", "hair", "hair", "cloth"]);
    expect(["importedApron", "importedCoat", "importedCharacter"].map(isWorn)).toEqual([true, true, false]);
    expect(["crowd", "charVertexColor", "charVertexColorFlat", "importedCharacter"].map(vertexToned)).toEqual([true, true, true, false]);
  });
});

describe("the shades of a tone", () => {
  it("are darker than the light and the deepest the darkest, warm under skin and cool under cloth", () => {
    for (const { light, shade, deep } of Object.values(SHEET_TONES)) for (const c of [0, 1, 2] as const) expect([light[c] > shade[c], shade[c] >= deep[c]]).toEqual([true, true]);
    const [skin, cloth] = [SHEET_TONES.skin.shade, SHEET_TONES.cloth.shade];
    expect([skin[0] > skin[2], cloth[2] > cloth[0]]).toEqual([true, true]);
  });

  it("on a file painted for today's shading leave the hair less blue and the jacket lighter, and every other tone as it is", () => {
    const [hair, cloth] = [sheetPaint("hair", true), sheetPaint("cloth", true)];
    expect(hair.shade[2]).toBeLessThan(SHEET_TONES.hair.shade[2]);
    expect([cloth.shade[0] > SHEET_TONES.cloth.shade[0], cloth.shade[1] > SHEET_TONES.cloth.shade[1], cloth.shade[2]]).toEqual([true, true, SHEET_TONES.cloth.shade[2]]);
    expect([hair.light, cloth.deep]).toEqual([SHEET_TONES.hair.light, SHEET_TONES.cloth.deep]);
    for (const tone of ["skin", "face", "mouth", "eye", "glass"] as const) expect(sheetPaint(tone, true)).toBe(SHEET_TONES[tone]);
    for (const tone of ["hair", "cloth"] as const) expect(sheetPaint(tone)).toBe(SHEET_TONES[tone]);
  });
});
