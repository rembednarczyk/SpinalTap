import { CameraClass as Camera, Color3, Material, TransformNode, Vector3, type AbstractMesh, type Mesh, type Scene } from "../babylon";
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
export const COAT_OUTLINE_WIDTH = 0.003;

/** The drawn line of a character in the sheet shading (ADR-0142): a pixel at three metres, whole where the screen's own line goes out in dashes. */
export const SHEET_OUTLINE_WIDTH = 0.003;

/** The same round the hair (ADR-0142): of locks, which have no outline of their own, pushed out from the head and behind every lock, so what stands out is the line of the whole hairdress. */
export const SHEET_HAIR_WIDTH = 0.0035;
/** How far behind its own place that line lies (m): farther than any skin of the head is under its hair, where the inside of a lock standing off it filled the gap with black. */
const HAIR_BEHIND = 0.15;
/** The same of the skin's line: round the skull it showed through the cracks between the locks, a ring of dots in white hair. Less than an arm is before its body, which keeps its line there. */
const SKIN_BEHIND = 0.03;
/** The steps of the depth buffer from the eye to the far plane. */
const DEPTH_STEPS = 2 ** 24;

/**
 * The line round the frame of a pair of glasses (ADR-0142), its most (m): thinner than a pixel from two metres, the frame alone went out in dashes. As wide round it as
 * `px` of a pixel (720 lines), so a frame of a millimetre and a half stays a whole line (half a pixel each side was a row of dots from two metres); past `far` (m, from, to) it is gone, or the glasses were a black blot.
 */
export const SHEET_GLASS_WIDTH = 0.0025;
const GLASS = { px: 0.75, far: [3.2, 5], behind: 0.003 } as const;

/**
 * The sheet's lines go out with the distance (ADR-0142 C4): each is two draws, and a line under a third of a pixel only makes the figure a shade darker.
 * In pixels of the line round the body: whole from `whole`, gone at `gone` and under. In the game's view of 720 lines that is from some 6 to 10 m, farther with the sights up.
 * On low, without the line-art pass, it stays on who is talked to and on the heroine alone: a phone's 407 lines have it whole to some 2.4 m and none from 3.2.
 */
const LINE_PX = { inked: { whole: 0.36, gone: 0.22 }, low: { whole: 0.55, gone: 0.4 } } as const;

type Drawn = { toonOutline?: boolean; toonSource?: { readonly preset: string; readonly source?: { readonly tone?: string | null; readonly part?: string | null; readonly alphaBlend?: boolean } } } | null;

/** Cloth is a closed shape though VRoid marks it two-sided and cut out: on the sheet it has its line, which only cards (hair) go without. */
const isCloth = (d: Drawn): boolean => (d?.toonSource?.source?.tone === "cloth" || isWorn(d?.toonSource?.preset ?? "")) && !d?.toonSource?.source?.alphaBlend;
/** What lies in the eyes and the mouth has no outline, and glasses have one of their own. */
const isEye = (d: Drawn): boolean => ["eye", "mouth"].includes(d?.toonSource?.source?.tone ?? "") && !isWorn(d!.toonSource!.preset);
const isGlass = (d: Drawn): boolean => d?.toonSource?.source?.tone === "glass" && !isWorn(d.toonSource.preset);
/** The locks; not the brows and the lashes, whose tone is the hair's. */
const isHair = (d: Drawn): boolean => d?.toonSource?.source?.part === "hair";
const isSkin = (d: Drawn): boolean => d?.toonSource?.source?.part === "skin";

export const outlineModelMeshes = (meshes: readonly AbstractMesh[], enabled: boolean, width = IMPORTED_OUTLINE_WIDTH): void => {
  for (const m of meshes) {
    const data = m.metadata as Drawn;
    if (m.getTotalVertices() === 0) continue;
    if (data?.toonSource?.preset === "importedCoat") applyOutline(m, COAT_OUTLINE_WIDTH);
    else if (enabled && width === SHEET_OUTLINE_WIDTH && isHair(data)) applyOutline(m, SHEET_HAIR_WIDTH);
    else if (enabled && width === SHEET_OUTLINE_WIDTH && isGlass(data)) applyOutline(m, SHEET_GLASS_WIDTH);
    else if (enabled && (width !== SHEET_OUTLINE_WIDTH || !isEye(data)) && (data?.toonOutline !== false || (width === SHEET_OUTLINE_WIDTH && isCloth(data)))) applyOutline(m, width);
  }
};

/** The steps of the depth buffer for so many metres back, `d` metres from the eye; `near`: the camera's near plane. */
export const stepsBehind = (back: number, d: number, near: number): number => (back * near * DEPTH_STEPS) / (d * d);

/** How wide the line round glasses is `d` metres from the eye (m); `lens`: the projection's scale up the picture. */
export const glassWidth = (d: number, lens: number): number => {
  const t = Math.min(1, Math.max(0, (d - GLASS.far[0]) / (GLASS.far[1] - GLASS.far[0])));
  return Math.min(SHEET_GLASS_WIDTH, (GLASS.px * d) / (360 * lens)) * (1 - t * t * (3 - 2 * t));
};

