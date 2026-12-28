import { afterEach, describe, expect, it, vi } from "vitest";
import { type LublinTables, lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinCarParkData, LublinChunkData } from "../src/content/lublin/types";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { CAR_PARKS_LISTED, CAR_PARK_SIDE, KERB_PARKS_LISTED, KERB_PARK_KINDS, KERB_PARK_SIDE, carParkBox } from "../src/content/lublin/car-parks";
import { KEPT_WAY_REACH, clearOfKeptWays, clearOfWaysAmong, keptWaysOf } from "../src/content/kept-ways";
import { KERB_STRIP_REACH, kerbStripReach, offKerbParks, onKerbPark, onKerbParkAmong, pushOffAmong, stripOf, stripPlace } from "../src/content/crowd-kerb-parks";
import { chunkReach } from "../src/content/lublin/chunk-reach";
import { kerbRingOf, parkingShift, shiftAmong } from "../src/content/traffic-parking";
import { ROAD_CHAINS } from "../src/content/lublin/roads";
import { REMEMBRANCE_PLACES, remembrancePlacesNear } from "../src/content/remembrance";
import { chainsOf } from "../src/content/lublin/roads";

/*
 * The street's content by map tile (ADR-0115 B3b2): the car parks, kerb strips, service roads,
 * footways and stumbling stones a place asks for come from the chunks near it, in the order of the
 * pass over the whole map, so with only the tiles round a place in memory the answers there are the
 * whole city's, and a missing neighbour fails out loud. Each case loads the modules in a graph of
 * their own over the tables it sets, and puts the city's back.
 */

type Bounds = LublinChunkData["bounds"];
const CITY = lublinTables();
const INDEX = new Set(["id", "district", "bounds"]);
const gap = (a: Bounds, b: Bounds): number => Math.max(0, a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);
const byId = (id: string): LublinChunkData => CITY.chunks.find((c) => c.id === id)!;

const absent = (c: LublinChunkData): LublinChunkData =>
  new Proxy({ id: c.id, district: c.district, bounds: c.bounds } as LublinChunkData, {
    get: (t, key) => {
      if (typeof key === "symbol" || INDEX.has(key)) return Reflect.get(t, key);
      throw new Error(`chunk ${c.id}: its tile is not loaded, ${String(key)} read`);
    },
  });
const watched = (c: LublinChunkData, read: Set<string>): LublinChunkData =>
  new Proxy(c, { get: (t, key) => (typeof key === "string" && !INDEX.has(key) && read.add(c.id), Reflect.get(t, key)) });

/** The modules over `tables`, in a graph of their own. */
const fresh = async (tables: LublinTables) => {
  setLublinTables(tables);
  vi.resetModules();
  return {
    kerb: await import("../src/content/crowd-kerb-parks"),
    parking: await import("../src/content/traffic-parking"),
    kept: await import("../src/content/kept-ways"),
    remembrance: await import("../src/content/remembrance"),
    roads: await import("../src/content/lublin/roads"),
  };
};
afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

/** The chunks under the game's places whose terrain the modules' imports read (Alchemia's plaza for the memorial). */
const PLACES = ["krakowskie-2-0", "krakowskie-2-1", "stare-miasto-0-0", "stare-miasto-0-1"];
/**
 * How far from a chunk the answers for points in it read (m): a 32 m cell, a strip's reach of 2 m,
 * a kerb strip's side (`KERB_PARK_SIDE`) to the chunk first listing it, and its side again to the
 * chunks that chunk checks for an earlier listing.
 */
const RANGE = 32 + 2 + 2 * KERB_PARK_SIDE;

