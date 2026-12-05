import { afterEach, describe, expect, it, vi } from "vitest";
import { type LublinTables, lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinChunkData, LublinPropTable } from "../src/content/lublin/types";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { LUBLIN_MAP_CHUNKS } from "../src/content/lublin/map-table";
import { BARRIER_CELL, BARRIER_REACH, barriersAmong, barriersNear, offBarriers, solidSegmentsOf } from "../src/content/crowd-barriers";
import { FARA_FOUNDATIONS, FARA_RUINS_BOX } from "../src/content/fara-holo-plan";
import { FARA_RUIN_IDS } from "../src/content/lublin/fara-pad";
import { LUBLIN_CHUNKS, LUBLIN_STREET_PROPS } from "../src/content/lublin";
import { LUBLIN_CONSTRUCTION_SITES, withSitePieces } from "../src/content/lublin/construction";
import { decodePropTable } from "../src/content/lublin/props";
import { LUBLIN_PROP_TABLE } from "../src/content/lublin/prop-table";
import { TARG_RADIOS, VENUE_OVERHANG, venueNear } from "../src/content/district-targ";

/*
 * The street's scenery by map tile (ADR-0115 B3b2b): the barriers a crowd's loop keeps off, the parish church's
 * foundations, the market's speakers and the street furniture come from the chunks near what asks for them, or from
 * the tiles' `map` layer, in the order of the pass over the whole map, so with only the tiles round a place in memory
 * the answers there are the whole city's, and a missing neighbour fails out loud. Each case with a part of the city
 * loads the modules in a graph of their own over the tables it sets, and puts the city's back.
 */

type Bounds = LublinChunkData["bounds"];
type Pt = readonly [number, number];
const CITY = lublinTables();
const INDEX = new Set(["id", "district", "bounds"]);
const gap = (a: Bounds, b: Bounds): number => Math.max(0, a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);
const byId = (id: string): LublinChunkData => CITY.chunks.find((c) => c.id === id)!;
const notLoaded = (id: string, what: string) => new Error(`chunk ${id}: its tile is not loaded, ${what} read`);

const absent = (c: LublinChunkData): LublinChunkData =>
  new Proxy({ id: c.id, district: c.district, bounds: c.bounds } as LublinChunkData, {
    get: (t, key) => {
      if (typeof key === "symbol" || INDEX.has(key)) return Reflect.get(t, key);
      throw notLoaded(c.id, String(key));
    },
  });
const watched = (c: LublinChunkData, read: Set<string>): LublinChunkData =>
  new Proxy(c, { get: (t, key) => (typeof key === "string" && !INDEX.has(key) && read.add(c.id), Reflect.get(t, key)) });
/** The furniture table with the rows of the chunks not loaded (by `loaded`) an error naming them, or noted in `read`. */
const propsOf = (loaded: (id: string) => boolean, read?: Set<string>): LublinPropTable =>
  new Proxy(CITY.props, {
    get: (t, key) => {
      if (typeof key === "string" && key in t) {
        read?.add(key);
        if (!loaded(key)) throw notLoaded(key, "props");
      }
      return Reflect.get(t, key);
    },
  });
/** The city with only the chunks `loaded` names in memory. */
const partOf = (loaded: ReadonlySet<string>): LublinTables => ({ ...CITY, chunks: CITY.chunks.map((k) => (loaded.has(k.id) ? k : absent(k))), props: propsOf((id) => loaded.has(id)) });

/** The modules over `tables`, in a graph of their own. */
const fresh = async (tables: LublinTables) => {
  setLublinTables(tables);
  vi.resetModules();
  return {
    barriers: await import("../src/content/crowd-barriers"),
    fara: await import("../src/content/fara-holo-plan"),
    lublin: await import("../src/content/lublin"),
  };
};
afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

/** The chunks under the game's places whose terrain the modules' imports read. */
const PLACES = ["krakowskie-2-0", "krakowskie-2-1", "stare-miasto-0-0", "stare-miasto-0-1"];
/** How far from a chunk a loop in it reads barriers (m): the 16 m cell holding a point at its edge, and the barriers' reach from the cell. */
const BARRIER_RANGE = BARRIER_CELL + BARRIER_REACH + 0.01;

