import { afterEach, describe, expect, it, vi } from "vitest";
import { BARRIER_THICKNESS, type GroundPoint, LAMP_HOSTS, STANDING_LAMPS, type StreetPropItem, segmentDistance, lampPierHalf } from "@seki/core";
import type * as Lublin from "../src/content/lublin";
import type * as LampHosts from "../src/content/lamp-hosts";
import type * as Places from "../src/content/lublin/places";
import { LUBLIN_CONSTRUCTION_SITES, LUBLIN_STREET_PROPS } from "../src/content/lublin";
import { sitePiecesByChunk } from "../src/content/lublin/construction";
import { FURNITURE_ROOM, lampHost, lampHostIn, lampHostWall } from "../src/content/lamp-hosts";
import { chunkReach } from "../src/content/lublin/chunk-reach";
import type { LublinChunkData } from "../src/content/lublin/types";
import { distanceToPiece } from "../src/content/lublin/furniture";
import { nearestWall } from "../src/content/lublin/places";
import { MAP_CHUNKS, MAP_REACH } from "../src/content/lublin/map-chunks";
import { CLEARED_BUILDINGS } from "../src/content/lublin/sites";
import { SET_PIECES, clearedBuilding, clearedBy } from "../src/content/cleared-buildings";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { INDEX, NABRZEZE, NOT_LOADED, QUAY, START, content, enterQuay, load, overRegistry, round, shutRound } from "./fixtures/tile-registry";
import { MapTileRegistry } from "../src/content/lublin/tiles";
import type * as Sim from "../src";
import type * as Plan from "../src/content/lublin/ground-plan";
import type * as Terrain from "../src/content/lublin/terrain";
import type * as MapChunks from "../src/content/lublin/map-chunks";
import { GroundField, WORLD_CHUNKS, WORLD_METRO } from "../src";
import { cityGroundPlan } from "../src/content/lublin/ground-plan";
import { groundY } from "../src/content/lublin/terrain";
import { type GroundChunk, GroundChunks, boxTouches } from "../src/world/ground-plan";
import type * as BarrierRoom from "../src/content/barrier-room";
import type * as Crowd from "../src/content/crowd";
import type * as Streaming from "../src/world/streaming";
import type * as Factory from "../src/world/factory";
import type * as StreetProps from "../src/content/street-props";
import { GAME_ACTORS, nearGame } from "../src/content/street-props";
import { spotAnchor } from "../src/content/lublin/places";
import { CROWD_SPOTS, crowdLanesOf } from "../src/content/crowd";
import { ACTIVITY_SPOTS } from "../src/content/activity-spots";
import type * as ActivitySpots from "../src/content/activity-spots";
import type * as M0 from "../src/content/district-m0";
import { STREET_SCENES, streetSceneSite } from "../src/content/world-map";
import { mapChunkOf } from "../src/content/scenery-sites";
import { nearCrowdLane } from "../src/content/barrier-room";

/**
 * The whole city's readers over the registry of the map tiles round the start (ADR-0115 B3c2): the quay's four tiles
 * out, their chunks ghosts whose every read fails naming them. The world map, the content's index and the streamer
 * load, a wall and a lamp's host are found away from the quay, and a quay chunk's content is read only for the quay;
 * once its tiles are in, the answers are the whole city's.
 */

const CITY = lublinTables();


