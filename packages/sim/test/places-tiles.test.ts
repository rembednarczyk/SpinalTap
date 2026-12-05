import { afterEach, describe, expect, it, vi } from "vitest";
import { type GroundPoint, pointInRingEvenOdd } from "@seki/core";
import { type LublinTables, lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinBuildingData, LublinChunkData } from "../src/content/lublin/types";
import { BUILDING_OVERHANG, MAP_CHUNKS, MAP_REACH } from "../src/content/lublin/map-chunks";
import { chunkReach } from "../src/content/lublin/chunk-reach";
import { buildingWalls, spotAnchor } from "../src/content/lublin/places";
import { clearedBuilding } from "../src/content/cleared-buildings";
import { landmarkRing, nearLandmarks } from "../src/content/lublin/vertical";
import { landmarksNear } from "../src/content/lublin";
import { GAME_ACTORS } from "../src/content/street-props";
import { WORLD_CHUNKS, actorChunkOf } from "../src/content/world-map";

/*
 * The places of the content by map tile (ADR-0115 B3b3): the walls a point is pushed off and the landmarks a
 * building keeps its superstructure off come from the chunks near what asks, in the order of the pass over the
 * whole map, so with only the tiles round a place in memory the answers there are the whole city's, and a missing
 * neighbour fails out loud. A keyed character's chunk comes from the point its place was asked for, without the walls.
 */

type Bounds = LublinChunkData["bounds"];
const CITY = lublinTables();
const INDEX = new Set(["id", "district", "bounds"]);
/** Cell of the wall grid (m), as `places.ts` has it. */
const CELL = 16;
const gapTo = (b: Bounds, x: number, z: number): number => Math.max(0, b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ);
const absent = (c: LublinChunkData): LublinChunkData =>
  new Proxy({ id: c.id, district: c.district, bounds: c.bounds } as LublinChunkData, {
    get: (t, key) => {
      if (typeof key === "symbol" || INDEX.has(key)) return Reflect.get(t, key);
      throw new Error(`chunk ${c.id}: its tile is not loaded, ${String(key)} read`);
    },
  });
/** The map's chunks with only those `loaded` names in memory, the rest ghosts. */
const partOf = (loaded: ReadonlySet<string>): LublinChunkData[] => MAP_CHUNKS.map((c) => (loaded.has(c.id) ? c : absent(c)));
/** The walls over the chunks, their reach over the same list. */
const wallsOf = (chunks: readonly LublinChunkData[]) => buildingWalls(chunks, chunkReach(chunks));

/** Points through each chunk and past its edges, on a lattice of `step` m. */
const lattice = (step: number, margin: number): GroundPoint[] =>
  MAP_CHUNKS.flatMap((c) => {
    const out: GroundPoint[] = [];
    for (let x = c.bounds.minX - margin; x <= c.bounds.maxX + margin; x += step) for (let z = c.bounds.minZ - margin; z <= c.bounds.maxZ + margin; z += step) out.push({ x, z });
    return out;
  });

/** The places the curator named (#1403): Brama Krakowska, Plac Zamkowy, the Bystrzyca's quay; and a chunk's corners. */
const PLACES: readonly GroundPoint[] = [
  { x: 457, z: -95.6 },
  { x: 730, z: 170 },
  { x: 2450, z: 400 },
  { x: 559.6, z: -83.5 },
  ...MAP_CHUNKS.flatMap((c) => [{ x: c.bounds.minX + 0.3, z: c.bounds.minZ + 0.3 }, { x: (c.bounds.minX + c.bounds.maxX) / 2, z: (c.bounds.minZ + c.bounds.maxZ) / 2 }]),
];

/** Every wall of the map's buildings that stay, in the whole map's order: the scan the grid search stands for. */
const WHOLE = MAP_CHUNKS.flatMap((c) =>
  c.buildings.filter((b) => !clearedBuilding(b)).map((b) => {
    const pts: GroundPoint[] = [];
    for (let i = 0; i + 1 < b.outline.length; i += 2) pts.push({ x: b.outline[i]! + b.x, z: b.outline[i + 1]! + b.z });
    return pts;
  }),
);
const scanNearest = (x: number, z: number, facing: boolean) => {
  let best = { x, z, d: Infinity };
  for (const pts of WHOLE) {
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length]!;
      if (facing && (x - a.x) * (b.z - a.z) - (z - a.z) * (b.x - a.x) < 0) return;
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const len2 = dx * dx + dz * dz;
      if (len2 < 1e-9) return;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2));
      const [px, pz] = [a.x + dx * t, a.z + dz * t];
      const d = Math.hypot(x - px, z - pz);
      if (d < best.d) best = { x: px, z: pz, d };
    });
  }
  return best;
};

afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

describe("places by map tile (ADR-0115 B3b3)", () => {
  it("holds the data's invariant the reach stands on: a building's outline within BUILDING_OVERHANG of its chunk, each building in one chunk", () => {
    let worst = 0;
    const ids = new Set<string>();
    for (const c of MAP_CHUNKS) {
      for (const b of c.buildings) {
        expect(ids.has(b.id), b.id).toBe(false);
        ids.add(b.id);
        for (let i = 0; i + 1 < b.outline.length; i += 2) worst = Math.max(worst, gapTo(c.bounds, b.outline[i]! + b.x, b.outline[i + 1]! + b.z));
      }
    }
    expect(worst).toBeGreaterThan(30);
    expect(worst).toBeLessThanOrEqual(BUILDING_OVERHANG);
  });

  it("gives the walls the whole map gives: walls taken in chunk by chunk as the grid search all at once, and the scan of every wall", () => {
    const lazy = wallsOf(MAP_CHUNKS);
    const all = buildingWalls(MAP_CHUNKS, { near: () => MAP_CHUNKS, order: (c) => MAP_REACH.order(c) });
    const pts = lattice(6.1, 9);
    for (const { x, z } of pts) {
      expect(lazy.inBuilding(x, z)).toBe(all.inBuilding(x, z));
      for (const facing of [false, true]) expect(lazy.nearestWall(x, z, facing)).toEqual(all.nearestWall(x, z, facing));
    }
    // The grid search against the scan of every wall, on a sparser lattice, and far off the map (the fallback over every wall).
    for (const { x, z } of [...lattice(41.3, 20), { x: -2500, z: -2500 }, { x: 4000, z: 1500 }]) {
      for (const facing of [false, true]) {
        const w = lazy.nearestWall(x, z, facing);
        const s = scanNearest(x, z, facing);
        expect([w.p.x, w.p.z, w.d]).toEqual([s.x, s.z, s.d]);
      }
      expect(lazy.inBuilding(x, z)).toBe(WHOLE.some((ring) => pointInRingEvenOdd(x, z, ring)));
    }
  });

  it("reads only the chunks within the nearest wall's distance and two cells and a building's overhang of the point", () => {
    for (const { x, z } of PLACES) {
      const walls = wallsOf(MAP_CHUNKS);
      const w = walls.nearestWall(x, z);
      const far = Math.max(...walls.loaded().map((c) => gapTo(c.bounds, x, z)));
      expect(far, `${x}, ${z}`).toBeLessThanOrEqual(w.d + 2 * CELL + BUILDING_OVERHANG);
      expect(walls.loaded().length).toBeLessThan(MAP_CHUNKS.length);
      const inside = wallsOf(MAP_CHUNKS);
      inside.inBuilding(x, z);
      expect(Math.max(...inside.loaded().map((c) => gapTo(c.bounds, x, z)))).toBeLessThanOrEqual(CELL + BUILDING_OVERHANG);
    }
  });

  it("gives the whole city's walls with only the chunks in reach in memory, and fails naming a missing one", () => {
    for (const { x, z } of PLACES) {
      const city = wallsOf(MAP_CHUNKS);
      const want = [city.nearestWall(x, z), city.nearestWall(x, z, true), city.inBuilding(x, z)];
      const reach = new Set(MAP_CHUNKS.filter((c) => gapTo(c.bounds, x, z) <= (want[0] as { d: number }).d + 2 * CELL + BUILDING_OVERHANG).map((c) => c.id));
      const part = wallsOf(partOf(reach));
      expect([part.nearestWall(x, z), part.nearestWall(x, z, true), part.inBuilding(x, z)]).toEqual(want);
    }
    // The quay of the Bystrzyca with the Nabrzeże's chunks alone, and without the chunk under it.
    const quay = new Set(MAP_CHUNKS.filter((c) => c.id.startsWith("nabrzeze")).map((c) => c.id));
    expect(wallsOf(partOf(quay)).nearestWall(2450, 400)).toEqual(wallsOf(MAP_CHUNKS).nearestWall(2450, 400));
    const under = MAP_CHUNKS.find((c) => gapTo(c.bounds, 2450, 400) === 0)!;
    expect(() => wallsOf(partOf(new Set([...quay].filter((id) => id !== under.id)))).nearestWall(2450, 400)).toThrow(`chunk ${under.id}: its tile is not loaded`);
  });

  it("gives each building the landmarks of the whole city, the curator's landmarks too, with only the chunks round it in memory", async () => {
    const buildings = MAP_CHUNKS.flatMap((c) => c.buildings);
    const city = nearLandmarks(buildings);
    for (const b of buildings) expect(landmarksNear(b), b.id).toEqual(city.get(b.id));
    // Brama Krakowska, Wieża Trynitarska, the Archikatedra, the Trybunał, the castle, its keep and chapel, Brama Grodzka, the Dominicans.
    const named = ["r7224409", "w66286371", "w66286341", "w66264159", "w48500136", "w450180469", "w66258167", "w232362876", "r2366732"];
    const box = (b: LublinBuildingData): Bounds => {
      const xs = b.outline.filter((_, i) => i % 2 === 0).map((v) => v + b.x);
      const zs = b.outline.filter((_, i) => i % 2 === 1).map((v) => v + b.z);
      return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    };
    // For each, the buildings beside it (under LANDMARK_CLEAR): each must find it with only the chunks round itself in memory.
    const cases = named.flatMap((id) => {
      const mark = landmarkRing(buildings.find((b) => b.id === id)!).near.outline.join();
      const beside = buildings.filter((b) => (city.get(b.id) ?? []).some((n) => n.outline.join() === mark));
      return beside.map((b) => ({ id, b }));
    });
    // The Trybunał alone on the Rynek and the castle, its keep and chapel on their hill have no building within LANDMARK_CLEAR.
    expect([...new Set(cases.map((c) => c.id))]).toEqual(["r7224409", "w66286371", "w66286341", "w232362876", "r2366732"]);
    for (const { b } of cases) {
      const own = box(b);
      const reach = new Set(MAP_CHUNKS.filter((c) => c.bounds.minX <= own.maxX + 45 && c.bounds.maxX >= own.minX - 45 && c.bounds.minZ <= own.maxZ + 45 && c.bounds.maxZ >= own.minZ - 45).map((c) => c.id));
      setLublinTables({ ...CITY, chunks: partOf(reach) } as LublinTables);
      vi.resetModules();
      const part = await import("../src/content/lublin");
      expect(part.landmarksNear(b), b.id).toEqual(city.get(b.id));
    }
  });

  it("files each keyed character in the chunk of the point its place was asked for, the chunk its place lies in (the keys of the saves stay)", () => {
    const chunkOfPoint = (x: number, z: number): string => {
      let [best, bestD] = [MAP_CHUNKS[0]!.id, Infinity];
      for (const c of MAP_CHUNKS) {
        const d = Math.hypot(Math.max(c.bounds.minX - x, 0, x - c.bounds.maxX), Math.max(c.bounds.minZ - z, 0, z - c.bounds.maxZ));
        if (d === 0) return c.id;
        if (d < bestD) [best, bestD] = [c.id, d];
      }
      return best;
    };
    const anchored = GAME_ACTORS.filter((a) => spotAnchor(a.spawn.position) !== a.spawn.position);
    expect(anchored.length).toBeGreaterThanOrEqual(20);
    for (const a of GAME_ACTORS) expect(actorChunkOf(a), a.spawn.key).toBe(chunkOfPoint(a.spawn.position.x, a.spawn.position.z));
    const keys = WORLD_CHUNKS.flatMap((c) => c.actors.map((a) => `${c.id}:${a.spawn.key}`));
    expect(keys).toEqual(MAP_CHUNKS.flatMap((c) => GAME_ACTORS.filter((a) => chunkOfPoint(a.spawn.position.x, a.spawn.position.z) === c.id).map((a) => `${c.id}:${a.spawn.key}`)));
  });
});
