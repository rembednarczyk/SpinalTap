import { type AbstractMesh, Matrix } from "../babylon";
import type { Leggings } from "../npr/toon-material-factory";

/**
 * Cloth on the legs of an imported model's own skin (ADR-0132 E0): painted by the toon shader
 * below the waist of the rest pose, so it costs no mesh and no draw, bends with the legs and
 * can neither gap nor stick through a skirt. Every file stands in a T-pose at rest: below the
 * waist there is nothing but the legs.
 */

/** The waist against the height of the hips' bone: under every top of the files. */
const WAIST_OF_HIPS = 1.08;

/** The height of the waist in the mesh's rest pose, from its skeleton's bind; null for a mesh without hips. */
const waistOf = (mesh: AbstractMesh): number | null => {
  const hips = mesh.skeleton?.bones.find((b) => /hips$/i.test(b.name));
  return hips ? Matrix.Invert(hips.getAbsoluteInverseBindMatrix()).getTranslation().y * WAIST_OF_HIPS : null;
};

/**
 * Leggings of `color` on a skin mesh, or null when it has no legs (a face). With `bareOnly` the
 * socks and stockings the file paints on the skin stay, and only the skin between them and the
 * waist is covered.
 */
export const leggingsOn = (mesh: AbstractMesh, color: string, bareOnly = false): Leggings | null => {
  const top = waistOf(mesh);
  return top !== null && mesh.getRawBoundingInfo().minimum.y < top ? { color, top, bareOnly } : null;
};