/** A lamp's low wall by a scan over every chunk's barriers (the grid over the whole map before B3c2), the nearest first in the map's order. */
const hostByScan = (item: StreetPropItem): GroundPoint | null => {
  let best: { p: GroundPoint; d: number } | null = null;
  for (const c of MAP_CHUNKS) {
    for (const w of (c.barriers ?? []).filter(lampHostWall)) {
      for (let i = 2; i + 1 < w.line.length; i += 2) {
        const [ax, az, bx, bz] = [w.line[i - 2]!, w.line[i - 1]!, w.line[i]!, w.line[i + 1]!];
        const [dx, dz] = [bx - ax, bz - az];
        const t = Math.max(0, Math.min(1, ((item.x - ax) * dx + (item.z - az) * dz) / (dx * dx + dz * dz || 1)));
        const p = { x: ax + dx * t, z: az + dz * t };
        const d = segmentDistance(item.x, item.z, ax, az, bx, bz);
        if (distanceToPiece(item, p.x, p.z) < FURNITURE_ROOM + BARRIER_THICKNESS[w.kind] / 2 && (best === null || d < best.d)) best = { p, d };
      }
    }
  }
  const at = best?.p;
  if (!at) return null;
  // By a wall's end no other wall goes on from, its pier's half in from it (G-2279).
  const walls = MAP_CHUNKS.flatMap((c) => c.barriers ?? []);
  for (const w of walls.filter(lampHostWall))
    for (const [k, m] of [[0, 2], [w.line.length - 2, w.line.length - 4]] as const) {
      const [x, z, nx, nz] = [w.line[k]!, w.line[k + 1]!, w.line[m]!, w.line[m + 1]!];
      const len = Math.hypot(nx - x, nz - z);
      const half = lampPierHalf(w.kind);
      const on = Math.hypot(at.x - x, at.z - z);
      const meets = walls.some((o) => LAMP_HOSTS.has(o.kind) && o.line.some((v, i) => i % 2 === 0 && (o !== w || i !== k) && Math.hypot(v - x, o.line[i + 1]! - z) < BARRIER_THICKNESS[w.kind] / 2));
      if (on < half && segmentDistance(at.x, at.z, x, z, nx, nz) < 1e-6 && !meets) return { x: expect.closeTo(x + ((nx - x) * half) / len, 6), z: expect.closeTo(z + ((nz - z) * half) / len, 6) };
    }
  return at;
};

afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

