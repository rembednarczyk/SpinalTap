import { Color3, type AbstractMesh } from "../babylon";

export const OUTLINE_COLOR = Color3.FromHexString("#07080c");
export const OUTLINE_WIDTH = 0.018;

/**
 * Inverted-hull outline via Babylon's OutlineRenderer (back faces pushed out along normals).
 * Doubles the draw cost of the mesh, so it is only used on characters (ADR-0003).
 */
export const applyOutline = (mesh: AbstractMesh, width = OUTLINE_WIDTH): void => {
  mesh.renderOutline = true;
  mesh.outlineColor = OUTLINE_COLOR;
  mesh.outlineWidth = width;
};

/** Thin enough to stay under most clothing layers when a model opts into the hull. */
export const IMPORTED_OUTLINE_WIDTH = 0.006;

/** The same on a coat with loose flaps, which has it always: the drawn line of its long dark sleeves, a pixel wide, went out in dashes before a light sky. */
const COAT_OUTLINE_WIDTH = 0.003;

/** The drawn line of a character in the sheet shading (ADR-0142): a pixel at three metres, whole where the screen's own line goes out in dashes. */
export const SHEET_OUTLINE_WIDTH = 0.003;

export const outlineModelMeshes = (meshes: readonly AbstractMesh[], enabled: boolean, width = IMPORTED_OUTLINE_WIDTH): void => {
  for (const m of meshes) {
    const data = m.metadata as { toonOutline?: boolean; toonSource?: { readonly preset: string } } | null;
    if (m.getTotalVertices() === 0) continue;
    if (data?.toonSource?.preset === "importedCoat") applyOutline(m, COAT_OUTLINE_WIDTH);
    else if (enabled && data?.toonOutline !== false) applyOutline(m, width);
  }
};
