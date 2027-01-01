import { type BaseTexture, Color3, type Texture } from "../babylon";
import { type SheetTone, toneOf } from "../npr/sheet-tones";
import type { Leggings } from "../npr/toon-material-factory";

/** What the game reads off a material of a character's file (split off `model-library.ts`, ADR-0142 C1). */
export interface SourceMaterial {
  readonly base: string;
  readonly texture: Texture | null;
  readonly alphaTest: boolean;
  readonly alphaBlend: boolean;
  readonly doubleSided: boolean;
  /** The file's pictures are brighter than their drawing (`CharacterModelSpec.film`). */
  readonly film?: boolean;
  /**
   * Inverted-hull ink. Off for the face (the hull shows through the eye sockets), for
   * blended layers and for double-sided cut-out cards like hair strands, whose hull would
   * be the whole quad; the line-art pass still inks their silhouettes.
   */
  readonly outline: boolean;
  /**
   * VRoid "EyeExtra" layers (star and heart eyes) are hidden by a blend shape; the toon
   * shader has no morph targets, so they are dropped instead.
   */
  readonly hidden: boolean;
  /**
   * False for the VRoid layers on the face (mouth, brows, lashes, eyes; materials `…_FACE` and `…_EYE`): thin sheets a few
   * millimetres over the face skin, whose shadow falls within the skin's own (ADR-0079 E3b, stage 2).
   */
  readonly castsShadow: boolean;
  /** Depth stacking of VRoid face layers over the face skin. */
  readonly layer: number;
  /** The garment slot a VRoid cloth material dresses ("Tops", "Bottoms"), for garment tints. */
  readonly garment: "torso" | "legs" | null;
  /**
   * What a VRoid material paints, for the model variants (ADR-0076): skin, hair, brows, and the
   * top (a one-piece dress too), trousers or skirt, and the tie or bow over the top. Null for the eyes, mouth, shoes and the rest.
   */
  readonly part: ModelPart | null;
  /** The VRoid base the material belongs to ("F00", "M00"), from its name; null for other files. */
  readonly family: string | null;
  /**
   * The VRoid cut of the material, base and garment number ("M00_001", "M00_006"), from its name:
   * cloth of one cut shares its UV layout, of another not (ADR-0076 stage 3). Null for other files.
   */
  readonly cut: string | null;
  /** The cloth that closes a one-piece's cut-out panels (`mori.vrm`'s shoulders and thighs), or null. */
  readonly lining: string | null;
  /** The same cloth on the legs of that file's skin, over its stockings; null for the rest. */
  readonly leggings: Leggings | null;
  /** What it paints, for the shades of the sheet shading (ADR-0142); null when its name says nothing (shaded as cloth). */
  readonly tone: SheetTone | null;
  /** The shade painted for it, the red channel of the file's occlusion map (ADR-0142 decision 6); null for none. */
  readonly shade: Texture | null;
}

/** The deep navy of `mori.vrm`'s own panels, for the ones the file cuts out of the dress. */
export const ONE_PIECE_LINING = "#101a3c";

export type ModelPart = "skin" | "hair" | "brow" | "torso" | "legs" | "tie";

const partOf = (name: string): ModelPart | null =>
  /_SKIN\b/.test(name) ? "skin" : /_HAIR(\b|_)/.test(name) ? "hair" : /facebrow/i.test(name) ? "brow" : /tops|onepi/i.test(name) ? "torso" : /bottoms/i.test(name) ? "legs" : /_accessory/i.test(name) ? "tie" : null;

const FACE_LAYERS: readonly [RegExp, number][] = [
  [/eyehighlight/i, 4],
  [/eyeiris/i, 3],
  [/eyeline|eyelash|brow/i, 2],
  [/eyewhite/i, 1],
];

/** Base colour, texture and cut-out flags of a glTF material (PBR metallic-roughness or unlit). */
export const readSourceMaterial = (material: unknown): SourceMaterial => {
  const m = material as {
    name?: string;
    albedoColor?: Color3;
    diffuseColor?: Color3;
    albedoTexture?: BaseTexture | null;
    diffuseTexture?: BaseTexture | null;
    ambientTexture?: BaseTexture | null;
    transparencyMode?: number | null;
    backFaceCulling?: boolean;
  } | null;
  const color = m?.albedoColor ?? m?.diffuseColor ?? Color3.White();
  const texture = (m?.albedoTexture ?? m?.diffuseTexture ?? null) as Texture | null;
  const mode = m?.transparencyMode ?? 0;
  return {
    base: color.toHexString(),
    texture,
    alphaTest: mode >= 1,
    // Back hair is BLEND in VRoid too, but it is a solid shell: keep it cut out and sorted as opaque.
    alphaBlend: mode >= 2 && !/hair/i.test(m?.name ?? ""),
    doubleSided: m?.backFaceCulling === false,
    hidden: /eyeextra/i.test(m?.name ?? ""),
    castsShadow: !/_(FACE|EYE)$/.test(m?.name ?? ""),
    layer: FACE_LAYERS.find(([re]) => re.test(m?.name ?? ""))?.[1] ?? 0,
    outline: mode < 2 && m?.backFaceCulling !== false && !/face|eye|mouth|lash|brow|highlight/i.test(m?.name ?? ""),
    garment: /tops/i.test(m?.name ?? "") ? "torso" : /bottoms/i.test(m?.name ?? "") ? "legs" : null,
    part: partOf(m?.name ?? ""),
    family: /^([FM]\d\d)_/.exec(m?.name ?? "")?.[1] ?? null,
    cut: /^([FM]\d\d_\d{3})_/.exec(m?.name ?? "")?.[1] ?? null,
    lining: mode >= 1 && /onepi/i.test(m?.name ?? "") ? ONE_PIECE_LINING : null,
    leggings: null,
    tone: toneOf(m?.name ?? ""),
    shade: (m?.ambientTexture ?? null) as Texture | null,
  };
};
