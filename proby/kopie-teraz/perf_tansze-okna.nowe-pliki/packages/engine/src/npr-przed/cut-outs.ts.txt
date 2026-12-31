import type { BaseTexture } from "../babylon";

/**
 * The edge of a hole in a character's cut-out texture (glTF MASK): a texel with less alpha is none.
 * One for the toon pass, the moon's shadow and the geometry buffer of the line art (G-493); it is
 * the `alphaCutoff` every character file names.
 */
export const CUT_EDGE = 0.5;

const solid = new WeakSet<BaseTexture>();

/** A texture known to be opaque throughout: its materials are drawn whole, though the file calls them cut out. */
export const markSolid = (texture: BaseTexture): void => void solid.add(texture);

/** Whether a cut-out material of this texture has anything to cut; a texture nobody marked may have. */
export const mayCut = (texture: BaseTexture): boolean => !solid.has(texture);
