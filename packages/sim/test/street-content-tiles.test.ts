import { afterEach, describe, expect, it, vi } from "vitest";
import { type LublinTables, lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinChunkData } from "../src/content/lublin/types";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { CAR_PARKS_LISTED, CAR_PARK_SIDE, KERB_PARKS_LISTED, KERB_PARK_KINDS, KERB_PARK_SIDE, carParkBox } from "../src/content/lublin/car-parks";
import { KEPT_WAY_REACH, clearOfKeptWays } from "../src/content/kept-ways";
import { offKerbParks, onKerbPark } from "../src/content/crowd-kerb-parks";
import { parkingShift } from "../src/content/traffic-parking";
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
      for (const w of c.serviceWays ?? []) (worst.ways = Math.max(worst.ways, off(c.bounds, w.line))), (worst.wayRoom = Math.max(worst.wayRoom, w.width / 2 + 0.5));
      for (const w of c.footWays ?? []) (worst.ways = Math.max(worst.ways, off(c.bounds, w.line))), (worst.wayRoom = Math.max(worst.wayRoom, w.width / 2, 1.25));
      for (const p of c.pois) worst.pois = Math.max(worst.pois, off(c.bounds, [p.x, p.z]));
    }
    expect(worst.listing).toBeLessThanOrEqual(0.01);
    expect(worst.side).toBeLessThanOrEqual(CAR_PARK_SIDE);
    expect(worst.kerbSide).toBeLessThanOrEqual(KERB_PARK_SIDE);
    expect(worst.ways).toBeLessThanOrEqual(0.01);
    expect(worst.wayRoom).toBeLessThanOrEqual(KEPT_WAY_REACH);
    expect(worst.pois).toBeLessThanOrEqual(0.01);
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
