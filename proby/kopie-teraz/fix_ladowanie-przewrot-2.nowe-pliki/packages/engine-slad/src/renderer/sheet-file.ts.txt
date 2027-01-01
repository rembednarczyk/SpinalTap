/**
 * A garment's loose sheet as its file describes it (ADR-0132 E3f, `tools/blender/garments/chains.py`): chains of joints
 * down the sheet, side by side, where the figure's bones hold them, and the legs they lie on. It stands in the glTF
 * root's `extras.sheets`. Coordinates are the file's own; `at` of a hold and the legs' ends are in their bone's frame.
 */
type Point = readonly [number, number, number];

export interface SheetHold {
  readonly bone: string;
  readonly share: number;
  readonly at: Point;
}

/** A cone about a bone: its ends, and its thickness with the trousers on at either (m). */
export interface SheetCone {
  readonly from: Point;
  readonly to: Point;
  readonly radius: readonly [number, number];
}

export interface SheetLeg extends SheetCone {
  readonly bone: string;
  /** The bone it hangs on, and the leg when it stands square to that one: a raised thigh is flat on top, 5 cm over its bone and 8 beside it. */
  readonly over: string;
  readonly bent: SheetCone;
}

/** How a sheet that hangs from the belt all round moves: a coat's flap (`coatchains.py`). */
export interface SheetLoose {
  /** The share of the figure's own turn the sheet stays behind: 1 as cloth in still air. */
  readonly turn: number;
  /** Speed lost in a second (1/s), and how much more for each m/s: still air takes a flap that is thrown up, not one that sways. */
  readonly drag: number;
  readonly air: number;
  /** How near a point comes to the one two below it, row by row from the belt, and to the one two chains on: shares of their distance at rest. */
  readonly down: readonly number[];
  readonly across: number;
  /** How much of a thread's shortening is given back in a pass (`SOFT` in `sheet-net.ts`). */
  readonly soft: number;
  /** How far under the thighs' joints lies what he sits on (m). */
  readonly seat: number;
  /** How many times thicker than its cone a shin bent square is for what is shown. */
  readonly calf?: number;
  /** The glTF node of the cloth, which takes the fainter light at the outline (`importedCoat`). */
  readonly mesh?: string;
  /** The number of an earlier sheet of the file whose last chain hangs under this one's last, and how far off it stays (m). */
  readonly over?: { readonly sheet: number; readonly by: number };
}

export interface SheetSpec {
  /** Node names, chain by chain, from the belt to the last joint; neither the point over the belt nor the hem's has a node. */
  readonly joints: readonly (readonly string[])[];
  /** Each chain's points in the file's own pose: one over the belt, where the cloth is held, one at it, and those that hang. */
  readonly rest: readonly (readonly Point[])[];
  /** Where the still sheet has each of those points: a blend of the bones, as the sheet's own weights say. */
  readonly hold: readonly (readonly (readonly SheetHold[])[])[];
  /** How far the middle between two neighbouring chains bulges out of the line between them, row by row. */
  readonly bulge: readonly (readonly Point[])[];
  readonly legs: readonly SheetLeg[];
  /** The still sheet's own copies of the bones: node name, and the bone it follows. */
  readonly copies: readonly (readonly [node: string, bone: string])[];
  /** How far off the trousers the sheet's middle line stays (m). */
  readonly room: number;
  /** The material's friction: of its slide over a leg cloth is held for this share of how far it is pressed on. */
  readonly grip: number;
  /** How near two neighbours come at most, a share of their distance at rest: the cloth folds no tighter. */
  readonly fold: number;
  /** A sheet that hangs free, as a coat's flap (an apron leaves them out): */
  readonly loose?: SheetLoose;
}