/** Loops across a chunk: rings in from its edges both ways round, and little ones on a lattice over it. */
const loopsIn = (b: Bounds, step: number): Pt[][] => {
  const out: Pt[][] = [];
  for (const m of [3, 20]) {
    const ring: Pt[] = [[b.minX + m, b.minZ + m], [b.maxX - m, b.minZ + m], [b.maxX - m, b.maxZ - m], [b.minX + m, b.maxZ - m]];
    out.push(ring, [...ring].reverse());
  }
  for (let x = b.minX + 0.7; x < b.maxX - 4; x += step) for (let z = b.minZ + 0.7; z < b.maxZ - 3; z += step) out.push([[x, z], [x + 4, z], [x + 4, z + 3], [x, z + 3]]);
  return out;
};

/** The old lookup of a market's speaker: every chunk's content, the venue nearest the point within 3 m, the first at the same distance. */
const venueAmong = (chunks: readonly LublinChunkData[], kind: string, x: number, z: number) => {
  let best: { x: number; z: number; kind: string; label: string; d: number } | null = null;
  for (const c of chunks)
    for (const b of c.buildings)
      for (const v of b.venues ?? []) {
        const [vx, vz] = [b.x + v.x, b.z + v.z];
        const d = Math.hypot(vx - x, vz - z);
        if (v.kind === kind && d < 3 && (!best || d < best.d)) best = { x: vx, z: vz, kind: v.kind, label: v.name, d };
      }
  return best && { x: best.x, z: best.z, kind: best.kind, label: best.label };
};