describe("the whole city's readers over the map tiles' registry (ADR-0115 B3c2)", () => {
  it("loads the world map, the content's index and the streamer round the start; the furniture's keys wait for the quay", async () => {
    const registry = overRegistry();
    await import("../src/content/world-map");
    await import("../src/content");
    await import("../src/world/streaming");
    const lublin = (await import("../src/content/lublin")) as typeof Lublin;
    expect(lublin.LUBLIN_STREET_PROPS["krakowskie-1-1"]).toEqual(LUBLIN_STREET_PROPS["krakowskie-1-1"]);
    // A key is a chunk's own: no prototype's.
    expect([lublin.LUBLIN_STREET_PROPS["constructor"], "toJSON" in lublin.LUBLIN_STREET_PROPS]).toEqual([undefined, false]);
    expect(() => lublin.LUBLIN_STREET_PROPS["nabrzeze-0-0"]).toThrow(NOT_LOADED);
    expect(() => Object.keys(lublin.LUBLIN_STREET_PROPS)).toThrow(NOT_LOADED);
    enterQuay(registry);
    expect(Object.keys(lublin.LUBLIN_STREET_PROPS)).toEqual(Object.keys(LUBLIN_STREET_PROPS));
  });

  it("finds a wall off the quay without its tiles, one on the quay once they are in", async () => {
    const registry = overRegistry();
    const places = (await import("../src/content/lublin/places")) as typeof Places;
    // Hideo's sake on Stare Miasto and the clinic's door by the start, in tiles held.
    for (const [x, z] of [[559.6, -83.5], [321.4, -73.6]] as const) expect(places.nearestWall(x, z), `${x},${z}`).toEqual(nearestWall(x, z));
    // Genzō's container on the quay, out: its walls are W-3's cleared buildings, on the quay's terrain.
    expect(() => places.nearestWall(2491, 386)).toThrow(NOT_LOADED);
    enterQuay(registry);
    expect(places.nearestWall(2491, 386)).toEqual(nearestWall(2491, 386));
  });

  it("finds a lamp's low wall from the chunks round it: the lamps held as the city's, the quay's once its tiles are in", async () => {
    const registry = overRegistry();
    const part = (await import("../src/content/lamp-hosts")) as typeof LampHosts;
    const lublin = (await import("../src/content/lublin")) as typeof Lublin;
    const lamps = (id: string, props: Readonly<Record<string, readonly StreetPropItem[]>>) => (props[id] ?? []).filter((i) => STANDING_LAMPS.has(i.prop));
    const held = registry.tables.chunks.filter((c) => !c.id.startsWith("nabrzeze-"));
    let hosted = 0;
    for (const c of held) {
      const city = lamps(c.id, LUBLIN_STREET_PROPS).map(lampHost);
      expect(lamps(c.id, lublin.LUBLIN_STREET_PROPS).map(part.lampHost), c.id).toEqual(city);
      hosted += city.filter((p) => p !== null).length;
    }
    expect(hosted).toBeGreaterThan(0);
    // The chunks round a lamp give what the scan over the whole map gives.
    for (const c of MAP_CHUNKS) for (const i of lamps(c.id, LUBLIN_STREET_PROPS)) expect(lampHost(i), `${c.id} ${i.x},${i.z}`).toEqual(hostByScan(i));
    const quay = lamps("nabrzeze-1-1", LUBLIN_STREET_PROPS)[0]!;
    expect(() => part.lampHost(quay)).toThrow(NOT_LOADED);
    enterQuay(registry);
    expect(part.lampHost(quay)).toEqual(lampHost(quay));
  });

  it("finds a lamp's wall in the chunk next to its own, past the edge (chunks laid by hand)", () => {
    const lamp = { ...Object.values(LUBLIN_STREET_PROPS).flat().find((i) => i.prop === "lamp-pastoral")!, x: 9.8, z: 5 };
    const chunk = (id: string, minX: number, barriers: LublinChunkData["barriers"]) => ({ id, district: "kanal", bounds: { minX, maxX: minX + 10, minZ: 0, maxZ: 10 }, barriers }) as unknown as LublinChunkData;
    const wall = { id: "w1", kind: "wall" as const, height: 0.8, line: [10, 0, 10, 10] };
    expect(lampHostIn(chunkReach([chunk("a", 0, []), chunk("b", 10, [wall])]))(lamp)).toEqual({ x: 10, z: 5 });
    expect(lampHostIn(chunkReach([chunk("a", 0, []), chunk("b", 10.6, [{ ...wall, line: [10.6, 0, 10.6, 10] }])]))(lamp)).toBeNull();
  });

  it("finds a lamp's wall as far off as the host test reaches, for every kind of lamp, wall and turn (the query's margin, v1463)", () => {
    const kinds = [...STANDING_LAMPS].map((k) => Object.values(LUBLIN_STREET_PROPS).flat().find((i) => i.prop === k)!);
    expect(kinds.every(Boolean)).toBe(true);
    let farthest = 0;
    for (const kind of kinds) {
      for (const wallKind of [...LAMP_HOSTS]) {
        const half = BARRIER_THICKNESS[wallKind] / 2;
        for (let k = 0; k < 8; k++) {
          const lamp = { ...kind, x: 5, z: 5, yaw: (k * Math.PI) / 8 };
          // The farthest the host test holds, by halving: the footprint within `FURNITURE_ROOM` and the wall's half of its axis.
          let [lo, hi] = [0, 3];
          for (let n = 0; n < 40; n++) {
            const mid = (lo + hi) / 2;
            if (distanceToPiece(lamp, 5 + mid, 5) < FURNITURE_ROOM + half) lo = mid;
            else hi = mid;
          }
          farthest = Math.max(farthest, lo);
          const host = (d: number) => {
            const wall = { id: "w1", kind: wallKind, height: 0.8, line: [5 + d, 0, 5 + d, 10] };
            const chunk = { id: "a", district: "kanal", bounds: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 }, barriers: [wall] } as unknown as LublinChunkData;
            return lampHostIn(chunkReach([chunk]))(lamp);
          };
          expect(host(lo - 0.005), `${lamp.prop} ${wallKind} ${k}`).toEqual({ x: 5 + lo - 0.005, z: 5 });
          expect(host(lo + 0.005), `${lamp.prop} ${wallKind} ${k}`).toBeNull();
        }
      }
    }
    // A candelabrum's corner on a retaining wall: 0.45 m, `FURNITURE_ROOM` and the wall's half.
    expect(farthest).toBeGreaterThan(0.9);
  });

  it("lists a chunk with a building site's pieces alone after the table's rows, as the whole table's decoding did", async () => {
    const id = "krakowskie-1-1";
    const tile = INDEX.tiles.find((t) => t.chunks.some((c) => c.id === id))!.id;
    const sites = sitePiecesByChunk(MAP_CHUNKS, LUBLIN_CONSTRUCTION_SITES).get(id)!;
    expect(sites.length).toBeGreaterThan(0);
    const all = new Map(INDEX.tiles.map((t) => [t.id, content(t.id)]));
    const props = all.get(tile)!.props as { format: number; props: Record<string, unknown> };
    all.set(tile, { ...all.get(tile)!, props: { ...props, props: Object.fromEntries(Object.entries(props.props).filter(([k]) => k !== id)) } });
    setLublinTables(new MapTileRegistry(INDEX, (t) => load(t, "map"), all).tables);
    vi.resetModules();
    const lublin = (await import("../src/content/lublin")) as typeof Lublin;
    expect(lublin.LUBLIN_STREET_PROPS[id], id).toEqual(sites);
    expect(Object.keys(lublin.LUBLIN_STREET_PROPS).at(-1)).toBe(id);
  });

  it("keeps each set piece's blocks in its site, W-3's in the quay's chunks alone", () => {
    for (const s of SET_PIECES) {
      for (const b of s.blocks()) expect(b.minX >= s.site.minX && b.maxX <= s.site.maxX && b.minZ >= s.site.minZ && b.maxZ <= s.site.maxZ, JSON.stringify(b)).toBe(true);
    }
    const every = SET_PIECES.flatMap((s) => s.blocks());
    for (const c of MAP_CHUNKS) for (const b of c.buildings) expect(clearedBuilding(b), b.id).toBe(clearedBy(every, CLEARED_BUILDINGS, b));
    expect(SET_PIECES.map((s) => MAP_REACH.near(s.site, 0).map((c) => c.id))).toEqual([["nabrzeze-0-1", "nabrzeze-1-1"], ["krakowskie-2-0", "krakowskie-2-1"]]);
  });
});

