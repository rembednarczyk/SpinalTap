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

export interface SheetLeg {
  readonly bone: string;
  readonly from: Point;
  readonly to: Point;
  /** Its thickness with the trousers on at either end (m). */
  readonly radius: readonly [number, number];
  /** The bone it hangs on, and its thickness when it stands square to that one: the cloth over a raised thigh lies nearer to the bone. */
  readonly over: string;
  readonly bent: readonly [number, number];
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
  /** The numbers of the legs whose thighs each chain lies on when they are raised, chain by chain. */
  readonly laps: readonly (readonly number[])[];
  /** The still sheet's own copies of the bones: node name, and the bone it follows. */
  readonly copies: readonly (readonly [node: string, bone: string])[];
  /** How far off the trousers the sheet's middle line stays (m). */
  readonly room: number;
  /** The material's friction: of its slide over a leg cloth is held for this share of how far it is pressed on. */
  readonly grip: number;
  /** How near two neighbours come at most, a share of their distance at rest: the cloth folds no tighter. */
  readonly fold: number;
}

type Json = Record<string, unknown>;
const isPoint = (v: unknown): v is Point => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x));
const listOf = <T>(v: unknown, ok: (x: unknown) => x is T): v is T[] => Array.isArray(v) && v.length > 0 && v.every(ok);
const isText = (v: unknown): v is string => typeof v === "string";
const isHold = (v: unknown): v is SheetHold => {
  const h = v as SheetHold;
  return !!h && isText(h.bone) && Number.isFinite(h.share) && isPoint(h.at);
};
const isThick = (v: unknown): boolean => Array.isArray(v) && v.length === 2 && v.every((r) => r > 0);
const isLeg = (v: unknown): v is SheetLeg => {
  const l = v as SheetLeg;
  return !!l && isText(l.bone) && isPoint(l.from) && isPoint(l.to) && isThick(l.radius) && isText(l.over) && isThick(l.bent);
};
const rowsOf =
  <T>(ok: (x: unknown) => x is T, count: number) =>
  (v: unknown): v is T[] =>
    listOf(v, ok) && v.length === count;

/** Points of a chain the figure holds: the one over the belt and the one at it. */
export const HELD = 2;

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
    rowsOf((lap: unknown): lap is number[] => listOf(lap, (l): l is number => !!s.legs[l as number]), chains)(s.laps) &&
    listOf(s.copies, (c): c is [string, string] => Array.isArray(c) && c.length === 2 && c.every(isText)) &&
    [s.room, s.grip, s.fold].every(Number.isFinite)
  );
};

/** The sheets of a file, from its glTF JSON; one that is not whole is left out (the file shows it still). */
export const readSheets = (gltf: Json): SheetSpec[] => {
  const found = (gltf.extras as Json | undefined)?.sheets;
  return Array.isArray(found) ? found.filter(isSheet) : [];
};
