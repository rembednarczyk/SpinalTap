import { afterEach, describe, expect, it, vi } from "vitest";
import { type GroundPoint, type Vec3, pointInRingEvenOdd } from "@seki/core";
import type { ActorDef } from "../src/content/builders";
import { type LublinTables, lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import type { LublinBuildingData, LublinChunkData } from "../src/content/lublin/types";
import { BUILDING_OVERHANG, MAP_CHUNKS, MAP_REACH } from "../src/content/lublin/map-chunks";
import { chunkReach } from "../src/content/lublin/chunk-reach";
import { type BuildingOutline, buildingWalls, spotAnchor, spotNear } from "../src/content/lublin/places";
import { isListedLandmark } from "../../../tools/osm-import/src/landmark-ids";
import { clearedBuilding } from "../src/content/cleared-buildings";
import { landmarkRing, nearLandmarks } from "../src/content/lublin/vertical";
import { landmarksNear, landmarksNearIn } from "../src/content/lublin";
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

/**
 * The listed landmarks with a building of the map within `LANDMARK_CLEAR` (whose superstructure keeps off them), by map
 * id: the Archikatedra's nave and chancel (T-349) and its turret, the Dominicans and St Stanisław's, Brama Krakowska
 * and its parts, Wieża Trynitarska, Brama Grodzka, St Paweł's and Teatr Osterwy.
 */
const LANDMARKS_WITH_NEIGHBOURS: readonly string[] = [
  ...["T-349/katedra-korpus", "T-349/katedra-prezbiterium-pn", "r2366732", "r7224409", "w232362876", "w617597407", "w617763434"],
  ...["w617878341", "w66286338", "w66286341", "w66286371", "w66330578", "w67508958"],
];

/** The places the curator named (#1403): Brama Krakowska, Plac Zamkowy, the Bystrzyca's quay; and a chunk's corners. */
const PLACES: readonly GroundPoint[] = [
  { x: 457, z: -95.6 },
  { x: 730, z: 170 },
  { x: 2450, z: 400 },
  { x: 559.6, z: -83.5 },
  // Plac po Farze's hologram and Brama Krakowska's other mouth (k1412).
  { x: 676, z: 42.3 },
  { x: 487, z: -87.2 },
  // Where the facing wall lies further than the nearest one (k1412: the reach by the nearest alone met a ghost there).
  ...[[757, 40], [759.8, 40], [1010, 160.2], [1010, 163], [720.2, 500]].map(([x, z]) => ({ x: x!, z: z! })),
  // The decks' ends the curator named (k1415) and the points of the seams at z = 270 and z = 160 (k1403): Mełgiewska's
  // bridge (its last two on the seam by the bridge, off its deck), Zamkowa's viaduct (its last two on the seam), the footbridge.
  ...[[2456.5, 296.6], [2408.5, 280], [2446.2, 246], [2420.1, 319.7], [2430.4, 272.9], [2402.9, 265.4]].map(([x, z]) => ({ x: x!, z: z! })),
  ...[[727.7, 157.5], [732.2, 151.7], [763.6, 182.7], [732.9, 160.4], [737.9, 157.9], [1073.8, 161.6]].map(([x, z]) => ({ x: x!, z: z! })),
  ...MAP_CHUNKS.flatMap((c) => [{ x: c.bounds.minX + 0.3, z: c.bounds.minZ + 0.3 }, { x: (c.bounds.minX + c.bounds.maxX) / 2, z: (c.bounds.minZ + c.bounds.maxZ) / 2 }]),
];

/** Every wall of the map's buildings that stay, in the whole map's order: the scan the grid search stands for. */
const WHOLE_BY_CHUNK = new Map(
  MAP_CHUNKS.map((c) => [
    c,
    c.buildings.filter((b) => !clearedBuilding(b)).map((b): BuildingOutline => {
      const pts: GroundPoint[] = [];
      for (let i = 0; i + 1 < b.outline.length; i += 2) pts.push({ x: b.outline[i]! + b.x, z: b.outline[i + 1]! + b.z });
      return { id: b.id, pts };
    }),
  ]),
);
const WHOLE = MAP_CHUNKS.flatMap((c) => WHOLE_BY_CHUNK.get(c)!.map((o) => o.pts));
/**
 * How far from a point a query reads chunks (k1412): the nearest wall's distance, the facing one's for `againstWall`
 * (`facing`, a party wall seen from its other side does not count), two cells and a building's overhang.
 */
const readReach = (walls: ReturnType<typeof wallsOf>, x: number, z: number): number =>
  Math.max(walls.nearestWall(x, z).d, walls.nearestWall(x, z, true).d) + 2 * CELL + BUILDING_OVERHANG;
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

  it("gives the whole map's answer to a first question, each asked of walls with nothing in yet, off the map too", () => {
    // The outlines of a chunk made once, for the many fresh walls below.
    const fresh = () => buildingWalls(MAP_CHUNKS, MAP_REACH, (c) => WHOLE_BY_CHUNK.get(c)!);
    const all = buildingWalls(MAP_CHUNKS, { near: () => MAP_CHUNKS, order: (c) => MAP_REACH.order(c) });
    // The overhanging buildings' corners off their chunks, nudged in: a point the chunk under it lists no wall of.
    const over = MAP_CHUNKS.flatMap((c) =>
      c.buildings.flatMap((b) => {
        const pts: GroundPoint[] = [];
        for (let i = 0; i + 1 < b.outline.length; i += 2) pts.push({ x: b.outline[i]! + b.x, z: b.outline[i + 1]! + b.z });
        const [cx, cz] = [pts.reduce((s, p) => s + p.x, 0) / pts.length, pts.reduce((s, p) => s + p.z, 0) / pts.length];
        return pts.filter((p) => gapTo(c.bounds, p.x, p.z) > 10).map((p) => ({ x: p.x + Math.sign(cx - p.x) * 0.3, z: p.z + Math.sign(cz - p.z) * 0.3 }));
      }),
    );
    expect(over.length).toBeGreaterThan(10);
    for (const { x, z } of [...PLACES, ...over, ...lattice(37.3, 11), { x: -2500, z: -2500 }, { x: 4000, z: 1500 }]) {
      expect(fresh().inBuilding(x, z), `${x}, ${z}`).toBe(all.inBuilding(x, z));
      expect(fresh().nearestWall(x, z), `${x}, ${z}`).toEqual(all.nearestWall(x, z));
    }
    expect(over.filter((p) => all.inBuilding(p.x, p.z)).length).toBeGreaterThan(5);
  });

  it("reads only the chunks within the nearest wall's distance (the facing wall's too) and two cells and a building's overhang of the point", () => {
    for (const { x, z } of PLACES) {
      const walls = wallsOf(MAP_CHUNKS);
      const reach = readReach(wallsOf(MAP_CHUNKS), x, z);
      walls.nearestWall(x, z);
      walls.nearestWall(x, z, true);
      const far = Math.max(...walls.loaded().map((c) => gapTo(c.bounds, x, z)));
      expect(far, `${x}, ${z}`).toBeLessThanOrEqual(reach);
      expect(walls.loaded().length).toBeLessThan(MAP_CHUNKS.length);
      const inside = wallsOf(MAP_CHUNKS);
      inside.inBuilding(x, z);
      expect(inside.loaded().length).toBeGreaterThan(0);
      expect(Math.max(...inside.loaded().map((c) => gapTo(c.bounds, x, z)))).toBeLessThanOrEqual(CELL + BUILDING_OVERHANG);
    }
  });

  it("tells a wall nearer than a distance as the nearest wall does, from the chunks within the distance and two cells (ADR-0115 B3c6c)", () => {
    const all = wallsOf(MAP_CHUNKS);
    const lazy = wallsOf(MAP_CHUNKS);
    let near = 0;
    let far = 0;
    for (const { x, z } of [...PLACES, ...lattice(13.1, 9)]) {
      for (const d of [0.5, 1.3, 2.95, 7, 17, 33]) {
        const want = all.nearestWall(x, z).d < d;
        expect(lazy.wallWithin(x, z, d), `${x}, ${z}, ${d}`).toBe(want);
        if (want) near++;
        else far++;
      }
    }
    expect(near).toBeGreaterThan(1000);
    expect(far).toBeGreaterThan(1000);
    // Asked first, it reads no chunk past the distance, two cells and a building's overhang.
    for (const { x, z } of PLACES) {
      const fresh = wallsOf(MAP_CHUNKS);
      fresh.wallWithin(x, z, 17);
      expect(Math.max(...fresh.loaded().map((c) => gapTo(c.bounds, x, z))), `${x}, ${z}`).toBeLessThanOrEqual(17 + 2 * CELL + BUILDING_OVERHANG);
    }
  });

  it("brings in a chunk whose building overhangs into another's cells, and leaves a landmark's overhang in reach (cases laid by hand)", () => {
    // Chunk a lists a building reaching 35 m into chunk b, and a landmark 30 m; chunk b a house 3 m off that landmark.
    const building = (id: string, minX: number, maxX: number, minZ: number, maxZ: number, use = "residential") =>
      ({ id, x: 0, y: 0, z: 0, height: 10, use, outline: [minX, minZ, maxX, minZ, maxX, maxZ, minX, maxZ] }) as unknown as LublinBuildingData;
    const a = { id: "a-0-0", district: "kanal", bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 100 }, buildings: [building("w1", 60, 135, 40, 60), building("w2", 90, 130, 70, 90, "church")] };
    const b = { id: "b-0-0", district: "kanal", bounds: { minX: 100, maxX: 200, minZ: 0, maxZ: 100 }, buildings: [building("w3", 170, 180, 40, 60), building("w4", 133, 150, 70, 90)] };
    const chunks = [a, b] as unknown as LublinChunkData[];
    const ring = (o: readonly number[]): GroundPoint[] => [0, 2, 4, 6].map((i) => ({ x: o[i]!, z: o[i + 1]! }));
    const outlines = (c: LublinChunkData): BuildingOutline[] => c.buildings.map((k) => ({ id: k.id, pts: ring(k.outline) }));
    const walls = buildingWalls(chunks, chunkReach(chunks), outlines);
    expect(walls.inBuilding(130, 50)).toBe(true);
    expect(walls.loaded().map((c) => c.id)).toEqual(["a-0-0", "b-0-0"]);
    expect(buildingWalls(chunks, chunkReach(chunks), outlines).nearestWall(150, 50).d).toBeCloseTo(15, 9);
    expect(landmarksNearIn(chunkReach(chunks))(b.buildings[1]!)).toEqual([{ outline: [90, 70, 130, 70, 130, 90, 90, 90], top: 10 }]);
    // Chunk c (from x = 210) lists a building 38 m west of it, in the cell east of one asked before: that cell comes in on its own.
    const c = { id: "c-0-0", district: "kanal", bounds: { minX: 210, maxX: 300, minZ: 0, maxZ: 100 }, buildings: [building("w5", 172, 220, 20, 35)] };
    const three = [a, b, c] as unknown as LublinChunkData[];
    const after = buildingWalls(three, chunkReach(three), outlines);
    expect([after.inBuilding(150, 30), after.inBuilding(174, 30)]).toEqual([false, true]);
    // Chunk d lists a building 45 m past its bounds, past BUILDING_OVERHANG: bringing it in fails, naming it (v1412).
    const d = { id: "d-0-0", district: "kanal", bounds: { minX: 0, maxX: 100, minZ: 200, maxZ: 300 }, buildings: [building("w6", 60, 145, 240, 260)] };
    const four = [...three, d] as unknown as LublinChunkData[];
    expect(() => buildingWalls(four, chunkReach(four), outlines).inBuilding(50, 250)).toThrow("chunk d-0-0: building w6 reaches 45.0 m past its bounds");
    // The map's own outlines go through the same test (none reaches past it, the first test).
    expect(() => buildingWalls(four, chunkReach(four)).inBuilding(50, 250)).toThrow("chunk d-0-0: building w6 reaches 45.0 m past its bounds");
  });

  it("gives the whole city's walls with only the chunks in reach in memory, and fails naming a missing one", () => {
    for (const { x, z } of PLACES) {
      const city = wallsOf(MAP_CHUNKS);
      const want = [city.nearestWall(x, z), city.nearestWall(x, z, true), city.inBuilding(x, z)];
      const reach = new Set(MAP_CHUNKS.filter((c) => gapTo(c.bounds, x, z) <= readReach(city, x, z)).map((c) => c.id));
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
    // The import's and the scan's list of landmarks (`LANDMARK_BUILDINGS`, k1412), a split piece by its whole's id.
    const named = buildings.filter((b) => isListedLandmark(b.id)).map((b) => b.id);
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
    expect([...new Set(cases.map((c) => c.id))].sort()).toEqual(LANDMARKS_WITH_NEIGHBOURS);
    // One graph of modules for the buildings with the same chunks round them.
    const byReach = new Map<string, LublinBuildingData[]>();
    for (const { b } of cases) {
      const own = box(b);
      const reach = MAP_CHUNKS.filter((c) => c.bounds.minX <= own.maxX + 45 && c.bounds.maxX >= own.minX - 45 && c.bounds.minZ <= own.maxZ + 45 && c.bounds.maxZ >= own.minZ - 45).map((c) => c.id);
      byReach.set(reach.join(), [...(byReach.get(reach.join()) ?? []), b]);
    }
    for (const [reach, beside] of byReach) {
      setLublinTables({ ...CITY, chunks: partOf(new Set(reach.split(","))) } as LublinTables);
      vi.resetModules();
      const part = await import("../src/content/lublin");
      for (const b of beside) expect(part.landmarksNear(b), b.id).toEqual(city.get(b.id));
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
    // A point in krakowskie-0-0 its spot leaves for krakowskie-1-0: the character's chunk is the one asked for.
    const moved = spotNear(19.5, -240);
    expect([chunkOfPoint(19.5, -240), chunkOfPoint(moved.x, moved.z)]).toEqual(["krakowskie-0-0", "krakowskie-1-0"]);
    const standing = (position: Vec3) => ({ ...GAME_ACTORS[0]!, spawn: { ...GAME_ACTORS[0]!.spawn, position } }) as ActorDef;
    expect(actorChunkOf(standing(moved))).toBe("krakowskie-0-0");
    // A copy of the place keeps no anchor: its chunk is the place's.
    expect(actorChunkOf(standing({ ...moved }))).toBe("krakowskie-1-0");
    const anchored = GAME_ACTORS.filter((a) => spotAnchor(a.spawn.position) !== a.spawn.position);
    expect(anchored.length).toBeGreaterThanOrEqual(20);
    for (const a of GAME_ACTORS) expect(actorChunkOf(a), a.spawn.key).toBe(chunkOfPoint(a.spawn.position.x, a.spawn.position.z));
    const keys = WORLD_CHUNKS.flatMap((c) => c.actors.map((a) => `${c.id}:${a.spawn.key}`));
    expect(keys).toEqual(MAP_CHUNKS.flatMap((c) => GAME_ACTORS.filter((a) => chunkOfPoint(a.spawn.position.x, a.spawn.position.z) === c.id).map((a) => `${c.id}:${a.spawn.key}`)));
  });
});