/*
 * The simulation's ground and the content's ground height over the tiles round a point (ADR-0115 B3c6d1): the ground
 * knows the city's chunks by a baked plan (`ground-plan.generated.ts`) and reads a chunk's terrain and decks when a
 * lookup first comes to it, so it is made with the quay's chunks ghosts; a lookup there is an error naming the chunk,
 * every time until the tiles are in (k1498: a failed read keeps nothing), then the city's. `groundY` finds the chunk
 * under a point by the chunks' grid, as `chunkAt`, not by a pass over every chunk. A barrier beside the tiles in lays
 * the crowd's lanes of the chunks within its reach alone, not of every chunk its cell lists.
 */

/** The decks a chunk's ground looked in on main: its own, then every other chunk's whose box reaches its bounds (`decksReaching`). */
const decksReaching = (chunks: readonly GroundChunk[], chunk: GroundChunk): readonly unknown[] | undefined => {
  const b = chunk.bounds;
  const own = chunk.decks ?? [];
  const seen = new Set(own);
  const out = [...own];
  for (const c of chunks) {
    for (const d of c.decks ?? []) {
      if (seen.has(d) || d.box.minX > b.maxX || d.box.maxX < b.minX || d.box.minZ > b.maxZ || d.box.maxZ < b.minZ) continue;
      seen.add(d);
      out.push(d);
    }
  }
  return out.length === 0 ? undefined : out;
};

/** Points of the start's tiles (the clinic, the deptak, the castle's bridge) and of the quay (its decks, the quay, off every chunk east). */
const HELD = [[319.6, -64.9], [560, -83], [736, 160], [745, 172], [1076, 161]] as const;
const QUAYS = [[2430, 257], [2450, 180], [2520, 420], [2800, 400]] as const;
const lookups = (field: GroundField, points: readonly (readonly [number, number])[]) =>
  points.map(([x, z]) => [field.heightAt(x, z), field.heightAt(x, z, 0), field.onLowDeck(x, z), field.ceilingAt(x, z, -50), field.slopeAt(x, z)]);