describe("the street's content by map tile (ADR-0115 B3b2)", () => {
  it("keeps each car park once, from its first listing, as the pass over the whole map", () => {
    const whole = [...new Map(MAP_CHUNKS.flatMap((c) => c.carParks ?? []).map((p) => [p.id, p])).values()];
    expect(MAP_CHUNKS.flatMap((c) => CAR_PARKS_LISTED.own(c)).map((p) => p.id)).toEqual(whole.map((p) => p.id));
    expect(MAP_CHUNKS.flatMap((c) => KERB_PARKS_LISTED.own(c)).map((p) => p.id)).toEqual(whole.filter((p) => KERB_PARK_KINDS.has(p.kind)).map((p) => p.id));
    for (const c of MAP_CHUNKS) {
      const b = c.bounds;
      const box = { minX: b.minX + 40, maxX: b.minX + 90, minZ: b.minZ + 40, maxZ: b.minZ + 90 };
      const meets = (p: (typeof whole)[number]) => {
        const q = carParkBox(p);
        return q.minX <= box.maxX + 3 && q.maxX >= box.minX - 3 && q.minZ <= box.maxZ + 3 && q.maxZ >= box.minZ - 3;
      };
      expect(CAR_PARKS_LISTED.near(box, 3).map((p) => p.id), c.id).toEqual(whole.filter(meets).map((p) => p.id));
    }
  });

  describe("answers from the cells near a place as from the whole map's lists", () => {
    // The references: each function over the whole map's list, in its order, as before B3b2. Read once for the tests below
    // (one test asked all of them of the whole lattice and took up to 87% of the limit in CI).
    const listed = () => {
      const kerbs = MAP_CHUNKS.flatMap((c) => KERB_PARKS_LISTED.own(c));
      return {
        strips: kerbs.filter((p) => p.kind === "lane" || p.kind === "street_side").map(stripOf),
        ways: MAP_CHUNKS.flatMap((c) => keptWaysOf(c)),
        rings: kerbs.map(kerbRingOf),
      };
    };
    let kept: ReturnType<typeof listed> | undefined;
    const whole = () => (kept ??= listed());
    /** A lattice of points 4.1 m apart over the whole map, 1.1 m past every chunk's bounds. */
    const lattice = (at: (x: number, z: number) => void): void => {
      for (const { bounds: b } of MAP_CHUNKS) for (let x = b.minX - 1.1; x <= b.maxX + 1.1; x += 4.1) for (let z = b.minZ - 1.1; z <= b.maxZ + 1.1; z += 4.1) at(x, z);
    };
    /** At (x, z) both functions of the kerb strips give what the whole list gives. */
    const strip = (x: number, z: number): { on: boolean; pushed: boolean } => {
      const { strips } = whole();
      const on = onKerbParkAmong(x, z, strips);
      if (onKerbPark(x, z) !== on) expect(onKerbPark(x, z), `${x},${z}`).toBe(on);
      const loop: [number, number][] = [[x, z], [x + 0.3, z + 0.1], [x, z + 0.3]];
      const want = offKerbParks(loop, (p) => pushOffAmong(p, strips));
      expect(offKerbParks(loop), `${x},${z}`).toEqual(want);
      return { on, pushed: want[0]![0] !== x || want[0]![1] !== z };
    };

    it("the kerb strips, over the whole map", () => {
      let [onStrip, pushed] = [0, 0];
      lattice((x, z) => {
        const at = strip(x, z);
        if (at.on) onStrip++;
        if (at.pushed) pushed++;
      });
      // The lattice meets the strips and pushes points off them.
      expect([onStrip > 100, pushed > 100]).toEqual([true, true]);
    });

    it("the kept ways, over the whole map", () => {
      const { ways } = whole();
      let byWay = 0;
      lattice((x, z) => {
        const yaw = (x * 7 + z * 13) % 6.28;
        const clear = clearOfWaysAmong(x, z, yaw, "delivery", ways);
        if (!clear) byWay++;
        if (clearOfKeptWays(x, z, yaw, "delivery") !== clear) expect(clearOfKeptWays(x, z, yaw, "delivery"), `${x},${z}`).toBe(clear);
      });
      // It stands cars across the ways.
      expect(byWay).toBeGreaterThan(1000);
    });

    it("the kerb strips round their corners, and the roads' shift by the parking", () => {
      const { strips, rings } = whole();
      // Out to its reach: the points a cell finds the strip for by its margin, not its outline.
      for (const s of strips) for (const [vx, vz] of s.ring) for (const d of [0.5, 0.95, 1.5, 1.95]) for (const [x, z] of [[vx + d, vz], [vx - d, vz], [vx, vz + d], [vx, vz - d]] as const) strip(x, z);
      let shifted = 0;
      for (const r of ROAD_CHAINS) {
        const want = shiftAmong(r.points, 3, 2.5, rings);
        if (want !== 0) shifted++;
        expect(parkingShift(r.points, 3, 2.5), r.name).toBe(want);
      }
      expect(shifted).toBeGreaterThan(3);
    });
  });

  it("keeps the map's car parks, ways and stones within the reaches they are found by", () => {
    // What `listedOnce`, `kept-ways.ts` and `remembrancePlacesNear` rest on, so a new district breaking it fails here, not by an answer off main.
    const off = (b: Bounds, pts: readonly number[]) => {
      let far = 0;
      for (let i = 0; i + 1 < pts.length; i += 2) far = Math.max(far, b.minX - pts[i]!, pts[i]! - b.maxX, b.minZ - pts[i + 1]!, pts[i + 1]! - b.maxZ);
      return far;
    };
    const worst = { listing: 0, side: 0, kerbSide: 0, ways: 0, wayRoom: 0, pois: 0 };
    for (const c of MAP_CHUNKS) {
      for (const p of c.carParks ?? []) {
        const q = carParkBox(p);
        worst.listing = Math.max(worst.listing, gap(c.bounds, q));
        worst.side = Math.max(worst.side, q.maxX - q.minX, q.maxZ - q.minZ);
        if (KERB_PARK_KINDS.has(p.kind)) worst.kerbSide = Math.max(worst.kerbSide, q.maxX - q.minX, q.maxZ - q.minZ);
      }
      const service = (c.serviceWays ?? []).map((w) => [w, w.width / 2 + 0.5] as const);
      for (const [w, room] of [...service, ...(c.footWays ?? []).map((w) => [w, Math.max(w.width / 2, 1.25)] as const)]) {
        worst.ways = Math.max(worst.ways, off(c.bounds, w.line));
        worst.wayRoom = Math.max(worst.wayRoom, room);
      }
      for (const p of c.pois) worst.pois = Math.max(worst.pois, off(c.bounds, [p.x, p.z]));
    }
    expect(worst.listing).toBeLessThanOrEqual(0.01);
    expect(worst.side).toBeLessThanOrEqual(CAR_PARK_SIDE);
    expect(worst.kerbSide).toBeLessThanOrEqual(KERB_PARK_SIDE);
    expect(worst.ways).toBeLessThanOrEqual(0.01);
    expect(worst.wayRoom).toBeLessThanOrEqual(KEPT_WAY_REACH);
    expect(worst.pois).toBeLessThanOrEqual(0.01);
  });

  // ADR-0115 B3c6d1e step 6: a strip's place in the pass from its box and the chunks' bounds alone, its chunks found within
  // the data's reach of a cell. What it rests on is the import's (`chunkCarParks`): a car park listed whole in every chunk
  // whose bounds its box overlaps, edges apart, each chunk's in OSM order; a new import breaking it fails here.
  it("places each kerb strip in the pass by its box and the chunks' bounds, as its first listing does", () => {
    const osm = (id: string): number => "nwr".indexOf(id[0]!) * 1e10 + Number(id.slice(1));
    const listed = new Map<string, string[]>();
    for (const c of MAP_CHUNKS) {
      const ids = (c.carParks ?? []).map((p) => p.id);
      expect(ids, c.id).toEqual([...ids].sort((a, b) => osm(a) - osm(b)));
      for (const p of c.carParks ?? []) listed.set(p.id, [...(listed.get(p.id) ?? []), c.id]);
    }
    for (const c of MAP_CHUNKS) {
      for (const p of c.carParks ?? []) {
        const q = carParkBox(p);
        const over = MAP_CHUNKS.filter((k) => q.minX < k.bounds.maxX && k.bounds.minX < q.maxX && q.minZ < k.bounds.maxZ && k.bounds.minZ < q.maxZ);
        expect(over.map((k) => k.id), p.id).toEqual(listed.get(p.id));
      }
    }
    const strips = MAP_CHUNKS.flatMap((c) => KERB_PARKS_LISTED.own(c)).filter((p) => p.kind === "lane" || p.kind === "street_side");
    expect(strips.length).toBeGreaterThan(20);
    expect([...strips].sort((a, b) => stripPlace(a) - stripPlace(b)).map((p) => p.id)).toEqual(strips.map((p) => p.id));
    // Edges apart: a chunk before whose bound the box only touches lists it not; ids in OSM order, not as text (w9, w10).
    const chunk = (id: string, minX: number, maxX: number) => ({ id, district: "kanal", bounds: { minX, maxX, minZ: 0, maxZ: 100 } }) as unknown as LublinChunkData;
    const reach = chunkReach([chunk("a", 0, 100), chunk("b", 100, 200)]);
    const strip = (id: string, minX: number, maxX: number) => ({ id, kind: "lane", outline: [minX, 10, maxX, 10, maxX, 20, minX, 20] }) as LublinCarParkData;
    expect(stripPlace(strip("w1", 100, 150), reach)).toBeGreaterThan(stripPlace(strip("w2", 99, 150), reach));
    expect(stripPlace(strip("w10", 120, 150), reach)).toBeGreaterThan(stripPlace(strip("w9", 120, 150), reach));
    expect(stripPlace(strip("r1", 120, 150), reach)).toBeGreaterThan(stripPlace(strip("w9", 120, 150), reach));
  });

  it("finds a cell's kerb strips within the reach the data gives, rounded up to the metre", () => {
    const data = kerbStripReach(MAP_CHUNKS);
    expect(data, "KERB_STRIP_REACH is the map's kerbStripReach rounded up: set it so").toBeLessThanOrEqual(KERB_STRIP_REACH);
    expect(KERB_STRIP_REACH - data, "KERB_STRIP_REACH is the map's kerbStripReach rounded up: set it so").toBeLessThan(1);
    // A strip of a chunk (0..100) poking 20 m past its east edge: its grown box (2 m) is 22 m off it, and the sampling's half
    // diagonal on top, so a cell there is never missed.
    const lone = { id: "a", district: "kanal", bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 100 }, carParks: [{ id: "w1", kind: "lane", outline: [90, 10, 120, 10, 120, 20, 90, 20] }] } as unknown as LublinChunkData;
    expect(kerbStripReach([lone], 0.5)).toBeCloseTo(22 + Math.SQRT1_2 / 2, 9);
  });

  it("reads at load only the chunks under the game's places", async () => {
    const read = new Set<string>();
    await fresh({ ...CITY, chunks: CITY.chunks.map((c) => watched(c, read)) });
    expect([...read].filter((id) => !PLACES.includes(id))).toEqual([]);
  });

  it("answers in a chunk as the whole city does, with only the chunks within its range loaded", async () => {
    // Two chunks of Krakowskie's kerb strips (Peowiaków, Radziwiłłowska), Podzamcze's and Nabrzeże's, apart from the rest.
    for (const id of ["krakowskie-0-0", "krakowskie-1-1", "podzamcze-1-0", "nabrzeze-1-1"]) {
      const c = byId(id);
      const loaded = new Set([...CITY.chunks.filter((k) => gap(k.bounds, c.bounds) <= RANGE).map((k) => k.id), ...PLACES]);
      expect(loaded.size, id).toBeLessThan(CITY.chunks.length);
      const part = await fresh({ ...CITY, chunks: CITY.chunks.map((k) => (loaded.has(k.id) ? k : absent(k))) });
      const b = c.bounds;
      for (let x = b.minX + 0.4; x < b.maxX; x += 3.7) {
        for (let z = b.minZ + 0.4; z < b.maxZ; z += 3.7) {
          expect(part.kerb.onKerbPark(x, z), `${id} ${x},${z}`).toBe(onKerbPark(x, z));
          expect(part.kept.clearOfKeptWays(x, z, x - z, "van"), `${id} ${x},${z}`).toBe(clearOfKeptWays(x, z, x - z, "van"));
        }
      }
      for (const p of KERB_PARKS_LISTED.own(c)) {
        const ring = Array.from({ length: p.outline.length / 2 }, (_, i) => [p.outline[2 * i]! + 0.3, p.outline[2 * i + 1]! - 0.2] as const);
        expect(part.kerb.offKerbParks(ring), `${id} ${p.id}`).toEqual(offKerbParks(ring));
      }
      expect(part.remembrance.remembrancePlacesNear(b, 40), id).toEqual(remembrancePlacesNear(b, 40));
      expect(remembrancePlacesNear(b, 40), id).toEqual(REMEMBRANCE_PLACES.filter((r) => Math.hypot(Math.max(r.x0 - b.maxX, 0, b.minX - r.x1), Math.max(r.z0 - b.maxZ, 0, b.minZ - r.z1)) <= 40));
      // A street's lane beside a strip: the axis within the chunk's range, its strips from the chunks near it.
      for (const r of chainsOf(c)) {
        const axis = r.points.filter(([x, z]) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
        if (axis.length > 1) expect(part.parking.parkingShift(axis, 3, 2.5), `${id} ${r.name}`).toBe(parkingShift(axis, 3, 2.5));
      }
    }
  });

  it("fails out loud where a strip's chunk is not loaded", async () => {
    const c = byId("krakowskie-0-0");
    const neighbour = CITY.chunks.find((k) => k !== c && gap(k.bounds, c.bounds) === 0 && !PLACES.includes(k.id))!;
    const part = await fresh({ ...CITY, chunks: CITY.chunks.map((k) => (k === neighbour ? absent(k) : k)) });
    const b = c.bounds;
    expect(() => {
      for (let x = b.minX + 0.4; x < b.maxX; x += 7.3) for (let z = b.minZ + 0.4; z < b.maxZ; z += 7.3) part.kerb.onKerbPark(x, z);
    }).toThrow(`chunk ${neighbour.id}: its tile is not loaded`);
  });
});
