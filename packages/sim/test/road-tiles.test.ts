import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { LUBLIN_MAP_CHUNKS } from "../src/content/lublin/map-table";
import { type RoadChain, ROAD_CHAINS, chainsOf, streetChainsOf, wholeMapChains } from "../src/content/lublin/roads";
import type { LublinChunkData } from "../src/content/lublin/types";
import { SEGMENT_REACH, footGroundAt } from "../src/world/vehicle/foot-zones";
import { surfacesAt } from "../src/content/lublin/surfaces";

/*
 * The streets by map tile (ADR-0115 B3b2): a street's chains read the content of the chunks the
 * tiles' `map` layer lists it in, the whole street, and of no other, so with only some tiles in
 * memory a chunk's chains have the points, ends, lanes and way of the whole map's (41 of the 143
 * chains cross a tile's edge, 40 car chains run along a street of several lane counts), and a
 * chunk whose street is not all loaded fails out loud instead of giving a chain cut at a seam.
 */

const INDEX = new Set(["id", "district", "bounds"]);

/** A chunk of a tile not in memory: what the index tells of it, every other field an error naming it. */
const absent = (c: LublinChunkData): LublinChunkData =>
  new Proxy({ id: c.id, district: c.district, bounds: c.bounds } as LublinChunkData, {
    get: (t, key) => {
      if (typeof key === "symbol" || INDEX.has(key)) return Reflect.get(t, key);
      throw new Error(`chunk ${c.id}: its tile is not loaded, ${String(key)} read`);
    },
  });

/** The names of the streets carrying traffic a chunk lists, as the map's layer names them. */
const namesOf = (c: LublinChunkData): Set<string> => new Set(ROAD_CHAINS.filter((r) => chainsOf(c).includes(r)).map((r) => r.name));
/** The chunks listing a street of one of these names: what a chunk's chains may read. */
const reachOf = (names: ReadonlySet<string>): Set<string> => new Set(LUBLIN_MAP_CHUNKS.filter((m) => m.streets.some((s) => names.has(s.name))).map((m) => m.id));
const plain = (rs: readonly RoadChain[]) => rs.map((r) => ({ ...r }));