describe("the simulation's ground over the map tiles' registry (ADR-0115 B3c6d1)", () => {
  it("is made over the tiles round the start reading no chunk, answers in them as the city's, and on the quay once its tiles are in", async () => {
    const cuts = [...WORLD_METRO.flatMap((s) => s.entrances.map((e) => e.cut)), ...WORLD_CHUNKS.flatMap((c) => c.cuts ?? [])];
    const vaults = WORLD_CHUNKS.flatMap((c) => c.vaults ?? []);
    const city = new GroundField(WORLD_CHUNKS, cuts, vaults);
    const registry = overRegistry();
    const sim = (await import("../src")) as typeof Sim;
    const plan = (await import("../src/content/lublin/ground-plan")) as typeof Plan;
    const chunks = sim.WORLD_CHUNKS;
    const field = new sim.GroundField(chunks, cuts, chunks.flatMap((c) => c.vaults ?? []), plan.cityGroundPlan(chunks));
    expect([field.hasTerrain, field.maxHeight, field.rayStep]).toEqual([city.hasTerrain, city.maxHeight, city.rayStep]);
    expect(lookups(field, HELD)).toEqual(lookups(city, HELD));
    // On the quay: its chunk named, again on the second lookup; the bridges' decks (some on the quay) likewise.
    for (const [x, z] of QUAYS) for (let k = 0; k < 2; k++) expect(() => field.heightAt(x, z), `${x},${z}`).toThrow(NOT_LOADED);
    // The bridges' boxes come from the plan (B3c6d1c); a quay bridge's deck is read from its chunk, named, every time; a held one's as the city's.
    expect(field.bridges.map((d) => d.box)).toEqual(city.bridges.map((d) => d.box));
    const onQuay = field.bridges.findIndex((d) => d.box.minX > 2000);
    const held = field.bridges.findIndex((d) => d.box.maxX < 2000);
    expect(Math.min(onQuay, held)).toBeGreaterThanOrEqual(0);
    for (let k = 0; k < 2; k++) expect(() => field.bridges[onQuay]!.ring).toThrow(NOT_LOADED);
    expect(field.bridges[held]).toEqual(city.bridges[held]);
    enterQuay(registry);
    expect(lookups(field, [...HELD, ...QUAYS])).toEqual(lookups(city, [...HELD, ...QUAYS]));
    expect(field.bridges).toEqual(city.bridges);
    expect(field.decksNear(2400, 240, 2460, 280)).toEqual(city.decksNear(2400, 240, 2460, 280));
  });

  it("gives each chunk the decks the pass over every chunk gave, from the chunks the plan's boxes name", () => {
    const cuts = [...WORLD_METRO.flatMap((s) => s.entrances.map((e) => e.cut)), ...WORLD_CHUNKS.flatMap((c) => c.cuts ?? [])];
    const shafts = cuts.map((c): GroundChunk => ({ bounds: c.bounds }));
    const all = [...shafts, ...WORLD_CHUNKS];
    const lazily = new GroundChunks(WORLD_CHUNKS, shafts, cityGroundPlan(WORLD_CHUNKS));
    let reached = 0;
    all.forEach((c, i) => {
      const want = decksReaching(all, c);
      expect(lazily.decksOf(i), String(i)).toEqual(want);
      if ((want?.length ?? 0) > (c.decks?.length ?? 0)) reached++;
    });
    // The bridges' decks, each from its chunk: the pass over every chunk's, in its order (B3c6d1c).
    expect(lazily.bridges()).toEqual([...new Set(WORLD_CHUNKS.flatMap((c) => c.decks ?? []))].filter((d) => d.flight !== true));
    // Some chunks and shafts look in a neighbour's decks.
    expect(reached).toBeGreaterThan(2);
  });

  it("keeps no deck list made over a chunk whose neighbour's deck reaches it from a tile not in (k1498)", async () => {
    // Round the start: W-3's chunk, read whole, reached by a deck of the quay's chunk out; asked twice, then with every tile in.
    const registry = overRegistry();
    const sim = (await import("../src")) as typeof Sim;
    const plan = (await import("../src/content/lublin/ground-plan")) as typeof Plan;
    const chunks = sim.WORLD_CHUNKS;
    const held = new Set(registry.tilesIn());
    const outIds = new Set(INDEX.tiles.filter((t) => !held.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id)));
    const planned = plan.cityGroundPlan(chunks);
    const lazily = new GroundChunks(chunks, [], planned);
    const touches = (i: number) =>
      planned.decks.some((d) => d.chunk !== i && outIds.has(chunks[d.chunk]!.id) && boxTouches(d.box, chunks[i]!.bounds));
    const readable = (i: number) => {
      try {
        return lazily.at(i) !== undefined;
      } catch {
        return false;
      }
    };
    const asked = chunks.flatMap((c, i) => (!outIds.has(c.id) && touches(i) && readable(i) ? [i] : []));
    expect(asked.map((i) => chunks[i]!.id)).toContain("nabrzeze-w3");
    for (const i of asked) for (let k = 0; k < 2; k++) expect(() => lazily.decksOf(i), chunks[i]!.id).toThrow(NOT_LOADED);
    for (const t of INDEX.tiles) if (!held.has(t.id)) registry.enter(t.id, content(t.id));
    for (const i of asked) expect(lazily.decksOf(i), chunks[i]!.id).toEqual(decksReaching(WORLD_CHUNKS, WORLD_CHUNKS[i]!));
  });

  it("keeps no crowd lanes laid over a chunk whose tile is not in (k1498)", async () => {
    // Round Nabrzeże: the walked chunks out (their streets and squares are the tile's content), asked twice, then with every tile in.
    const registry = round(NABRZEZE);
    setLublinTables(registry.tables);
    vi.resetModules();
    const crowd = (await import("../src/content/crowd")) as typeof Crowd;
    const held = new Set(registry.tilesIn());
    const out = new Set(INDEX.tiles.filter((t) => !held.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id)));
    const walked = MAP_CHUNKS.filter((c) => out.has(c.id) && (c.district === "shinsekai-7" || c.district === "kanal") && crowdLanesOf(c.id).length > 0).map((c) => c.id);
    expect(walked.length).toBeGreaterThan(2);
    for (const id of walked) for (let k = 0; k < 2; k++) expect(() => crowd.crowdLanesOf(id), id).toThrow(/its tile is not loaded/);
    for (const t of INDEX.tiles) if (!held.has(t.id)) registry.enter(t.id, content(t.id));
    for (const id of walked) expect(crowd.crowdLanesOf(id), id).toEqual(crowdLanesOf(id));
  });

  it("keeps a barrier beside the tiles round the quay off the crowd's lanes of the chunks in its reach alone, as the city's", async () => {
    const registry = round(NABRZEZE);
    setLublinTables(registry.tables);
    vi.resetModules();
    const room = (await import("../src/content/barrier-room")) as typeof BarrierRoom;
    const held = new Set(registry.tilesIn());
    const all = INDEX.tiles.flatMap((t) => t.chunks.map((c) => ({ ...c, held: held.has(t.id) })));
    const gap = (b: (typeof all)[number]["bounds"], x: number, z: number) => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
    // Points of the held chunks 2.2 to 6 m off a chunk whose tile is not in: within the cell's list, past a barrier's reach.
    const [wrong, failed]: [string[], string[]] = [[], []];
    let asked = 0;
    for (const { bounds: b } of all.filter((c) => c.held))
      for (let x = b.minX + 0.5; x < b.maxX; x += 3)
        for (let z = b.minZ + 0.5; z < b.maxZ; z += 3) {
          const off = Math.min(...all.filter((c) => !c.held).map((c) => gap(c.bounds, x, z)));
          if (off < 2.2 || off > 6) continue;
          for (const r of [0.65, 1]) {
            asked++;
            try {
              if (room.nearCrowdLane(x, z, r) !== nearCrowdLane(x, z, r)) wrong.push(`${x},${z} ${r}`);
            } catch (e) {
              failed.push(`${x},${z} ${r}: ${(e as Error).message}`);
            }
          }
        }
    expect(failed).toEqual([]);
    expect(wrong).toEqual([]);
    expect(asked).toBeGreaterThan(200);
  });

  it("finds the chunk under a point by the chunks' grid, reading the bounds of those round it alone", async () => {
    const seen: string[] = [];
    const watched = CITY.chunks.map((c) => new Proxy(c, { get: (t, k) => (k === "bounds" && seen.push(c.id), Reflect.get(t, k)) }));
    setLublinTables({ ...CITY, chunks: watched });
    vi.resetModules();
    const terrain = (await import("../src/content/lublin/terrain")) as typeof Terrain;
    const map = (await import("../src/content/lublin/map-chunks")) as typeof MapChunks;
    for (const [x, z] of [...HELD, ...QUAYS]) {
      // The first lookup lays the terrain and the decks round the point (they read the bounds near it); the second, the ground's own.
      expect(terrain.groundY(x, z), `${x},${z}`).toBe(groundY(x, z));
      seen.length = 0;
      expect(terrain.groundY(x, z), `${x},${z}`).toBe(groundY(x, z));
      // The bounds of the chunks whose box meets the point's 16 m cell, no more.
      const cell = { minX: Math.floor(x / 16) * 16, maxX: Math.floor(x / 16) * 16 + 16, minZ: Math.floor(z / 16) * 16, maxZ: Math.floor(z / 16) * 16 + 16 };
      const near = new Set(map.MAP_REACH.near(cell, 0).map((c) => c.id));
      expect([...new Set(seen)].filter((id) => !near.has(id)), `${x},${z}`).toEqual([]);
    }
  });
});

