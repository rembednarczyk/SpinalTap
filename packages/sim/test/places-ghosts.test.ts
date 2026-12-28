import { afterEach, describe, expect, it, vi } from "vitest";
import { type LublinTables, lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinChunkData } from "../src/content/lublin/types";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { chunkReach } from "../src/content/lublin/chunk-reach";
import { buildingWalls, nearestWall } from "../src/content/lublin/places";

/*
 * The modules that place the content's people over the tiles not yet in memory (ADR-0115 B3b3b2a). A module loads with
 * every chunk a ghost but those under the game's places (B3b1): neither it nor a scene its imports bring reads a
 * ghost's content. Once the tiles come in (a streamer filling the ghosts, as B3c's registry), what it places reads
 * as the whole city's; read before they come, it fails naming a chunk instead of coming out different. Each case
 * loads the module in a module graph of its own over the tables it sets, and puts the city's back.
 */

const CITY = lublinTables();
const INDEX = new Set(["id", "district", "bounds"]);
/** The chunks under the game's places, which the terrain's own lists read when they load (`terrain-tiles.test.ts`). */
const PLACES = new Set(["krakowskie-2-0", "krakowskie-2-1", "stare-miasto-0-0", "stare-miasto-0-1"]);
const notLoaded = (id: string, what: string): Error => new Error(`chunk ${id}: its tile is not loaded, ${what} read`);

/** A chunk whose tile comes in when `has` says so: till then it tells its id, district and bounds, its content an error naming it. */
const ghost = (c: LublinChunkData, has: (id: string) => boolean): LublinChunkData =>
  new Proxy({ id: c.id, district: c.district, bounds: c.bounds } as LublinChunkData, {
    get: (t, key) => {
      if (typeof key === "symbol" || INDEX.has(key)) return Reflect.get(t, key);
      if (!has(c.id)) throw notLoaded(c.id, String(key));
      return Reflect.get(c, key);
    },
    has: (t, key) => (typeof key === "symbol" || INDEX.has(key) || has(c.id) ? Reflect.has(c, key) : false),
  });

/** The city with only `loaded` and the places' chunks in memory (the rest ghosts, their furniture an error naming them too). */
const tiles = (loaded: ReadonlySet<string>): LublinTables => {
  const has = (id: string): boolean => PLACES.has(id) || loaded.has(id);
  const props = new Proxy(CITY.props, {
    get: (t, key) => {
      if (typeof key === "string" && key in t && !has(key)) throw notLoaded(key, "props");
      return Reflect.get(t, key);
    },
  });
  return { ...CITY, chunks: CITY.chunks.map((c) => (PLACES.has(c.id) ? c : ghost(c, has))), props };
};

/** A module's values, its functions left out, in the order of its names: what it places, read whole. */
const valuesOf = (m: Record<string, unknown>): string =>
  JSON.stringify(
    Object.keys(m)
      .sort()
      .filter((k) => typeof m[k] !== "function")
      .map((k) => [k, m[k]]),
  );

/** The module in a graph of its own over `tables`. */
const fresh = async (path: string, tables: LublinTables): Promise<Record<string, unknown>> => {
  setLublinTables(tables);
  vi.resetModules();
  return (await import(/* @vite-ignore */ `../src/content/${path}`)) as Record<string, unknown>;
};
afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

/**
 * The modules that place people (ADR-0115 B3b3b1): the walls' places, the territories' groups, Rynek's patrols, the
 * encounters' rewards, the contracts' hooks and plans, Stare Miasto, the devices; and since B3b3b2b the schedules and
 * the crowd, with the metro's pavilions, Alchemia's square and P-1, the activity spots and the traffic's net they import.
 */
const MODULES = ["lublin/places", "territory-groups", "kanal-patrols", "encounter-rewards", "contract-hooks", "district-kanal", "devices", "contract-plans", "schedules", "crowd"];

describe("the modules that place people over the tiles not yet in memory (ADR-0115 B3b3b2a, B3b3b2b)", () => {
  for (const path of MODULES) {
    let whole: string | undefined;
    const cityOf = async () => (whole ??= valuesOf((await import(/* @vite-ignore */ `../src/content/${path}`)) as Record<string, unknown>));

    it(`loads ${path} over ghosts, and reads its places as the whole city once their tiles come in`, async () => {
      const city = await cityOf();
      const loaded = new Set<string>();
      const m = await fresh(path, tiles(loaded));
      // The tiles come in after the module loaded: its places read as the whole city's.
      for (const c of CITY.chunks) loaded.add(c.id);
      expect(valuesOf(m) === city, path).toBe(true);
    });

    if (path === "lublin/places") continue;
    it(`names a chunk of ${path} read before its tile came in, and reads the city's once it does`, async () => {
      const city = await cityOf();
      // Read before the tiles come in: an error naming a chunk, not another place; once they come in, the same read is the city's.
      const later = new Set<string>();
      const early = await fresh(path, tiles(later));
      expect(() => valuesOf(early)).toThrow(/^chunk [a-z-]+-\d-\d: its tile is not loaded/);
      for (const c of CITY.chunks) later.add(c.id);
      expect(valuesOf(early) === city, `${path} after the error`).toBe(true);
    });
  }

  it("keeps no wall of a chunk asked for before its tile came in: once it does, the nearest wall is the city's", () => {
    const loaded = new Set<string>();
    const chunks = MAP_CHUNKS.map((c) => ghost(c, (id) => loaded.has(id)));
    const walls = buildingWalls(chunks, chunkReach(chunks));
    // Hideo's sake and Tetsu's crates on Stare Miasto, Genzō's container on the quay, Hideo's bus stop by Zamkowa.
    const at = [
      { x: 559.6, z: -83.5 },
      { x: 571.5, z: -31 },
      { x: 2491, z: 386 },
      { x: 730, z: 155 },
    ];
    for (const { x, z } of at) expect(() => walls.nearestWall(x, z), `${x},${z}`).toThrow(/^chunk [a-z-]+-\d-\d: its tile is not loaded/);
    for (const c of MAP_CHUNKS) loaded.add(c.id);
    for (const { x, z } of at) {
      expect(walls.nearestWall(x, z), `${x},${z}`).toEqual(nearestWall(x, z));
      expect(walls.nearestWall(x, z, true), `${x},${z} facing`).toEqual(nearestWall(x, z, true));
    }
  });
});

