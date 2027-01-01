import type { EntityId } from "@seki/core";
import type { Mesh } from "../../babylon";
import type { Span } from "./canyon-plan";
import type { FacadeFrame } from "./facade-frame";
import type { Fronts2077 } from "./facade2077/plan-near";
import type { BuildingEntry, MapEntries } from "./map-entries";
import { cellBounds, cellKey, cellsOf, grow } from "./map-index";
import { type Box2, type P2, centroid } from "./polygon";

export type CellLod = "near" | "far" | "off";

export interface Cell {
  readonly key: string;
  readonly bounds: Box2;
  readonly buildings: Set<EntityId>;
  readonly grounds: Set<EntityId>;
  dirty: boolean;
  /** Only its signs build again: the names its plaques may take changed (#1349). */
  signsDirty: boolean;
  frames: FacadeFrame[];
  /** What hangs over the streets from this cell's buildings (ADR-0051). */
  spans: Span[];
  /** Those the full look hangs its curtains on (ADR-0143 P3b-2); none without it. */
  curtains: Span[];
  /** The fronts of 2077 of its buildings (ADR-0143), planned with them for the near mesh; null without the part. */
  fronts: Fronts2077 | null;
  near: Mesh | null;
  nearDirty: boolean;
  far: Mesh | null;
  signs: Mesh | null;
  ground: Mesh | null;
  water: Mesh | null;
  /** Where its water lies (`water`'s extent, x and z): its pieces are filed by their centres and may reach out of the cell. */
  waterBox: Box2 | null;
  lod: CellLod;
  /** The names its plaques took a row of the names atlas for (G-916), given back when it is built again or goes. */
  names: string[];
  /** Every name its plaques asked a row for, given or not (#1349): whether it holds the rows it may take now. */
  asked: string[];
}

/** The meshes a cell has built, in the order they are listed everywhere. */
export const cellMeshes = (c: Cell): (Mesh | null)[] => [c.near, c.far, c.signs, c.ground, c.water];

/** Disposes of a cell's meshes and plans: it builds again from its entities. */
export const releaseCell = (cell: Cell): void => {
  for (const m of cellMeshes(cell)) m?.dispose(false, false);
  cell.near = cell.far = cell.signs = cell.ground = cell.water = null;
  cell.waterBox = null;
  cell.nearDirty = true;
  cell.frames = [];
  cell.spans = [];
  cell.fronts = null;
};

/**
 * The 128 m batching cells of the map city (ADR-0044) and which of them must build again when
 * an entity comes or goes. The meshes are built by `CellBuilder`.
 */
export class MapCells {
  readonly all = new Map<string, Cell>();

  constructor(private readonly entries: MapEntries) {}

  cellOf(key: string): Cell {
    let c = this.all.get(key);
    if (!c) {
      c = { key, bounds: cellBounds(key), buildings: new Set(), grounds: new Set(), dirty: true, signsDirty: false, frames: [], spans: [], curtains: [], fronts: null, near: null, nearDirty: true, far: null, signs: null, ground: null, water: null, waterBox: null, lod: "off", names: [], asked: [] };
      this.all.set(key, c);
    }
    return c;
  }

  /** Level of the cell around (x, z) (debug and tests). */
  lodAt(x: number, z: number): CellLod | null {
    return this.all.get(cellKey(x, z))?.lod ?? null;
  }

  /** The near meshes of the cells round a box are rebuilt (their facades' props depend on it). */
  touchNear(b: Box2): void {
    for (const k of cellsOf(grow(b, 4))) {
      const c = this.all.get(k);
      if (c) c.nearDirty = true;
    }
  }

  /** Marks the cells a box touches for a rebuild (only cells that exist). */
  touch(b: Box2): void {
    for (const k of cellsOf(b)) {
      const c = this.all.get(k);
      if (c) c.dirty = true;
    }
    // Large surfaces belong to the cell of their centre, which may lie further out: those whose boxes
    // meet the box, from the ground index (a spatial hash), not a pass over every cell's grounds.
    for (const id of this.entries.groundsWithin(b)) {
      const g = this.entries.grounds.get(id);
      const c = g ? this.all.get(g.cell) : undefined;
      if (c) c.dirty = true;
    }
  }

  /** A part lifted onto a building (G-049) takes its towers away (G-057): its cell builds again. */
  touchUnder(ring: readonly P2[], view: BuildingEntry["view"]): void {
    const c = view.soffit === undefined ? null : centroid(ring);
    const under = c ? [...this.entries.buildingIndex.at(c.x, c.z)].map((id) => this.all.get(this.entries.buildings.get(id)?.cell ?? "")) : [];
    for (const cell of under) if (cell) cell.dirty = true;
  }
}