type Json = Record<string, unknown>;
const isPoint = (v: unknown): v is Point => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x));
const listOf = <T>(v: unknown, ok: (x: unknown) => x is T): v is T[] => Array.isArray(v) && v.length > 0 && v.every(ok);
const isText = (v: unknown): v is string => typeof v === "string";
const isHold = (v: unknown): v is SheetHold => {
  const h = v as SheetHold;
  return !!h && isText(h.bone) && Number.isFinite(h.share) && isPoint(h.at);
};
const isCone = (v: unknown): v is SheetCone => {
  const c = v as SheetCone;
  return !!c && isPoint(c.from) && isPoint(c.to) && Array.isArray(c.radius) && c.radius.length === 2 && c.radius.every((r) => r > 0);
};
const isLeg = (v: unknown): v is SheetLeg => {
  const l = v as SheetLeg;
  return isCone(l) && isText(l.bone) && isText(l.over) && isCone(l.bent);
};
const rowsOf =
  <T>(ok: (x: unknown) => x is T, count: number) =>
  (v: unknown): v is T[] =>
    listOf(v, ok) && v.length === count;

/** Points of a chain the figure holds: the one over the belt and the one at it. */
export const HELD = 2;

const isLoose = (v: unknown): v is SheetLoose => {
  const l = v as SheetLoose;
  return !!l && [l.turn, l.drag, l.air, l.across, l.soft, l.seat].every(Number.isFinite) && listOf(l.down, (x): x is number => Number.isFinite(x)) && (l.calf === undefined || Number.isFinite(l.calf)) && (l.mesh === undefined || isText(l.mesh)) && (l.over === undefined || (Number.isInteger(l.over.sheet) && Number.isFinite(l.over.by)));
};

const isSheet = (v: unknown): v is SheetSpec => {
  const s = v as SheetSpec;
  const rows = s?.rest?.[0]?.length ?? 0;
  const chains = s?.rest?.length ?? 0;
  if (rows <= HELD || chains < 2) return false;
  return (
    rowsOf(rowsOf(isPoint, rows), chains)(s.rest) &&
    rowsOf(rowsOf(isText, rows - HELD), chains)(s.joints) &&
    rowsOf(rowsOf((h: unknown): h is SheetHold[] => listOf(h, isHold), rows), chains)(s.hold) &&
    rowsOf(rowsOf(isPoint, rows), chains - 1)(s.bulge) &&
    listOf(s.legs, isLeg) &&
    listOf(s.copies, (c): c is [string, string] => Array.isArray(c) && c.length === 2 && c.every(isText)) &&
    [s.room, s.grip, s.fold].every(Number.isFinite) &&
    (s.loose === undefined || isLoose(s.loose))
  );
};

/** The sheets of a file, from its glTF JSON; one that is not whole is left out (the file shows it still). */
export const readSheets = (gltf: Json): SheetSpec[] => {
  const found = (gltf.extras as Json | undefined)?.sheets;
  return Array.isArray(found) ? found.filter(isSheet) : [];
};

/** The presets of the clothes that hang, by the glTF node of their mesh. */
export type HungMeshes = ReadonlyMap<string, "importedCoat" | "importedApron">;

/**
 * The meshes of the file's sheets: a coat's by the name its sheet gives, an apron's by its weights, the only ones of eight
 * bones to a point (four of the still sheet, four of the chains).
 */
export const hungMeshes = (gltf: Json, sheets: readonly SheetSpec[]): HungMeshes => {
  const out = new Map<string, "importedCoat" | "importedApron">();
  if (sheets.length === 0) return out;
  const meshes = (gltf.meshes ?? []) as { readonly primitives: { readonly attributes: Json }[] }[];
  for (const node of (gltf.nodes ?? []) as { readonly name?: string; readonly mesh?: number }[]) {
    if (node.name && node.mesh !== undefined && meshes[node.mesh]?.primitives.some((p) => "JOINTS_1" in p.attributes)) out.set(node.name, "importedApron");
  }
  for (const s of sheets) if (s.loose?.mesh) out.set(s.loose.mesh, "importedCoat");
  return out;
};
