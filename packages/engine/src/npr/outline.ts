import { Color3, Material, type AbstractMesh, type Mesh, type Scene } from "../babylon";
import { isWorn } from "./sheet-tones";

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

/** The same round the hair (ADR-0142): of locks, which have no outline of their own, pushed out from the head and behind every lock, so what stands out is the line of the whole hairdress. */
export const SHEET_HAIR_WIDTH = 0.0035;
/** How far behind its own place that line lies, in steps of the depth buffer: the thickness of a lock at two metres. */
const HAIR_BEHIND = 5000;

type Drawn = { toonOutline?: boolean; toonSource?: { readonly preset: string; readonly source?: { readonly tone?: string | null; readonly part?: string | null; readonly alphaBlend?: boolean } } } | null;

/** Cloth is a closed shape though VRoid marks it two-sided and cut out: on the sheet it has its line, which only cards (hair) go without. */
const isCloth = (d: Drawn): boolean => (d?.toonSource?.source?.tone === "cloth" || isWorn(d?.toonSource?.preset ?? "")) && !d?.toonSource?.source?.alphaBlend;
/** A pair of glasses is a line itself: with one round it, it was a black blot from three metres. */
const isGlass = (d: Drawn): boolean => d?.toonSource?.source?.tone === "eye" && !isWorn(d.toonSource.preset);
/** The locks; not the brows and the lashes, whose tone is the hair's. */
const isHair = (d: Drawn): boolean => d?.toonSource?.source?.part === "hair";

export const outlineModelMeshes = (meshes: readonly AbstractMesh[], enabled: boolean, width = IMPORTED_OUTLINE_WIDTH): void => {
  for (const m of meshes) {
    const data = m.metadata as Drawn;
    if (m.getTotalVertices() === 0) continue;
    if (data?.toonSource?.preset === "importedCoat") applyOutline(m, COAT_OUTLINE_WIDTH);
    else if (enabled && width === SHEET_OUTLINE_WIDTH && isHair(data)) applyOutline(m, SHEET_HAIR_WIDTH);
    else if (enabled && (width !== SHEET_OUTLINE_WIDTH || !isGlass(data)) && (data?.toonOutline !== false || (width === SHEET_OUTLINE_WIDTH && isCloth(data)))) applyOutline(m, width);
  }
};

/**
 * Babylon draws the hull with the culling of the mesh itself, so its second pass leaves the depth of the figure's front three millimetres out: hair painted a
 * millimetre over the skin (`HairBack`) fell behind it. The lines of the sheet have the far side only, which stands out round the figure and never before it.
 */
export const drawSheetLinesBehind = (scene: Scene): void => {
  const lines = scene.getOutlineRenderer(), engine = scene.getEngine(), whole = lines.render.bind(lines);
  lines.render = (subMesh, batch, useOverlay, pass) => {
    const mesh = subMesh.getRenderingMesh(), material = subMesh.getMaterial();
    if (useOverlay || !material || (mesh.outlineWidth !== SHEET_OUTLINE_WIDTH && mesh.outlineWidth !== SHEET_HAIR_WIDTH)) return whole(subMesh, batch, useOverlay, pass);
    const clockwise = (material._getEffectiveOrientation(mesh as Mesh) === Material.ClockWiseSideOrientation) !== mesh._getWorldMatrixDeterminant() < 0;
    const hair = mesh.outlineWidth === SHEET_HAIR_WIDTH;
    engine.setState(!hair, 0, false, clockwise, false, undefined, hair ? HAIR_BEHIND : 0);
    whole(subMesh, batch, useOverlay, pass);
    engine.setState(material.backFaceCulling, 0, false, clockwise, material.cullBackFaces);
  };
};