describe("the street's scenery by map tile (ADR-0115 B3b2b)", () => {
  it("keeps the barriers, the foundations and the venues within the reaches they are found by", () => {
    // What the cells, `FARA_RUINS_BOX` and `venueNear` rest on, so a new district breaking it fails here, not by an answer off main.
    const worst = { barrier: 0, venue: 0 };
    let runs = 0;
    for (const c of MAP_CHUNKS) {
      const b = c.bounds;
      const off = (x: number, z: number) => Math.max(0, b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ);
      for (const r of c.barriers ?? []) {
        for (let i = 0; i + 1 < r.line.length; i += 2) worst.barrier = Math.max(worst.barrier, off(r.line[i]!, r.line[i + 1]!));
        if (!FARA_RUIN_IDS.includes(r.id)) continue;
        runs++;
        for (let i = 0; i + 1 < r.line.length; i += 2) {
          const [x, z] = [r.line[i]!, r.line[i + 1]!];
          expect(x >= FARA_RUINS_BOX.minX && x <= FARA_RUINS_BOX.maxX && z >= FARA_RUINS_BOX.minZ && z <= FARA_RUINS_BOX.maxZ, `${r.id} ${x},${z}`).toBe(true);
        }
      }
      for (const h of c.buildings) for (const v of h.venues ?? []) worst.venue = Math.max(worst.venue, off(h.x + v.x, h.z + v.z));
    }
    expect(runs).toBe(FARA_FOUNDATIONS.length);
    expect(worst.barrier).toBeLessThanOrEqual(0.01);
    expect(worst.venue).toBeLessThanOrEqual(VENUE_OVERHANG);
  });

  it("moves loops off the barriers from the cells as from the grid over the whole map", () => {
    const whole = barriersAmong(MAP_CHUNKS);
    let moved = 0;
    const check = (loop: readonly Pt[], what: string) => {
      const want = offBarriers(loop, whole);
      if (want.length !== loop.length || want.some((p, i) => p[0] !== loop[i]![0] || p[1] !== loop[i]![1])) moved++;
      const got = offBarriers(loop);
      if (JSON.stringify(got) !== JSON.stringify(want)) expect(got, what).toEqual(want);
    };
    for (const c of MAP_CHUNKS) for (const loop of loopsIn(c.bounds, 9.1)) check(loop, `${c.id} ${loop[0]}`);
    // Along every solid barrier, a strip on either side at the distances a loop moves from and in a cell's reach.
    for (const c of MAP_CHUNKS) {
      for (const { a, b } of solidSegmentsOf(c)) {
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        if (len < 0.5) continue;
        const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
        for (const d of [-2.2, -1.3, 1.3, 2.2]) {
          const at = (s: number, o: number): Pt => [a.x + ux * s - uz * (d + o), a.z + uz * s + ux * (d + o)];
          check([at(-1, 0), at(len + 1, 0), at(len + 1, Math.sign(d) * 2), at(-1, Math.sign(d) * 2)], `${c.id} ${a.x},${a.z} ${d}`);
        }
      }
    }
    expect(moved).toBeGreaterThan(1000);
  });

  it("decodes each chunk's furniture as the whole table's decoding, in any order of first asking", async () => {
    const whole = withSitePieces(decodePropTable(LUBLIN_PROP_TABLE), LUBLIN_CHUNKS, LUBLIN_CONSTRUCTION_SITES);
    const ids = Object.keys(whole);
    expect(Object.keys(LUBLIN_STREET_PROPS)).toEqual(ids);
    expect(Object.entries(LUBLIN_STREET_PROPS)).toEqual(Object.entries(whole));
    const middle = [...ids.slice(ids.length / 2), ...ids.slice(0, ids.length / 2)];
    for (const order of [[...ids].reverse(), middle]) {
      const { lublin } = await fresh(CITY);
      for (const id of order) expect(lublin.LUBLIN_STREET_PROPS[id], id).toEqual(whole[id]);
      expect(Object.keys(lublin.LUBLIN_STREET_PROPS)).toEqual(ids);
    }
  });

  it("finds a market's speaker in the map layer as among every chunk's content", () => {
    let found = 0;
    const tries: Pt[] = [];
    for (const c of MAP_CHUNKS) for (const b of c.buildings) for (const v of b.venues ?? []) for (const [dx, dz] of [[0, 0], [1.9, 0.7], [-2.6, 1.1], [0.4, -2.95]] as const) tries.push([b.x + v.x + dx, b.z + v.z + dz]);
    for (const [x, z] of tries) {
      for (const kind of ["fast-food", "bar"]) {
        const want = venueAmong(MAP_CHUNKS, kind, x, z);
        if (want) found++;
        expect(venueNear(LUBLIN_MAP_CHUNKS, kind, x, z), `${kind} ${x},${z}`).toEqual(want);
      }
    }
    expect(found).toBeGreaterThan(100);
    expect(TARG_RADIOS.map((r) => r.label)).toHaveLength(3);
  });

  it("reads no chunk's content at load", async () => {
    const read = new Set<string>();
    await fresh({ ...CITY, chunks: CITY.chunks.map((c) => watched(c, read)), props: propsOf(() => true, read) });
    expect([...read].filter((id) => !PLACES.includes(id))).toEqual([]);
  });

  it("answers in a chunk as the whole city does, with only the chunks within its range loaded", async () => {
    // The Fara's chunk, the markets' and Nabrzeże's, Krakowskie's corner.
    for (const id of ["stare-miasto-1-1", "podzamcze-1-1", "nabrzeze-1-1", "krakowskie-0-0"]) {
      const c = byId(id);
      const loaded = new Set([...CITY.chunks.filter((k) => gap(k.bounds, c.bounds) <= BARRIER_RANGE).map((k) => k.id), ...PLACES]);
      expect(loaded.size, id).toBeLessThan(CITY.chunks.length);
      const part = await fresh(partOf(loaded));
      for (const loop of loopsIn(c.bounds, 13.3)) expect(part.barriers.offBarriers(loop), `${id} ${loop[0]}`).toEqual(offBarriers(loop));
      expect(part.lublin.LUBLIN_STREET_PROPS[id], id).toEqual(LUBLIN_STREET_PROPS[id]);
    }
    const fara = new Set(CITY.chunks.filter((k) => gap(k.bounds, FARA_RUINS_BOX) === 0).map((k) => k.id));
    expect([...fara]).toEqual(["stare-miasto-1-1"]);
    expect((await fresh(partOf(fara))).fara.FARA_FOUNDATIONS).toEqual(FARA_FOUNDATIONS);
  });

  it("gives a point every barrier within reach, as the grid over the whole map does", () => {
    // The cells' contract (`BarriersNear`): every segment whose box comes within `BARRIER_REACH` of the point, at a cell's edges too.
    const whole = barriersAmong(MAP_CHUNKS);
    const within = (near: typeof whole, x: number, z: number) => {
      const out: string[] = [];
      near(x, z, (a, b) => {
        if (Math.max(Math.min(a.x, b.x) - x, x - Math.max(a.x, b.x), Math.min(a.z, b.z) - z, z - Math.max(a.z, b.z)) <= BARRIER_REACH) out.push(`${a.x},${a.z},${b.x},${b.z}`);
      });
      return [...new Set(out)].sort();
    };
    let seen = 0;
    for (const c of MAP_CHUNKS) {
      for (const { a, b } of solidSegmentsOf(c)) {
        for (const [x, z] of [[a.x, a.z], [b.x, b.z]]) {
          for (const d of [-2.2, -1.6, 1.6, 2.2]) {
            for (const [px, pz] of [[x! + d, z!], [x!, z! + d]] as const) {
              const want = within(whole, px, pz);
              seen += want.length;
              const got = within(barriersNear, px, pz);
              if (got.join() !== want.join()) expect(got, `${px},${pz}`).toEqual(want);
            }
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(5000);
  });

  it("finds a barrier across a gap between chunks, and the foundations in the table's order (cases made by hand)", async () => {
    // Chunks 2 m apart: a wall just inside the east one, 2 m from a point in a cell that does not meet it.
    const chunk = (id: string, minX: number, maxX: number, barriers: LublinChunkData["barriers"]) => ({ id, district: "kanal", bounds: { minX, maxX, minZ: 0, maxZ: 100 }, barriers }) as unknown as LublinChunkData;
    const wall = (id: string, line: number[]) => ({ id, kind: "wall" as const, height: 2, line });
    const gapCity = [chunk("stare-miasto-0-0", 0, 95, []), chunk("stare-miasto-1-0", 97, 200, [wall("w1", [97.5, 10, 97.5, 60])])];
    const hand = await fresh({ chunks: gapCity, props: {}, map: [] });
    const visited = (x: number, z: number) => {
      const out: number[] = [];
      hand.barriers.barriersNear(x, z, (a) => out.push(a.x));
      return out;
    };
    expect(visited(95.5, 30)).toEqual([97.5]);
    // The foundations split over two chunks of the table: the first chunk's runs first, each chunk's whole.
    const [nave, pier] = FARA_RUIN_IDS as [string, string];
    const faraCity = [chunk("stare-miasto-0-0", 600, 670, [wall(nave, [660, 30, 670, 30, 670, 50])]), chunk("stare-miasto-1-0", 670, 760, [wall(pier, [672, 40, 673, 40]), wall(nave, [670, 30, 690, 30])])];
    const fara = await fresh({ chunks: faraCity, props: {}, map: [] });
    expect(fara.fara.FARA_FOUNDATIONS).toEqual([
      [[660, 30], [670, 30], [670, 50]],
      [[672, 40], [673, 40]],
      [[670, 30], [690, 30]],
    ]);
  });

  it("takes the first venue in the city's order of two at the same distance (a layer made by hand)", () => {
    const layerChunk = (id: string, minX: number, x: number) =>
      ({ id, district: "targ", bounds: { minX, maxX: minX + 10, minZ: 0, maxZ: 10 }, ground: [], streets: [], buildings: [{ x, z: 5, outline: [], use: "retail", venues: [{ x: 0, z: 0, kind: "fast-food", name: id, color: "#fff" }] }] }) as unknown as (typeof LUBLIN_MAP_CHUNKS)[number];
    const layer = [layerChunk("podzamcze-0-0", 0, 9), layerChunk("podzamcze-1-0", 10, 11)];
    expect(venueNear(layer, "fast-food", 10, 5)?.label).toBe("podzamcze-0-0");
    expect(venueNear([...layer].reverse(), "fast-food", 10, 5)?.label).toBe("podzamcze-1-0");
  });

  it("fails out loud where a chunk it needs is not loaded", async () => {
    const c = byId("stare-miasto-1-1");
    const neighbour = CITY.chunks.find((k) => k !== c && gap(k.bounds, c.bounds) === 0 && !PLACES.includes(k.id))!;
    const part = await fresh(partOf(new Set(CITY.chunks.filter((k) => k !== neighbour).map((k) => k.id))));
    expect(() => loopsIn(c.bounds, 7.7).forEach((loop) => part.barriers.offBarriers(loop))).toThrow(`chunk ${neighbour.id}: its tile is not loaded`);
    expect(() => part.lublin.LUBLIN_STREET_PROPS[neighbour.id]).toThrow(`chunk ${neighbour.id}: its tile is not loaded, props read`);
    const noFara = await fresh(partOf(new Set(CITY.chunks.filter((k) => k !== c).map((k) => k.id))));
    expect(() => noFara.fara.FARA_FOUNDATIONS.length).toThrow(`chunk ${c.id}: its tile is not loaded`);
  });
});