/** How much of the sheet's lines is left on a figure `d` metres from the eye, 0..1; `lens`: the projection's scale up the picture, `lines`: the picture's height in pixels; `inked`: the line-art pass draws over it (`LINE_PX`). */
export const lineShare = (d: number, lens: number, lines: number, inked = true): number => {
  const { whole, gone } = inked ? LINE_PX.inked : LINE_PX.low;
  const t = Math.min(1, Math.max(0, ((SHEET_OUTLINE_WIDTH * lens * lines) / (2 * d) - gone) / (whole - gone)));
  return t * t * (3 - 2 * t);
};

/** A coat with loose flaps has its line from afar too, in either shading. What is put on the figure in code (a plate on the coat) has no source and keeps its own as well. */
const fades = (mesh: AbstractMesh): boolean => {
  const source = (mesh.metadata as Drawn)?.toonSource;
  return !!source && source.preset !== "importedCoat";
};

/** The widths the sheet's lines have. */
const isSheetWidth = (width: number): boolean => width === SHEET_OUTLINE_WIDTH || width === SHEET_HAIR_WIDTH || width === SHEET_GLASS_WIDTH;
/** Has a mesh a line of the sheet shading: one before it had none (the scanner's mark, `scan-highlight.ts`)? */
export const hasSheetLine = (mesh: AbstractMesh): boolean => mesh.renderOutline === true && isSheetWidth(mesh.outlineWidth) && fades(mesh);

/** Where the figure stands that a mesh is of, with what it wears and holds: measured from there, every line on it goes out at once. */
const standsAt = (mesh: AbstractMesh): Vector3 => {
  let top: TransformNode = mesh;
  while (top.parent instanceof TransformNode) top = top.parent;
  return top.absolutePosition;
};

/** `lineShare` of the figure a mesh is of, in the picture drawn now. */
const shareOf = (mesh: AbstractMesh, scene: Scene, inked: boolean): number => {
  const camera = scene.activeCamera;
  if (!camera || !fades(mesh)) return 1;
  // A lens without perspective draws everything as one metre off.
  const d = camera.mode === Camera.ORTHOGRAPHIC_CAMERA ? 1 : Math.max(camera.minZ, Vector3.Distance(camera.globalPosition, standsAt(mesh)));
  return lineShare(d, camera.getProjectionMatrix().m[5]!, scene.getEngine().getRenderHeight(), inked);
};

/**
 * Babylon draws the hull with the culling of the mesh itself, so its second pass leaves the depth of the figure's front three millimetres out: hair painted a
 * millimetre over the skin (`HairBack`) fell behind it. The lines of the sheet have the far side only, which stands out round the figure and never before it.
 * A line gone with the distance is left out here, not by `renderOutline`: the scanner and the fade near the camera keep that one, and the loading screen compiles the lines by it.
 * `inked`: the line-art pass draws over the picture (not on low).
 */
export const drawSheetLinesBehind = (scene: Scene, inked = true): void => {
  const lines = scene.getOutlineRenderer(), engine = scene.getEngine(), whole = lines.render.bind(lines);
  lines.render = (subMesh, batch, useOverlay, pass) => {
    const mesh = subMesh.getRenderingMesh(), material = subMesh.getMaterial(), width = mesh.outlineWidth;
    if (useOverlay || !material || !isSheetWidth(width)) return whole(subMesh, batch, useOverlay, pass);
    const clockwise = (material._getEffectiveOrientation(mesh as Mesh) === Material.ClockWiseSideOrientation) !== mesh._getWorldMatrixDeterminant() < 0;
    const hair = width === SHEET_HAIR_WIDTH, camera = scene.activeCamera;
    const behind = hair ? HAIR_BEHIND : width === SHEET_GLASS_WIDTH ? GLASS.behind : isSkin(mesh.metadata as Drawn) ? SKIN_BEHIND : 0;
    const d = camera && behind > 0 ? Math.max(camera.minZ, Vector3.Distance(camera.globalPosition, mesh.getBoundingInfo().boundingSphere.centerWorld)) : 1;
    const wide = shareOf(mesh, scene, inked) * (width === SHEET_GLASS_WIDTH ? glassWidth(d, camera ? camera.getProjectionMatrix().m[5]! : 1) : width);
    if (wide === 0) return;
    mesh.outlineWidth = wide;
    // `false`: the near side is left out. Left unsaid it is the far one, and the skin's depth, three millimetres out, hid the hair painted a millimetre over it.
    engine.setState(!hair, 0, false, clockwise, false);
    // The renderer sets its own offset before it draws, so one given with the state above is lost.
    const { zOffset, zOffsetUnits } = lines;
    if (behind > 0) [lines.zOffset, lines.zOffsetUnits] = [0, -stepsBehind(behind, d, camera?.minZ ?? 1)];
    whole(subMesh, batch, useOverlay, pass);
    [lines.zOffset, lines.zOffsetUnits] = [zOffset, zOffsetUnits];
    mesh.outlineWidth = width;
    engine.setState(material.backFaceCulling, 0, false, clockwise, material.cullBackFaces);
  };
};