describe("the streets by map tile (ADR-0115 B3b2)", () => {
  it("makes every chain the pass over the whole map at once makes, in its order", () => {
    expect(ROAD_CHAINS.length).toBeGreaterThan(100);
    expect(plain(ROAD_CHAINS)).toEqual(plain(wholeMapChains()));
  });

  it("gives every chunk the whole map's chains of its streets, with only the chunks listing them loaded", () => {
    for (const c of MAP_CHUNKS) {
      const names = new Set(wholeMapChains([c]).map((r) => r.name));
      const want = ROAD_CHAINS.filter((r) => names.has(r.name));
      expect(chainsOf(c), c.id).toEqual(want);
      const reach = reachOf(names);
      const part = MAP_CHUNKS.map((k) => (k === c || reach.has(k.id) ? k : absent(k)));
      const own = streetChainsOf(part, LUBLIN_MAP_CHUNKS).of(part[MAP_CHUNKS.indexOf(c)]!);
      expect(plain(own), c.id).toEqual(plain(want));
    }
  });

  it("fails out loud on a chunk whose street is not all loaded, rather than cutting its chains at a seam", () => {
    const c = MAP_CHUNKS.find((k) => k.id === "krakowskie-2-0")!;
    const far = [...reachOf(namesOf(c))].filter((id) => id !== c.id);
    expect(far.length).toBeGreaterThan(0);
    for (const id of far) {
      const part = MAP_CHUNKS.map((k) => (k.id === id ? absent(k) : k));
      expect(() => streetChainsOf(part, LUBLIN_MAP_CHUNKS).of(part[MAP_CHUNKS.indexOf(c)]!), id).toThrow(`chunk ${id}: its tile is not loaded`);
    }
  });

  it("fails out loud on a chunk whose street the map layer does not name there, or on a layer's chunk not in the table", () => {
    // The reviews of #1406: a layer's entry missing or out of date would cut the street's chains short without a word.
    for (const id of ["krakowskie-2-0", "podzamcze-1-1"]) {
      const c = MAP_CHUNKS.find((k) => k.id === id)!;
      const name = [...namesOf(c)][0]!;
      const layer = LUBLIN_MAP_CHUNKS.map((m) => (m.id === id ? { ...m, streets: m.streets.filter((s) => s.name !== name) } : m));
      expect(() => streetChainsOf(MAP_CHUNKS, layer).of(c), id).toThrow(`street ${name}: chunk ${id} has a piece of it, but the map layer does not name it there`);
      // Through a neighbour's `near` and the whole map's list as well.
      expect(() => streetChainsOf(MAP_CHUNKS, layer).near(c.bounds, 1), id).toThrow(`street ${name}: chunk ${id}`);
      expect(() => streetChainsOf(MAP_CHUNKS, layer).all(), id).toThrow(`street ${name}: chunk ${id}`);
    }
    const stray = [...LUBLIN_MAP_CHUNKS, { ...LUBLIN_MAP_CHUNKS[0]!, id: "nowhere-9-9" }];
    expect(() => streetChainsOf(MAP_CHUNKS, stray).of(MAP_CHUNKS[0]!)).toThrow("map layer: chunk nowhere-9-9 names streets, but the city's table has no such chunk");
  });

  it("finds near a box every chain with a point within the reach, in the whole map's order", () => {
    const chains = streetChainsOf(MAP_CHUNKS, LUBLIN_MAP_CHUNKS);
    const all = chains.all();
    for (const c of MAP_CHUNKS) {
      const b = c.bounds;
      const box = { minX: b.minX + 37, maxX: b.minX + 61, minZ: b.minZ + 23, maxZ: b.minZ + 47 };
      const want = all.filter((r) => r.points.some(([x, z]) => x >= box.minX - SEGMENT_REACH && x <= box.maxX + SEGMENT_REACH && z >= box.minZ - SEGMENT_REACH && z <= box.maxZ + SEGMENT_REACH));
      const got = chains.near(box, SEGMENT_REACH);
      expect(want.filter((r) => !got.includes(r)), c.id).toEqual([]);
      expect(got.map((r) => all.indexOf(r)), c.id).toEqual(got.map((r) => all.indexOf(r)).sort((p, q) => p - q));
    }
  });

  it("keeps the map's streets within the reach the chains are found by", () => {
    // What `chainsNear`, `foot-zones.ts` and the reach of a street rest on, so a new district breaking it fails here, not by a chain off main.
    let off = 0;
    let half = 0;
    let unnamed = 0;
    for (const c of MAP_CHUNKS) {
      const b = c.bounds;
      for (const s of c.streets) {
        if (!s.name) unnamed++;
        for (let i = 0; i + 1 < s.line.length; i += 2) off = Math.max(off, b.minX - s.line[i]!, s.line[i]! - b.maxX, b.minZ - s.line[i + 1]!, s.line[i + 1]! - b.maxZ);
        for (const h of s.half ?? []) half = Math.max(half, h);
      }
    }
    expect(off).toBeLessThanOrEqual(0.01);
    expect(unnamed).toBe(0);
    expect(half + 0.3).toBeLessThanOrEqual(SEGMENT_REACH);
  });

  it("tells the ground for feet from the chains near a cell as from the grid over the whole map", () => {
    // The reference: every segment of every chain in cells of 20 m, built at once (before B3b2).
    const grid = new Map<string, { a: readonly [number, number]; b: readonly [number, number]; reach: number; cars: boolean }[]>();
    for (const c of ROAD_CHAINS) {
      for (let i = 0; i + 1 < c.points.length; i++) {
        const [a, b] = [c.points[i]!, c.points[i + 1]!];
        const ends = [c.half[i]!, c.half[i + 1]!].map(([l, r]) => Math.max(l, r));
        const reach = (ends[0]! + ends[1]!) / 2 || 3;
        const pad = reach + 0.3;
        for (let cx = Math.floor((Math.min(a[0], b[0]) - pad) / 20); cx <= Math.floor((Math.max(a[0], b[0]) + pad) / 20); cx++) {
          for (let cz = Math.floor((Math.min(a[1], b[1]) - pad) / 20); cz <= Math.floor((Math.max(a[1], b[1]) + pad) / 20); cz++) {
            const list = grid.get(`${cx},${cz}`) ?? [];
            list.push({ a, b, reach, cars: c.use === "cars" });
            grid.set(`${cx},${cz}`, list);
          }
        }
      }
    }
    const distance = (s: { a: readonly [number, number]; b: readonly [number, number] }, x: number, z: number): number => {
      const [dx, dz] = [s.b[0] - s.a[0], s.b[1] - s.a[1]];
      const l = dx * dx + dz * dz;
      const t = l > 0 ? Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / l)) : 0;
      return Math.hypot(x - (s.a[0] + dx * t), z - (s.a[1] + dz * t));
    };
    // `footGroundAt` over the whole map's grid: the first segment near a point off the carriageway tells its use, so the order counts.
    const nearAt = (x: number, z: number) => (grid.get(`${Math.floor(x / 20)},${Math.floor(z / 20)}`) ?? []).filter((s) => distance(s, x, z) <= s.reach + 0.3);
    const reference = (x: number, z: number): boolean => {
      const cell = nearAt(x, z);
      const surfaces = surfacesAt(x, z);
      if (surfaces.some((s) => s === "road" || s === "crossing")) return !cell.some((s) => s.cars) && cell.length > 0;
      if (surfaces.some((s) => ["sidewalk", "footway", "steps", "grass"].includes(s))) return true;
      return cell.length > 0 && !cell[0]!.cars;
    };
    // Points near segments of both uses: where a cell's segments in another order would answer otherwise.
    let mixed = 0;
    for (const c of MAP_CHUNKS) {
      const b = c.bounds;
      for (let x = b.minX + 0.7; x < b.maxX; x += 2.9) {
        for (let z = b.minZ + 0.7; z < b.maxZ; z += 2.9) {
          const want = reference(x, z);
          if (footGroundAt(x, z) !== want) expect(footGroundAt(x, z), `${x},${z}`).toBe(want);
          if (new Set(nearAt(x, z).map((s) => s.cars)).size > 1) mixed++;
        }
      }
    }
    expect(mixed).toBeGreaterThan(0);
  });
});
