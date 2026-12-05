import { afterEach, describe, expect, it, vi } from "vitest";
import type { TerrainGrid } from "@seki/core";
import { type LublinTables, hasLublinTables, lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinChunkData } from "../src/content/lublin/types";
import { SHAPED_TERRAIN, groundY, surfaceY } from "../src/content/lublin/terrain";
import { TERRAIN_RANGE } from "../src/content/lublin/terrain-items";

/*
 * The terrain by map tile (ADR-0115 B3b): a chunk's terrain reads the content of the chunks within
 * `TERRAIN_RANGE` of it and of no other, so with only some tiles in memory the chunks inside them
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
const absent = (c: LublinChunkData): LublinChunkData =>
  new Proxy({ id: c.id, district: c.district, bounds: c.bounds } as LublinChunkData, {
    get: (t, key) => {
      if (typeof key === "symbol" || INDEX.has(key)) return Reflect.get(t, key);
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

/** The chunks within `TERRAIN_RANGE` of a chunk: the content its terrain may read. */
const rangeOf = (id: string): Set<string> => new Set(CITY.chunks.filter((c) => gap(c.bounds, byId(id).bounds) <= TERRAIN_RANGE).map((c) => c.id));
/** The chunks under the game's places the terrain's own lists read when they load (the pads' heights: Alchemia's terraces, the car wash, the rooms, Trasa Podziemna). */
const PLACES = ["krakowskie-2-0", "krakowskie-2-1", "stare-miasto-0-0", "stare-miasto-0-1"];

describe("the terrain by map tile (ADR-0115 B3b)", () => {
  it("reads at load only the chunks under the game's places, and for a chunk only those within its range", async () => {
    expect(hasLublinTables()).toBe(true);
    const read = new Set<string>();
    const fresh = await freshTerrain({ ...CITY, chunks: CITY.chunks.map((c) => watched(c, read)) });
    expect([...read].filter((id) => !PLACES.includes(id))).toEqual([]);
    // The two reaching farthest on the map of 5.12 (693 m), and one of Nabrzeże, reading its own district alone.
    for (const id of ["stare-miasto-0-0", "podzamcze-2-2", "nabrzeze-1-1"]) {
      read.clear();
      const again = await freshTerrain({ ...CITY, chunks: CITY.chunks.map((c) => watched(c, read)) });
      read.clear();
      expect(again.SHAPED_TERRAIN.get(id), id).toEqual(SHAPED_TERRAIN.get(id));
      const range = rangeOf(id);
      expect([...read].filter((k) => !range.has(k)), id).toEqual([]);
    }
    void fresh;
  });

  it("gives the chunks inside the tiles loaded round a start the whole city's terrain, with the rest of the city not loaded", async () => {
    // Teleported to Nabrzeże: its tiles and the places' chunks in memory, the rest of the city not.
    const start = byId("nabrzeze-1-1").bounds;
    const loaded = new Set([...CITY.chunks.filter((c) => gap(c.bounds, start) <= TERRAIN_RANGE).map((c) => c.id), ...PLACES]);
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

  it("fails out loud on a chunk whose neighbourhood is not loaded", async () => {
    const neighbour = CITY.chunks.find((c) => c.id !== "krakowskie-2-0" && !PLACES.includes(c.id) && gap(c.bounds, byId("krakowskie-2-0").bounds) === 0)!;
    const fresh = await freshTerrain({ ...CITY, chunks: CITY.chunks.map((c) => (c === neighbour ? absent(c) : c)) });
    expect(() => fresh.SHAPED_TERRAIN.get("krakowskie-2-0")).toThrow(`chunk ${neighbour.id}: its tile is not loaded`);
  });
});
