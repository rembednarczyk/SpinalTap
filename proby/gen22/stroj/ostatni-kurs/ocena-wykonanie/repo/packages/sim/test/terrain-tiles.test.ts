import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type TerrainGrid, terrainHeightAt } from "@seki/core";
import { type LublinTables, hasLublinTables, lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinChunkData } from "../src/content/lublin/types";
import { SHAPED_TERRAIN, groundY, surfaceY } from "../src/content/lublin/terrain";
import { ITEM_REACH, LISTED_OVERHANG, ownFlights, terrainReach } from "../src/content/lublin/terrain-items";
import { type WholeTerrain, wholeTerrain } from "./fixtures/terrain-bake";
import { MAP_CHUNKS, MAP_REACH } from "../src/content/lublin/map-chunks";
import { POINT_CELL } from "../src/content/lublin/chunk-reach";
import { BRIDGE_DECKS, GROUND_DECKS, bridgeDeckAt, deckGroundAt } from "../src/content/lublin/decks";
import { type GroundDeck, deckAt, groundOver } from "../src/world/deck";

/*
 * The terrain by map tile (ADR-0115 B3b): a chunk's terrain reads the content of the chunks within
 * `terrainReach` of it and of no other (B3c6d1e: the chunks near it), so with only some tiles in memory the chunks inside them
 * get the grid the whole city gives, and a chunk whose neighbourhood is missing fails out loud
 * instead of coming out different. Each case loads the terrain in a module graph of its own over
 * the tables it sets, and puts the city's back.
 */

type Bounds = LublinChunkData["bounds"];
const CITY = lublinTables();
const INDEX = new Set(["id", "district", "bounds"]);
const gap = (a: Bounds, b: Bounds): number => Math.hypot(Math.max(0, a.minX - b.maxX, b.minX - a.maxX), Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ));
const byId = (id: string): LublinChunkData => CITY.chunks.find((c) => c.id === id)!;

/** A chunk of a tile not in memory: what the index tells of it, every other field an error naming it. */
const absent = (c: LublinChunkData, loaded = (): boolean => false): LublinChunkData =>
  new Proxy({ id: c.id, district: c.district, bounds: c.bounds } as LublinChunkData, {
    get: (t, key) => {
      if (typeof key === "symbol" || INDEX.has(key)) return Reflect.get(t, key);
      if (loaded()) return Reflect.get(c, key);
      throw new Error(`chunk ${c.id}: its tile is not loaded, ${String(key)} read`);
    },
  });

/** A chunk whose content reads are counted. */
const watched = (c: LublinChunkData, read: Set<string>): LublinChunkData =>
  new Proxy(c, { get: (t, key) => (typeof key === "string" && !INDEX.has(key) && read.add(c.id), Reflect.get(t, key)) });

/** The terrain's modules over `tables`, in a graph of their own. */
const freshTerrain = async (tables: LublinTables) => {
  setLublinTables(tables);
  vi.resetModules();
  return import("../src/content/lublin/terrain");
};
afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

/** How far from a chunk the chunks its terrain reads lie, along either axis, from the map's items (the curator's Z1). */
const REACH = terrainReach(CITY.chunks);
/** Along either axis, as the chunks near a box are found (`chunkReach`). */
const axisGap = (a: Bounds, b: Bounds): number => Math.max(0, a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);
/** The chunks within `REACH` of a chunk: the content its terrain may read. */
const rangeOf = (id: string): Set<string> => new Set(CITY.chunks.filter((c) => axisGap(c.bounds, byId(id).bounds) <= REACH).map((c) => c.id));
/** The chunks the ground over a chunk may read: those near its points (`chunksNearPoint`'s cells) and their terrain's. */
const groundRangeOf = (id: string): Set<string> => new Set(CITY.chunks.filter((c) => axisGap(c.bounds, byId(id).bounds) <= REACH + POINT_CELL).map((c) => c.id));
/** The pass over the whole map from the map's data alone (`fixtures/terrain-bake.ts`), once. */
let whole: WholeTerrain | undefined;
const WHOLE = (): WholeTerrain => (whole ??= wholeTerrain());
/** The chunks under the game's places the terrain's own lists read when they load (the pads' heights: Alchemia's terraces, the car wash, the rooms, Trasa Podziemna). */
const PLACES = ["krakowskie-2-0", "krakowskie-2-1", "stare-miasto-0-0", "stare-miasto-0-1"];

