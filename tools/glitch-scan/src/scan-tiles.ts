import { GROUND_PLAN_TABLE } from "../../../packages/sim/src/content/lublin/ground-plan.generated.ts";

/**
 * The scan of some tiles (ADR-0114 E4, part 1): the scan loads the city's tables of a few tiles
 * (`SEKI_MAP_TILES`, `tools/osm-import/src/tiles-install.ts`) and holds the keys of the tiles it
 * targets (`SEKI_SCAN_TILES`) to their base, so a district's import scans that district, not the
 * city. `pnpm scan:tiles` (`scan-tiles-cli.ts`) sets both.
 *
 * What a scan of tiles loads (`loadTiles`): the targets, the tiles their content reads
 * (`CONTENT_REACH`, ADR-0115 B3c6d1d), the 8 tiles around each (a kind on a target's edge sees its
 * neighbour as the whole scan does), every tile of the curated districts (`CORE_DISTRICTS`):
 * their content finds its chunks by place when its modules load (metro pavilions, Alchemia's
 * terraces, the contracts' places), and throws without them, and the tile of every chunk the
 * simulation's ground plan names (`PLANNED_CHUNKS`): a world set up over the loaded chunks finds
 * each deck's chunk among them, and throws without it (G-1609). A raw district's import adds no such
 * module, so its tiles are not core, and a scan of them costs the core and them, whatever the map's area.
 *
 * A key belongs to the tile of its chunk (`chunkTiles`). Keys with no chunk (`poza`, `? …`) belong to
 * no tile: only the whole scan checks them. The base outside the targets stays as it is
 * (`ScanScope.baseAfter`), so `GLITCH_BASELINE=accept` with targets takes in their keys alone.
 *
 * Pattern: test sharding by the inputs a target reads (Bazel's test targets over a build graph);
 * here the graph is the tiles' reach, measured from the game's content, and a scan of tiles equals
 * the whole scan on its targets (measured 13.12: 320 of 320 kinds that ran, ADR-0114 E4).
 */

/** The tiles a scan targets, comma-separated: their keys are held to the base, the others are not read. */
export const SCAN_TILES_ENV = "SEKI_SCAN_TILES";
/** The tiles whose tables the scan's process loads, comma-separated (`tiles-install.ts`); none: the whole city. */
export const MAP_TILES_ENV = "SEKI_MAP_TILES";

/** The districts of the curated map: their modules read their chunks when they load (always loaded). */
export const CORE_DISTRICTS: readonly string[] = ["krakowskie", "stare-miasto", "podzamcze", "nabrzeze"];

/**
 * The chunks of the decks in the simulation's ground plan (`ground-plan.ts`, baked by `pnpm map:bake`):
 * any `Simulation` over the loaded chunks reads them (always loaded). Read from the plan, not named by
 * district, so a raw district's import with a bridge or a flight loads its deck's tile alone.
 */
export const PLANNED_CHUNKS: readonly string[] = [...new Set(GROUND_PLAN_TABLE.decks.map(([id]) => id))];

/** The map's index as the scan of tiles reads it (`MapTileIndex`). */
export interface TileIndex {
  readonly tiles: readonly { readonly id: string; readonly chunks: readonly { readonly id: string }[] }[];
}

/** A comma-separated list of ids: none for an empty or unset value. */
export const idList = (value: string | undefined): string[] =>
  (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "");

/** A chunk's district: its id without the cell (`podzamcze-1-0` is `podzamcze`). */
export const districtOf = (chunk: string): string => chunk.replace(/-\d+-\d+$/, "");

/** The 8 tiles around a tile of the grid (`<col>_<row>`). */
export const ringOf = (id: string): string[] => {
  const [col, row] = id.split("_").map(Number) as [number, number];
  const out: string[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dc !== 0 || dr !== 0) out.push(`${col + dc}_${row + dr}`);
  return out;
};

/** The tile of each chunk of the index. */
export const chunkTiles = (index: TileIndex): Map<string, string> => new Map(index.tiles.flatMap((t) => t.chunks.map((c) => [c.id, t.id] as const)));

