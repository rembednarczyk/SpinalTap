import { LANDMARK_TEXTS } from "./landmarks/recipes";
import type { Cell } from "./map-cells";
import type { BuildingEntry, MapEntries } from "./map-entries";
import { cellBounds, cellKey } from "./map-index";
import { NAME_SLOTS } from "./map-signs";

/**
 * How far from the player's cell a name may take a row (m): past where the plaques are drawn
 * (500 m) and inside the far ring of the scenery (ADR-0115, 1500 m), so every name it weighs is
 * held whichever way the player came.
 */
export const NAME_REACH = 1000;

const PINNED = new Set(LANDMARK_TEXTS);

/**
 * The name a building's plaque writes: any named building's, and a landmark's on its portico's
 * nameplate (Nowy Ratusz, #1349); the landmarks' other texts are pinned.
 */
const plaqueName = (e: BuildingEntry): string | undefined => {
  const name = e.view.name;
  if (!name || PINNED.has(name)) return undefined;
  if (!e.landmark) return name;
  return e.landmark.recipe.layer.nameplate && e.landmark.part.tier.palace ? name : undefined;
};

/** The rows building names may take: the atlas's but for the landmarks' texts, which keep theirs. */
export const NAME_ROWS = NAME_SLOTS - PINNED.size;

/**
 * Which building names take a row of the names atlas (#1349, G-916): its `NAME_SLOTS` rows, but
 * for the landmarks' texts, go to the names nearest the 128 m cell the player stands in, so the
 * plaques at a place are the same whichever way the player came. The atlas is a cache with a
 * priority by distance, as texture streaming gives its memory to what is near the camera (Unreal's
 * texture streaming pool); ours is set by the player's cell, not each frame's eye, so it changes
 * only when the player crosses into another cell. Before the first focus (tests, scenes without a
 * player) every name may take a row, first come first served.
 */
export class NameRows {
  private at: string | null = null;
  private chosen: ReadonlySet<string> | null = null;

  constructor(private readonly entries: MapEntries) {}

  /** Names are chosen round a place (the player has stood somewhere); before, every name may take a row. */
  get focused(): boolean {
    return this.chosen !== null;
  }

  /** May a cell's plaque take a row for `name`? */
  allows(name: string): boolean {
    return this.chosen === null || this.chosen.has(name) || PINNED.has(name);
  }

  /** The player stands at (x, z); true when the names chosen changed. */
  focus(x: number, z: number): boolean {
    const key = cellKey(x, z);
    if (key === this.at) return false;
    this.at = key;
    return this.choose();
  }

  /** Buildings came or went; true when the names chosen changed. */
  refresh(): boolean {
    return this.at !== null && this.choose();
  }

  /** The cells whose plaques hold other names than those chosen build their signs again. */
  mark(cells: Iterable<Cell>): void {
    for (const cell of cells) if (!cell.dirty && this.stale(cell)) cell.signsDirty = true;
  }

  /** Does the cell hold rows other than those its names may take now? */
  private stale(cell: Cell): boolean {
    // What its plaques asked for when it was built, the landmarks' too: the plan decides, not a guess from the buildings.
    const want = new Set(cell.asked.filter((n) => !PINNED.has(n) && this.allows(n)));
    const have = new Set(cell.names.filter((n) => !PINNED.has(n)));
    return have.size !== want.size || [...want].some((n) => !have.has(n));
  }

  /** The `NAME_ROWS` names nearest the player's cell's centre, by their nearest building, ties by name. */
  private choose(): boolean {
    const b = cellBounds(this.at ?? "0:0");
    const [cx, cz] = [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2];
    const best = new Map<string, number>();
    for (const e of this.entries.buildings.values()) {
      const name = plaqueName(e);
      if (!name) continue;
      const d = Math.hypot((e.bounds.minX + e.bounds.maxX) / 2 - cx, (e.bounds.minZ + e.bounds.maxZ) / 2 - cz);
      if (d <= NAME_REACH && d < (best.get(name) ?? Infinity)) best.set(name, d);
    }
    const names = [...best].sort((p, q) => p[1] - q[1] || (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0)).slice(0, NAME_ROWS);
    const next = new Set(names.map(([n]) => n));
    const prev = this.chosen;
    const same = prev !== null && prev.size === next.size && names.every(([n]) => prev.has(n));
    this.chosen = next;
    return !same;
  }
}