describe("the terrain by map tile (ADR-0115 B3b)", () => {
  beforeAll(() => void WHOLE());

  it("reads at load only the chunks under the game's places", async () => {
    expect(hasLublinTables()).toBe(true);
    const read = new Set<string>();
    await freshTerrain({ ...CITY, chunks: CITY.chunks.map((c) => watched(c, read)) });
    expect([...read].filter((id) => !PLACES.includes(id))).toEqual([]);
  });

  // Each chunk alone, in a module graph of its own (B3c6d1e, the curator's Z1 and Z2): the whole map's grid and ground,
  // reading the chunks within the reach the map's items give alone (on the map of 11.12 the chunks touching it).
  it.each(CITY.chunks.map((c) => [c.id] as const))("gives chunk %s alone the whole map's grid and ground, reading the chunks within its reach", async (id) => {
    const read = new Set<string>();
    const fresh = await freshTerrain({ ...CITY, chunks: CITY.chunks.map((c) => watched(c, read)) });
    read.clear();
    expect(fresh.SHAPED_TERRAIN.get(id)).toEqual(WHOLE().terrain.get(id));
    const range = rangeOf(id);
    expect([...read].filter((k) => !range.has(k))).toEqual([]);
    // The ground every metre over it, a bridge's deck where there is one, to the bit (points off the seams: its own grid).
    const [b, g] = [byId(id).bounds, WHOLE().terrain.get(id)!];
    for (let x = b.minX + 0.5; x < b.maxX; x += 1) for (let z = b.minZ + 0.5; z < b.maxZ; z += 1) if (fresh.groundY(x, z) !== deckGroundAt(x, z, terrainHeightAt(g, x, z))) expect.unreachable(`${id} ${x},${z}`);
    // The ground reads the chunks near each point (`POINT_CELL`) and their terrain's reach, no further (v1617).
    const ground = groundRangeOf(id);
    expect([...read].filter((k) => !ground.has(k))).toEqual([]);
  });

  it("gives every chunk the whole map's grid in the table's order, backwards and interleaved, each order in a module graph of its own", async () => {
    const ids = CITY.chunks.map((c) => c.id);
    const interleaved = ids.map((_, i) => ids[(i * 7) % ids.length]!);
    expect(new Set(interleaved).size).toBe(ids.length);
    for (const order of [ids, [...ids].reverse(), interleaved]) {
      const fresh = await freshTerrain(CITY);
      for (const id of order) expect(fresh.SHAPED_TERRAIN.get(id), id).toEqual(WHOLE().terrain.get(id));
    }
  });

  it("gives the chunks inside the tiles loaded round a start the whole city's terrain, with the rest of the city not loaded", async () => {
    // Teleported to Nabrzeże: its tiles and the places' chunks in memory, the rest of the city not.
    const start = byId("nabrzeze-1-1").bounds;
    const loaded = new Set([...CITY.chunks.filter((c) => axisGap(c.bounds, start) <= REACH).map((c) => c.id), ...PLACES]);
    expect(loaded.size).toBeLessThan(CITY.chunks.length / 2);
    const inside = CITY.chunks.filter((c) => [...rangeOf(c.id)].every((k) => loaded.has(k)));
    expect(inside.map((c) => c.id)).toContain("nabrzeze-1-1");
    const fresh = await freshTerrain({ ...CITY, chunks: CITY.chunks.map((c) => (loaded.has(c.id) ? c : absent(c))) });
    for (const c of inside) {
      expect(fresh.SHAPED_TERRAIN.get(c.id), c.id).toEqual(SHAPED_TERRAIN.get(c.id) as TerrainGrid);
      const b = c.bounds;
      for (let x = b.minX; x <= b.maxX; x += 7.3) {
        for (let z = b.minZ; z <= b.maxZ; z += 7.3) {
          expect(fresh.groundY(x, z), `${c.id} ${x},${z}`).toBe(groundY(x, z));
          expect(fresh.surfaceY(x, z), `${c.id} ${x},${z}`).toBe(surfaceY(x, z));
        }
      }
    }
  });

  it("gathers from the chunks near a place in the table's order, each item listed in several once, from the first listing it", () => {
    const bs = MAP_CHUNKS.map((c) => c.bounds);
    const all = { minX: Math.min(...bs.map((b) => b.minX)), maxX: Math.max(...bs.map((b) => b.maxX)), minZ: Math.min(...bs.map((b) => b.minZ)), maxZ: Math.max(...bs.map((b) => b.maxZ)) };
    expect(MAP_REACH.near(all, 0).map((c) => c.id)).toEqual(MAP_CHUNKS.map((c) => c.id));
    const listed = MAP_CHUNKS.flatMap((c) => (c.flights ?? []).map((f) => f.id));
    expect(listed.length).toBeGreaterThan(new Set(listed).size);
    expect(MAP_CHUNKS.flatMap((c) => ownFlights(c).map((f) => f.id))).toEqual([...new Set(listed)]);
  });

  it("keeps the map's items within the reach the terrain reads them by", () => {
    // What the reaches of `terrain-items.ts`, `chunk-terrain.ts` and `surfaces.ts` rest on, so a new district breaking it fails here, not by a terrain off main.
    const off = (b: Bounds, pts: readonly number[]): number => {
      let far = 0;
      for (let i = 0; i + 1 < pts.length; i += 2) far = Math.max(far, b.minX - pts[i]!, pts[i]! - b.maxX, b.minZ - pts[i + 1]!, pts[i + 1]! - b.maxZ);
      return far;
    };
    const worst = { flights: 0, ways: 0, ground: 0, grid: 0 };
    for (const c of CITY.chunks) {
      const b = c.bounds;
      for (const f of c.flights ?? []) worst.flights = Math.max(worst.flights, off(b, f.line));
      for (const w of c.steepWays ?? []) worst.ways = Math.max(worst.ways, off(b, w.line));
      for (const g of c.ground) worst.ground = Math.max(worst.ground, off(b, g.outline));
      const t = c.terrain;
      worst.grid = Math.max(worst.grid, off(b, [t.originX, t.originZ, t.originX + (t.cols - 1) * t.cell, t.originZ + (t.rows - 1) * t.cell]));
    }
    expect(worst.flights).toBeLessThanOrEqual(LISTED_OVERHANG);
    expect(worst.ways).toBeLessThanOrEqual(LISTED_OVERHANG);
    expect(worst.ground).toBeLessThanOrEqual(0.01);
    expect(worst.grid).toBeLessThanOrEqual(1);
    // The terrain's reach (Z1) goes with the longest item: a flight 150 m long anywhere takes it past 150 m.
    expect(REACH).toBeGreaterThan(ITEM_REACH + LISTED_OVERHANG);
    expect(REACH).toBeLessThan(150);
    const c = CITY.chunks[0]!;
    const long = { ...c, flights: [{ id: "long", line: [c.bounds.minX, c.bounds.minZ, c.bounds.minX + 150, c.bounds.minZ] }] };
    expect(terrainReach([...CITY.chunks, long])).toBe(ITEM_REACH + LISTED_OVERHANG + 150);
  });
  it("answers the decks' queries from a cell of the map as from the whole map's lists, where a deck's box crosses a cell's edge", () => {
    const bridges = [...BRIDGE_DECKS.values()].flat();
    const flights = [...new Set([...GROUND_DECKS.values()].flat().filter((d) => d.flight))];
    const all: GroundDeck[] = [...bridges, ...flights];
    const CELL = 32;
    let points = 0;
    for (const d of all) {
      const b = { minX: d.box.minX - 3, maxX: d.box.maxX + 3, minZ: d.box.minZ - 3, maxZ: d.box.maxZ + 3 };
      const at: [number, number][] = [];
      for (let k = Math.ceil(b.minX / CELL); k * CELL <= b.maxX; k++) for (let z = b.minZ; z <= b.maxZ; z += 0.5) at.push([k * CELL - 0.01, z], [k * CELL + 0.01, z]);
      for (let k = Math.ceil(b.minZ / CELL); k * CELL <= b.maxZ; k++) for (let x = b.minX; x <= b.maxX; x += 0.5) at.push([x, k * CELL - 0.01], [x, k * CELL + 0.01]);
      for (const [x, z] of at) {
        points++;
        expect(bridgeDeckAt(x, z), `${x},${z}`).toBe(deckAt(bridges, x, z));
        for (const t of [-50, 50]) expect(deckGroundAt(x, z, t), `${x},${z} over ${t}`).toBe(groundOver(all, x, z, t));
      }
    }
    expect(points).toBeGreaterThan(1000);
  });

  it("fails out loud on a chunk whose neighbourhood is not loaded", async () => {
    const neighbour = CITY.chunks.find((c) => c.id !== "krakowskie-2-0" && !PLACES.includes(c.id) && gap(c.bounds, byId("krakowskie-2-0").bounds) === 0)!;
    let loaded = false;
    const fresh = await freshTerrain({ ...CITY, chunks: CITY.chunks.map((c) => (c === neighbour ? absent(c, () => loaded) : c)) });
    // Every time (B3c6d1e, k1498): a failed read keeps nothing of its part done, so once the tile is in the grid is whole.
    for (let i = 0; i < 2; i++) expect(() => fresh.SHAPED_TERRAIN.get("krakowskie-2-0")).toThrow(`chunk ${neighbour.id}: its tile is not loaded`);
    loaded = true;
    expect(fresh.SHAPED_TERRAIN.get("krakowskie-2-0")).toEqual(WHOLE().terrain.get("krakowskie-2-0"));
  });
});