/** A key's tile: its chunk's (`chunk x,z`); none for a key off the chunks (`poza`) or with no place (`? …`). */
export const keyTile = (key: string, tileOf: ReadonlyMap<string, string>): string | undefined => tileOf.get(key.slice(0, key.indexOf(" ")));

/**
 * The arguments of `pnpm scan:tiles` as tiles: a tile's id, or a district's name for every tile
 * with a chunk of it. Throws on an argument that is neither.
 */
export const resolveTiles = (args: readonly string[], index: TileIndex): string[] => {
  const out = new Set<string>();
  for (const a of args) {
    const tiles = index.tiles.filter((t) => t.id === a || t.chunks.some((c) => districtOf(c.id) === a)).map((t) => t.id);
    if (tiles.length === 0) throw new Error(`scan:tiles: ${a} is no tile nor district of map/index.json`);
    for (const t of tiles) out.add(t);
  }
  return index.tiles.map((t) => t.id).filter((id) => out.has(id));
};

/** The tiles the scan of `targets` loads, in the index's order (see the head of this file). */
export const loadTiles = (
  targets: readonly string[],
  index: TileIndex,
  reach: Readonly<Record<string, readonly string[]>>,
  core: readonly string[] = CORE_DISTRICTS,
  planned: readonly string[] = PLANNED_CHUNKS,
): string[] => {
  const known = new Set(index.tiles.map((t) => t.id));
  const unknown = targets.filter((t) => !known.has(t));
  if (unknown.length > 0) throw new Error(`scan of tiles: no tile ${unknown.join(", ")} in map/index.json`);
  const wanted = new Set(targets.flatMap((t) => [t, ...(reach[t] ?? []), ...ringOf(t)]));
  const isCore = new Set(core);
  const isPlanned = new Set(planned);
  return index.tiles.filter((t) => wanted.has(t.id) || t.chunks.some((c) => isCore.has(districtOf(c.id)) || isPlanned.has(c.id))).map((t) => t.id);
};

/** What the scan holds to its base: the whole city, or the keys of its targets. */
export interface ScanScope {
  /** The targets; none: the whole city. */
  readonly tiles?: readonly string[];
  /** A kind's keys (found or known) the scan holds to the base. */
  readonly within: <V>(keys: ReadonlyMap<string, V>) => Map<string, V>;
  /** A kind's base after the scan writes `written` for its keys: outside the targets as it was. */
  readonly baseAfter: (base: ReadonlyMap<string, number>, written: ReadonlyMap<string, number>) => Map<string, number>;
}

const WHOLE: ScanScope = { within: (keys) => new Map(keys), baseAfter: (_base, written) => new Map(written) };

/**
 * The scope of a scan over the targets, given the tiles its process loaded (none: the whole city).
 * Throws when it loaded too few for the targets (their reach and ring, `loadTiles` without the core):
 * their keys would not be the whole scan's. A curated or planned tile left out throws by itself, in its module or kind.
 */
export const scanScope = (targets: readonly string[], loaded: readonly string[], index: TileIndex, reach: Readonly<Record<string, readonly string[]>>): ScanScope => {
  if (targets.length === 0) return WHOLE;
  const missing = loaded.length === 0 ? [] : loadTiles(targets, index, reach, [], []).filter((t) => !loaded.includes(t));
  if (missing.length > 0) throw new Error(`scan of tiles ${targets.join(",")}: tiles ${missing.join(",")} not loaded (${MAP_TILES_ENV}; pnpm scan:tiles sets it)`);
  const tileOf = chunkTiles(index);
  const ours = new Set(targets);
  const inside = (key: string) => ours.has(keyTile(key, tileOf) ?? "");
  const pick = <V>(keys: ReadonlyMap<string, V>, keep: boolean) => new Map([...keys].filter(([k]) => inside(k) === keep));
  return { tiles: [...targets], within: (keys) => pick(keys, true), baseAfter: (base, written) => new Map([...pick(base, false), ...pick(written, true)]) };
};