/*
 * The city's streamer over the tiles round a point (ADR-0115 B3c6d1b): it makes the ground over the plan (B3c6d1), the
 * city's level graph and the stream catalog when the world is set up, wherever she stands. The graph takes the terrain
 * under Alchemia's nodes from the table baked of it, and the catalog takes the ids of W-3's props by their baked count,
 * reading them when W-3 is first asked for: so neither reads a chunk round the start (W-3's props stand on the quay's
 * terrain) nor over the quay (Alchemia's terrain reads Krakowskie's through the seams).
 */
describe("the city's streamer over the map tiles' registry (ADR-0115 B3c6d1b)", () => {
  it("is made round the start, the quay and east of it reading no chunk whose tile is not in, its ids and graph the city's", async () => {
    const city = (await import("../src/world/streaming")) as typeof Streaming;
    const ids = (await import("../src/world/factory")) as typeof Factory;
    const want = new city.WorldStreamer(new ids.IdAllocator());
    for (const at of [START, NABRZEZE, QUAY]) {
      const { reads } = shutRound(at);
      const over = (await import("../src/world/streaming")) as typeof Streaming;
      const made = new over.WorldStreamer(new ((await import("../src/world/factory")) as typeof Factory).IdAllocator());
      expect(reads, JSON.stringify(at)).toEqual([]);
      expect(made.passerbyIds).toEqual(want.passerbyIds);
      expect(made.nav).toEqual(want.nav);
      setLublinTables(CITY);
      vi.resetModules();
    }
  });

  it("keeps the furniture round the quay clear of the game's characters reading the places of those near it alone, as the city", async () => {
    // The furniture of the quay's chunks and points round each character standing there: `nearGame` files the
    // characters by the points their places were asked for, so it computes no place off the tiles round the quay.
    const quay = CITY.chunks.filter((c) => c.id.startsWith("nabrzeze-") && c.id !== "nabrzeze-w3");
    const inQuay = (x: number, z: number) => quay.some(({ bounds: b }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
    const points = [
      ...quay.flatMap((c) => LUBLIN_STREET_PROPS[c.id] ?? []),
      ...GAME_ACTORS.map((a) => spotAnchor(a.spawn.position)).flatMap((a) => [0.5, 1.4, 1.6, 6].flatMap((d) => [{ x: a.x + d, z: a.z }, { x: a.x, z: a.z - d }])),
    ].filter((p) => inQuay(p.x, p.z));
    const { reads } = shutRound(NABRZEZE);
    const over = (await import("../src/content/street-props")) as typeof StreetProps;
    const got = points.map((p) => over.nearGame(p.x, p.z, 0.3));
    expect(reads).toEqual([]);
    expect(got).toEqual(points.map((p) => nearGame(p.x, p.z, 0.3)));
    expect(points.length).toBeGreaterThan(300);
    expect(got.filter(Boolean).length).toBeGreaterThan(10);
  });
});

/*
 * The residents' spots and the world set up over the tiles round a point (ADR-0115 B3c6d1c): a chunk's crowd spots and
 * passers-by's spots are made of the sources given to it or anchored within the baked shift of its bounds and its own
 * seats, so they read the map round it alone; a read that fails keeps nothing (k1498), a list's failure included. With
 * the scenes' solids made for the chunks their sites meet, the world set up round the start, Nabrzeże and east of the
 * quay reads no chunk whose tile is not in, and is the city's.
 */

/** A spot as plain data: where and how it stands, in which chunk. */
const plainSpot = (s: { chunk: string; at: { x: number; y: number; z: number }; yaw: number }) => ({ ...s, at: { x: s.at.x, y: s.at.y, z: s.at.z } });

describe("the residents' spots and the world's setup over the map tiles' registry (ADR-0115 B3c6d1c)", () => {
  it("keeps no spots made over a chunk whose neighbours' tiles are not in (k1498), and gives the city's once they are", async () => {
    // Round Nabrzeże: Podzamcze's chunks in, their seats by the furniture and passages of Stare Miasto's and Podzamcze's out.
    const registry = round(NABRZEZE);
    setLublinTables(registry.tables);
    vi.resetModules();
    const crowd = (await import("../src/content/crowd")) as typeof Crowd;
    const held = new Set(registry.tilesIn());
    const ids = INDEX.tiles.filter((t) => held.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id));
    const failing = ids.filter((id) => {
      try {
        crowd.crowdSpotsOf(id);
        return false;
      } catch {
        return true;
      }
    });
    expect(failing.length).toBeGreaterThan(2);
    for (const id of failing) expect(() => crowd.crowdSpotsOf(id), id).toThrow(/its tile is not loaded/);
    for (const t of INDEX.tiles) if (!held.has(t.id)) registry.enter(t.id, content(t.id));
    for (const id of failing) expect(crowd.crowdSpotsOf(id).map(plainSpot), id).toEqual(CROWD_SPOTS.filter((s) => s.chunk === id).map(plainSpot));
  });

  it("keeps none of a chunk's spots when one of its lists fails, and makes them all when asked again (k1498)", async () => {
    // One wall spot of the deptak's, after others of its chunk, fails once: its chunk's passers-by's spots fail, then are the city's.
    vi.resetModules();
    let failed = 0;
    vi.doMock("../src/content/lublin/places", async (original) => {
      const real = await original<typeof Places>();
      return { ...real, againstWall: (x: number, z: number, off?: number) => (x === 316.6 && z === -73.5 && failed++ === 0 ? (() => { throw new Error("ghost"); })() : real.againstWall(x, z, off)) };
    });
    try {
      const spots = (await import("../src/content/activity-spots")) as typeof ActivitySpots;
      expect(() => spots.activitySpotsOf("krakowskie-2-0")).toThrow("ghost");
      const want = ACTIVITY_SPOTS.filter((s) => s.chunk === "krakowskie-2-0").map(plainSpot);
      expect(want.length).toBeGreaterThan(3);
      expect(spots.activitySpotsOf("krakowskie-2-0").map(plainSpot)).toEqual(want);
    } finally {
      vi.doUnmock("../src/content/lublin/places");
    }
  });

  it("keeps each scene's solids of a chunk's street in its card's site, each in a chunk that meets it", () => {
    for (const [name, points] of Object.entries(STREET_SCENES)) {
      const site = streetSceneSite(name as keyof typeof STREET_SCENES);
      const pts = points();
      expect(pts.length, name).toBeGreaterThan(0);
      for (const p of pts) {
        const b = MAP_CHUNKS.find((c) => c.id === mapChunkOf(p.x, p.z))!.bounds;
        expect(p.x >= site.minX && p.x <= site.maxX && p.z >= site.minZ && p.z <= site.maxZ, `${name} ${p.x},${p.z}`).toBe(true);
        expect(b.minX <= site.maxX && b.maxX >= site.minX && b.minZ <= site.maxZ && b.maxZ >= site.minZ, `${name} ${p.x},${p.z}`).toBe(true);
      }
    }
  });

  /** The world set up round `at` over the tiles round it, its ghosts shut from the start, and over the city: the ghosts' reads and the passers-by. */
  const setUpAt = async (at: { x: number; z: number }) => {
    const worldAt = async () => {
      const m0 = (await import("../src/content/district-m0")) as typeof M0;
      const sim = (await import("../src")) as typeof Sim;
      Object.assign(m0.PLAYER_SPAWN, { position: sim.ground(at.x, at.z, 0.05) });
      const s = sim.Simulation.create({ seed: 3, crowd: "high", traffic: "high" });
      for (let k = 0; k < 3; k++) s.step();
      return [...s.world].map((e) => ({ id: e.id, keys: Object.keys(e).sort().join(), x: e.position?.x, z: e.position?.z }));
    };
    const { reads } = shutRound(at);
    const got = await worldAt();
    expect(reads, JSON.stringify(at)).toEqual([]);
    setLublinTables(CITY);
    vi.resetModules();
    expect(got, JSON.stringify(at)).toEqual(await worldAt());
    expect(got.some((e) => e.keys.includes("player")), JSON.stringify(at)).toBe(true);
    return got.filter((e) => e.keys.includes("passerby")).length;
  };

  it("sets the world up round the start, its ghosts (the quay's) shut from the start, reading none of them, as the city", async () => {
    // The crowd stands and walks round her: its spots were made over the ghosts.
    expect(await setUpAt(START)).toBeGreaterThan(20);
  });

  it("sets the world up round Nabrzeże and east of the quay, its ghosts shut from the start, reading none of them, as the city", async () => {
    expect(await setUpAt(NABRZEZE)).toBeGreaterThan(4);
    await setUpAt(QUAY);
  });
});
