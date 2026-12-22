/**
 * The edge of a hole in a character's cut-out texture (glTF MASK): a texel with less alpha is none.
 * One for the toon pass, the moon's shadow and the geometry buffer of the line art (G-493); it is
 * the `alphaCutoff` every character file names.
 */
export const CUT_EDGE = 0.5;
