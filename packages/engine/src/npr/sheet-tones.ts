/*
 * The sheet shading of the characters (ADR-0142, the default; `?shading=dawne` gives the one from before): flat patches of light and shade as on an animator's character
 * sheet, each kind of surface with shades of its own. Data only; the light stands in `toon-shader-light.ts`.
 */

/** The define of the characters' programs drawn this way. */
export const SHEET = "SHEET";
/** The file brings a map of its own shades (the red channel of its occlusion map). */
export const SHEET_MAP = "SHEET_MAP";
/** The mesh has its colours on the vertices, skin and cloth on one material: the tone is told from the colour. */
export const SHEET_VERTEX_TONE = "SHEET_VERTEX_TONE";
/** The vertex alpha of hair on such a mesh: whatever else reads it takes over 0.75 for plain paint. */
export const CROWD_HAIR = 0.9;

export const SHEET_UNIFORMS = ["sheetLight", "sheetShade", "sheetDeep", "sheetEdge", "sheetGamma", "sheetFilm", "sheetKind"] as const;
export const SHEET_SAMPLER = "sheetSampler";

type Rgb = readonly [number, number, number];

/**
 * A file of the character generator painted for today's shading (`film` in `tools/blender/characters/paint.py`, its two tables): brighter and greyer than its drawing,
 * as that shading darkens a colour and pulls its channels apart. The sheet shading does neither: it takes the drawing's hue back whole, its darkness by a power
 * (`keep`: the share of the file's brightness), and leaves what is bright (`bright`, from, to: skin and white), which the curve hardly changes.
 */
export const SHEET_FILM = {
  file: [0, 40, 80, 120, 160, 200, 220],
  drawn: [[0, 7, 28, 67, 125, 206, 255], [0, 8, 29, 69, 130, 214, 255], [0, 9, 35, 82, 153, 254, 256]],
  keep: 0.5,
  bright: [0.62, 0.78],
} as const;

/** What a tone multiplies the paint by: in the light, in the shade and in the deepest shade; `edge`: how much of the light from behind it takes; `kind`: 1 on skin and -1 on an eye, and how much a dark paint is lifted (-1 on a face, which takes the signs' light in a shape of its own). */
export interface SheetPaint {
  readonly light: Rgb;
  readonly shade: Rgb;
  readonly deep: Rgb;
  readonly edge: number;
  readonly kind: readonly [number, number];
}

const SKIN = { light: [1.1, 1, 1.01], shade: [0.86, 0.72, 0.71], deep: [0.7, 0.53, 0.54], edge: 1, kind: [1, 0] } as const satisfies SheetPaint;
const EYE = { light: [1, 1, 1], shade: [0.85, 0.83, 0.89], deep: [0.75, 0.74, 0.8], edge: 0, kind: [-1, 0] } as const satisfies SheetPaint;

/** The shades by what a material paints: a warm red under skin, a cool blue under cloth, a dim violet in the hair, hardly any on an eye. */
export const SHEET_TONES = {
  skin: SKIN,
  /** A face: the skin's own shades. */
  face: { ...SKIN, kind: [1, -1] },
  /** Between the lips: the line they close in, over a third as bright as the skin. */
  mouth: { light: [0.6, 0.48, 0.48], shade: [0.54, 0.42, 0.43], deep: [0.5, 0.4, 0.4], edge: 0, kind: [-1, 0] },
  cloth: { light: [1, 1, 1], shade: [0.55, 0.58, 0.72], deep: [0.36, 0.39, 0.53], edge: 1, kind: [0, 0.04] },
  hair: { light: [1.03, 1, 0.97], shade: [0.55, 0.53, 0.67], deep: [0.38, 0.38, 0.52], edge: 1, kind: [0, 0] },
  eye: EYE,
  /** What is worn before the eyes: an eye's shades, and a frame that stays a line from afar (`outline.ts`). */
  glass: EYE,
} as const satisfies Record<string, SheetPaint>;

export type SheetTone = keyof typeof SHEET_TONES;

/** The shade on a file painted for today's shading (`SHEET_FILM`), whose hair came out bluer and whose jacket darker and more violet than in its drawing. */
const FILM_SHADES: Readonly<Partial<Record<SheetTone, Rgb>>> = { hair: [0.55, 0.51, 0.61], cloth: [0.61, 0.65, 0.72] };
/** What a surface's paint is multiplied by; `film`: its file is such a one. */
export const sheetPaint = (tone: SheetTone, film = false): SheetPaint => {
  const paint: SheetPaint = SHEET_TONES[tone], shade = film ? FILM_SHADES[tone] : undefined;
  return shade ? { ...paint, shade } : paint;
};

const NAMED: readonly (readonly [RegExp, SheetTone])[] = [
  [/facemouth/i, "mouth"],
  [/_HAIR(\b|_)|facebrow|eyelash|eyeline/i, "hair"],
  [/_Eye_|szklo|glass|lens/i, "glass"],
  [/_EYE\b|_FACE\b/i, "eye"],
  [/_CLOTH\b/i, "cloth"],
];

/** The tone of a material of a character's file by its name (VRoid's, and the generator's after it); null for a name that says nothing. */
export const toneOf = (name: string): SheetTone | null =>
  /_SKIN\b/.test(name)
    ? /_face_/i.test(name) ? "face" : "skin"
    : (NAMED.find(([re]) => re.test(name))?.[1] ?? null);

/** The tone of a preset's own surfaces (the procedural figures), where it is not cloth. */
const PRESET_TONES: Readonly<Record<string, SheetTone>> = {
  skin: "skin", fixerSkin: "skin", lips: "skin", eyes: "eye",
  heroineHair: "hair", umeHair: "hair", sekiHair: "hair", moriHair: "hair",
};
export const presetTone = (preset: string): SheetTone => PRESET_TONES[preset] ?? "cloth";

/** What is hung on a figure is cloth whatever the material it borrows is called (Mori's apron lies in the atlas of his glass eye). */
export const isWorn = (preset: string): boolean => preset === "importedApron" || preset === "importedCoat";

/** Figures with their colours on the vertices. */
export const vertexToned = (preset: string): boolean => preset === "crowd" || preset === "charVertexColor" || preset === "charVertexColorFlat";