/**
 * The world's map and the scenes it draws (ADR-0115 B3b3b2c): its scenes, lamps, interiors, level graph and the chunks'
 * terrain, decks and rooms load over ghosts and read as the city's once the tiles come in; and since B3b3b2d Alchemia's
 * graph (its pieces on the terrain, its metro door on every platform, its level graph, T1's and T2's scenes), the
 * markets' festoons and the stage before Centrum Kultury.
 */
const SCENES = ["world-map", "plac-zamkowy-detail", "katedralny-detail", "katedralny-lights", "dworzec-detail", "metro-detail", "metro-nav", "metro-hall-lamps", "capsule-room", "kanal-underground", "interior-areas", "district-targ", "po-farze-detail", "rynek-detail", "grodzka-detail", "deptak-detail", "lubartowska-detail", "plac-litewski-detail", "room-dressing-rooms", "alchemia", "alchemia/nav", "alchemia/metro-door", "alchemia/t1-dress", "alchemia/t2-dress", "plac-zamkowy-festoons", "market-festoons", "ck-stage"];

/** The world map's own values read whole: the rooms' detail, the level graph, the stashes and the chunks' terrain (its heights' sum), decks and rooms. */
const mapValues = (m: Record<string, unknown>): string => {
  const chunks = m.WORLD_CHUNKS as readonly { id: string; terrain?: { heights: readonly number[] }; decks?: unknown; rooms?: unknown }[];
  const sum = (g: { heights: readonly number[] } | undefined): number | null => (g ? g.heights.reduce((a, h) => a + h, 0) : null);
  return JSON.stringify([m.ROOM_DETAIL_SCENERY, m.WORLD_NAV, (m.worldNav as () => unknown)(), m.WORLD_STASHES, chunks.map((c) => [c.id, sum(c.terrain), c.decks ?? null, c.rooms ?? null])]);
};
const scenesValues = (ms: readonly Record<string, unknown>[]): string[] => ms.map((m, i) => (i === 0 ? mapValues(m) : valuesOf(m)));

/** The scenes in a graph of their own over ghosts (`loaded` empty). */
const scenesOverGhosts = async (loaded: Set<string>): Promise<Record<string, unknown>[]> => {
  setLublinTables(tiles(loaded));
  vi.resetModules();
  const out: Record<string, unknown>[] = [];
  for (const path of SCENES) out.push((await import(/* @vite-ignore */ `../src/content/${path}`)) as Record<string, unknown>);
  return out;
};

describe("the world's map and its scenes over the tiles not yet in memory (ADR-0115 B3b3b2c, B3b3b2d)", () => {
  it("loads them over ghosts, reads them as the city's once the tiles come in, and names a chunk read before", async () => {
    const city: Record<string, unknown>[] = [];
    for (const path of SCENES) city.push((await import(/* @vite-ignore */ `../src/content/${path}`)) as Record<string, unknown>);
    const want = scenesValues(city);
    const loaded = new Set<string>();
    const early = await scenesOverGhosts(loaded);
    expect(() => mapValues(early[0]!)).toThrow(/^chunk [a-z-]+-\d-\d: its tile is not loaded/);
    for (const c of CITY.chunks) loaded.add(c.id);
    const got = scenesValues(early);
    for (const [i, path] of SCENES.entries()) expect(got[i] === want[i], path).toBe(true);
  });

  // The content's index (B3b3b2d): it loads over ghosts, the traffic's net from `traffic-net.ts` (the systems' made one is
  // `traffic.ts`'s). What this step made lazy reads as the city's once the tiles come in, and names a chunk read before.
  it("loads the content's index over ghosts, and reads Alchemia, the festoons and the stage as the city's once the tiles come in", async () => {
    const names = ["ALCHEMIA_PIECES", "ALCHEMIA_PROPS", "ALCHEMIA_VAULTS", "ALCHEMIA_NAV", "P1_ALL_PIECES", "METRO_DOOR", "MARKET_FESTOONS", "MARKET_NEON_EDGES", "STAGE_SPOTS", "CINEMA_SEAT"];
    const pick = (m: Record<string, unknown>): string => JSON.stringify(names.map((n) => m[n]));
    const want = pick((await import("../src/content")) as Record<string, unknown>);
    const loaded = new Set<string>();
    const early = await fresh("index", tiles(loaded));
    expect(() => pick(early)).toThrow(/^chunk [a-z-]+-\d-\d: its tile is not loaded/);
    for (const c of CITY.chunks) loaded.add(c.id);
    expect(pick(early) === want).toBe(true);
  });
});
