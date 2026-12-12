import { afterEach, describe, expect, it, vi } from "vitest";
import { type GroundPoint, segmentDistance } from "@seki/core";
import type * as WorldMap from "../src/content/world-map";
import type * as StreetProps from "../src/content/street-props";
import type * as BarrierRoom from "../src/content/barrier-room";
import { ALCHEMIA_CHUNK, WORLD_CHUNKS, gamePropsOf } from "../src/content/world-map";
import { LUBLIN_STREET_PROPS } from "../src/content/lublin";
import { clearOfGame, nearGame } from "../src/content/street-props";
import { nearFlight, pointsOf } from "../src/content/barrier-room";
import { GAME_SCENES, rectsMeet } from "../src/content/game-scenes";
import { type StaticProp, placedLater } from "../src/content/builders";
import { groundReads } from "../src/content/world-barriers";
import { BUILDING_OVERHANG, MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { boxOfPairs, chunkReach, chunksNearPoint } from "../src/content/lublin/chunk-reach";
import type { LublinChunkData } from "../src/content/lublin/types";
import type { PassageSite } from "../src/content/lublin/gate-passages";
import { inBuilding } from "../src/content/lublin/places";
import { FLIGHT_RAMPS, LISTED_OVERHANG, chunkFlightRamps } from "../src/content/lublin/terrain-items";
import { HAND_PASSAGES, PASSAGES, PASSAGE_OVERHANG, mapPassagesOf } from "../src/content/lublin/sites";
import { W3_BOUNDS } from "../src/content/tessen-w3/site";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { INDEX, NOT_LOADED, content, enterQuay, load, overRegistry, text } from "./fixtures/tile-registry";
import { MapTileRegistry } from "../src/content/lublin/tiles";
import { CONTENT_REACH } from "../src/content/lublin/content-reach.generated";
import { KANAL_PROPS } from "../src/content/district-kanal";
import { CAR_WASH_PROPS } from "../src/content/district-car-wash";

/**
 * The whole city's readers on a chunk's `props` and the furniture's clearance (ADR-0115 B3c2b): the passages by chunk,
 * the game's props by scene, the flights by chunk. Over the registry of the tiles round the start the start's chunks'
 * props, the furniture's clearance and the barriers' flights there are the city's, reading no chunk of the quay; a
 * place by W-3 gives the city's answer too, its scene's blocks baked (B3c6d1e step 3), and so once the quay's tiles are in.
 */

const CITY = lublinTables();
/** The start's chunks, both gates' and Trasa Podziemna's, Alchemia's with its market. */
const CHUNKS = ["krakowskie-2-0", "krakowskie-1-1", "stare-miasto-0-0", "stare-miasto-1-1", ALCHEMIA_CHUNK];
/** By W-3's tower, on the quay. */
const W3_SPOT = { x: 2491, z: 386 };

const chunkOf = (chunks: readonly WorldMap.ChunkDef[], id: string): WorldMap.ChunkDef => chunks.find((c) => c.id === id)!;
type Box = { minX: number; maxX: number; minZ: number; maxZ: number };
/** How far a box reaches past another, at most (m). */
const pastBounds = (b: Box, bounds: Box): number => Math.max(bounds.minX - b.minX, b.maxX - bounds.maxX, bounds.minZ - b.minZ, b.maxZ - bounds.maxZ, 0);

/** The flights' segments over the whole map: the ramps of `FLIGHT_RAMPS` and every chunk's lines (the one grid before B3c2b). */
const flightSegments = (): (readonly [GroundPoint, GroundPoint])[] => [
  ...FLIGHT_RAMPS.map((r) => [r.a, r.b] as const),
  ...MAP_CHUNKS.flatMap((c) =>
    (c.flights ?? []).flatMap((f) => {
      const line = pointsOf(f.line);
      return line.slice(1).map((p, k) => [line[k]!, p] as const);
    }),
  ),
];

afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

describe("a chunk's props and the furniture's clearance by scene and by chunk (ADR-0115 B3c2b)", () => {
  it("makes the start's chunks' props over the registry round the start as the city's, a quay chunk's once its tiles are in", async () => {
    const registry = overRegistry();
    const wm = (await import("../src/content/world-map")) as typeof WorldMap;
    for (const id of CHUNKS) expect(text(chunkOf(wm.WORLD_CHUNKS, id).props), id).toBe(text(chunkOf(WORLD_CHUNKS, id).props));
    expect(() => chunkOf(wm.WORLD_CHUNKS, "nabrzeze-1-1").props).toThrow(NOT_LOADED);
    enterQuay(registry);
    expect(text(chunkOf(wm.WORLD_CHUNKS, "nabrzeze-1-1").props)).toBe(text(chunkOf(WORLD_CHUNKS, "nabrzeze-1-1").props));
  });

  it("groups a scene's props only for a chunk its site meets", async () => {
    vi.resetModules();
    const wm = (await import("../src/content/world-map")) as typeof WorldMap;
    // Podzamcze's east, off every scene: nothing grouped; the start's chunk, by Krakowskie's scene alone.
    void chunkOf(wm.WORLD_CHUNKS, "podzamcze-2-0").props;
    expect(wm.gameScenesGroupedSoFar()).toEqual([]);
    void chunkOf(wm.WORLD_CHUNKS, "krakowskie-2-0").props;
    expect(wm.gameScenesGroupedSoFar()).toEqual(["M0"]);
  });

  it("keeps the start's furniture, passages and flights clear as the city does without the quay; W-3 too, its blocks baked", async () => {
    const registry = overRegistry();
    const sp = (await import("../src/content/street-props")) as typeof StreetProps;
    const br = (await import("../src/content/barrier-room")) as typeof BarrierRoom;
    const items = CHUNKS.flatMap((id) => LUBLIN_STREET_PROPS[id] ?? []);
    // By every passage of the chunks round the start, just inside and outside its corridor, at its ends and middle.
    const passages = [...HAND_PASSAGES, ...MAP_CHUNKS.filter((c) => !c.id.startsWith("nabrzeze-")).flatMap(mapPassagesOf)];
    const byPassages = passages.flatMap((p) => {
      const len = Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z);
      const [ux, uz] = [(p.to.x - p.from.x) / len, (p.to.z - p.from.z) / len];
      return [0.1, 0.5, 0.9].flatMap((t) => [0.95, 1.05].flatMap((s) => [1, -1].map((side) => ({ x: p.from.x + ux * len * t + uz * side * s * (p.width / 2 + 0.6), z: p.from.z + uz * len * t - ux * side * s * (p.width / 2 + 0.6) }))));
    });
    const points = [...items, ...byPassages];
    let [kept, flights] = [0, 0];
    for (const p of points) {
      for (const [r, pad] of [[0.3, 0], [2.5, 2.5]] as const) {
        const want = clearOfGame(p.x, p.z, r, pad);
        expect(sp.clearOfGame(p.x, p.z, r, pad), `${p.x},${p.z} r ${r}`).toBe(want);
        if (!want) kept++;
      }
      const near = nearFlight(p.x, p.z, 1.9);
      expect(br.nearFlight(p.x, p.z, 1.9), `${p.x},${p.z}`).toBe(near);
      if (near) flights++;
    }
    // Both answers among the points, or the test proves nothing.
    expect([kept > 10, kept < points.length * 2 - 10, flights > 0]).toEqual([true, true, true]);
    // W-3's blocks are baked (B3c6d1e step 3, `scene-blocks.generated.ts`): a place by its tower is the city's before the
    // quay's tiles are in, as after; before, its props stood on the quay's terrain and the read failed naming the chunk.
    expect(sp.nearGame(W3_SPOT.x, W3_SPOT.z, 0.3)).toBe(nearGame(W3_SPOT.x, W3_SPOT.z, 0.3));
    expect(nearGame(W3_SPOT.x, W3_SPOT.z, 0.3)).toBe(true);
    enterQuay(registry);
    expect(sp.nearGame(W3_SPOT.x, W3_SPOT.z, 0.3)).toBe(nearGame(W3_SPOT.x, W3_SPOT.z, 0.3));
  });

  it("holds each scene's props in its site (a prop drawn only in its chunk), each passage under its chunk's building and its flights by its bounds", () => {
    const inBox = (b: Box, x0: number, x1: number, z0: number, z1: number) => x0 >= b.minX && x1 <= b.maxX && z0 >= b.minZ && z1 <= b.maxZ;
    let drawn = 0;
    for (const s of GAME_SCENES) {
      for (const p of s.props) {
        const at = `${s.name} ${p.center.x},${p.center.z}`;
        expect(inBox(s.site, p.center.x, p.center.x, p.center.z, p.center.z), at).toBe(true);
        if (p.view.kind === "block") {
          const [hx, hz] = [p.view.size.x / 2, p.view.size.z / 2];
          expect(inBox(s.site, p.center.x - hx, p.center.x + hx, p.center.z - hz, p.center.z + hz), at).toBe(true);
        }
        // A prop's chunk holds its centre (`mapChunkOf`): the chunk meets the site.
        const chunk = MAP_CHUNKS.find((c) => inBox(c.bounds, p.center.x, p.center.x, p.center.z, p.center.z));
        expect(chunk, at).toBeDefined();
        // A prop drawn only, with a size (W-3's basin water): past the site maybe, but in the bounds of the chunk it streams in.
        if (p.view.kind !== "block" && "size" in p.view) {
          const [hx, hz] = [p.view.size.x / 2, p.view.size.z / 2];
          const own = s.ownChunk ? W3_BOUNDS : chunk!.bounds;
          expect(inBox(own, p.center.x - hx, p.center.x + hx, p.center.z - hz, p.center.z + hz), at).toBe(true);
          drawn++;
        }
      }
    }
    expect(drawn).toBeGreaterThan(0);
    let [passages, worstPassage, worstFlight] = [0, 0, 0];
    for (const c of MAP_CHUNKS) {
      for (const p of c.passages ?? []) {
        passages++;
        expect(c.buildings.some((b) => b.id === p.building), `${c.id} ${p.building}`).toBe(true);
        const h = p.width / 2 + 0.3;
        worstPassage = Math.max(worstPassage, pastBounds({ minX: Math.min(p.from.x, p.to.x) - h, maxX: Math.max(p.from.x, p.to.x) + h, minZ: Math.min(p.from.z, p.to.z) - h, maxZ: Math.max(p.from.z, p.to.z) + h }, c.bounds));
      }
      for (const f of c.flights ?? []) worstFlight = Math.max(worstFlight, pastBounds(boxOfPairs(f.line), c.bounds));
      for (const r of chunkFlightRamps(c)) worstFlight = Math.max(worstFlight, pastBounds(boxOfPairs([r.a.x, r.a.z, r.b.x, r.b.z]), c.bounds));
    }
    expect(passages).toBeGreaterThan(40);
    expect(worstPassage).toBeLessThanOrEqual(PASSAGE_OVERHANG);
    expect(worstFlight).toBeLessThanOrEqual(LISTED_OVERHANG);
    // The hand-made passages' buildings are the map's, each in one chunk.
    for (const p of HAND_PASSAGES) expect(MAP_CHUNKS.filter((c) => c.buildings.some((b) => b.id === p.building)).length, p.building).toBe(1);
  });

  it("keeps a thing out of every passage, the map's from the chunks round it, as the scan over every passage does", () => {
    const into = (p: PassageSite, x: number, z: number, r: number): boolean => {
      const len = Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z);
      const s = ((x - p.from.x) * (p.to.x - p.from.x) + (z - p.from.z) * (p.to.z - p.from.z)) / len;
      const off = ((x - p.from.x) * (p.to.z - p.from.z) - (z - p.from.z) * (p.to.x - p.from.x)) / len;
      return s >= 0 && s <= len && Math.abs(off) < p.width / 2 + r + 0.3;
    };
    let [probes, inside] = [0, 0];
    for (const p of PASSAGES) {
      const len = Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z);
      const [ux, uz] = [(p.to.x - p.from.x) / len, (p.to.z - p.from.z) / len];
      for (const r of [0.3, 2.5]) {
        const d = p.width / 2 + r + 0.3;
        for (const t of [0.3, 0.5, 0.7]) {
          for (const s of [0.95, 1.05]) {
            for (const side of [1, -1]) {
              const [x, z] = [p.from.x + ux * len * t + uz * side * s * d, p.from.z + uz * len * t - ux * side * s * d];
              const want = !nearGame(x, z, r) && !(inBuilding(x, z) && PASSAGES.some((q) => into(q, x, z, r)));
              expect(clearOfGame(x, z, r), `${p.building} ${x},${z} r ${r}`).toBe(want);
              probes++;
              if (inBuilding(x, z) && PASSAGES.some((q) => into(q, x, z, r))) inside++;
            }
          }
        }
      }
    }
    expect([inside > probes / 10, inside < probes]).toEqual([true, true]);
  });

  it("lists a point's chunks by its cell, never fewer than its own query (chunks laid by hand)", () => {
    const chunks = Array.from({ length: 6 }, (_, i) => ({ id: `c${i}`, bounds: { minX: i * 10, maxX: i * 10 + 10, minZ: (i % 2) * 10, maxZ: (i % 2) * 10 + 10 } }) as unknown as LublinChunkData);
    const reach = chunkReach(chunks);
    const near = chunksNearPoint(reach, 3, 5);
    let differ = 0;
    for (let x = -12; x <= 72; x += 0.7) {
      for (let z = -12; z <= 32; z += 0.7) {
        for (const r of [0, 2, 5, 6.5]) {
          const own = reach.near({ minX: x, maxX: x, minZ: z, maxZ: z }, 3 + r);
          const got = near(x, z, r);
          expect(own.every((c) => got.includes(c)), `${x},${z} r ${r}`).toBe(true);
          if (r > 5) expect(got).toEqual(own);
          if (got.length !== own.length) differ++;
        }
      }
    }
    // The cells' lists hold more than a point's query somewhere, or they are no cache.
    expect(differ).toBeGreaterThan(0);
  });

  it("finds a flight near a point from the chunks round it as the scan over every flight does", () => {
    const segments = flightSegments();
    let [probes, near] = [0, 0];
    for (const [a, b] of segments) {
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
      for (const r of [1.9, 2.3]) {
        for (const s of [0.95, 1.05]) {
          for (const p of [a, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, b]) {
            for (const q of [{ x: p.x - uz * r * s, z: p.z + ux * r * s }, { x: p.x + uz * r * s, z: p.z - ux * r * s }]) {
              const want = segments.some(([c, d]) => segmentDistance(q.x, q.z, c.x, c.z, d.x, d.z) < r);
              expect(nearFlight(q.x, q.z, r), `${q.x},${q.z} r ${r}`).toBe(want);
              probes++;
              if (want) near++;
            }
          }
        }
      }
    }
    expect(near).toBeGreaterThan(probes / 10);
    expect(probes - near).toBeGreaterThan(probes / 10);
  });
});

/*
 * The game's props of a chunk alone (ADR-0115 B3c6d1e step 5, the curator's Z13): a chunk takes the scenes whose site
 * meets it, each grouped by its props' chunks, so in a module graph of its own with every other chunk and row of the
 * furniture noting what is read of it from the start, its props are the city's and read only the chunks the sites give
 * (`sceneReads`): those within `BUILDING_OVERHANG` of a site (the walls a sign is placed by) and, since step 6, the ground
 * under its own props alone (each prop's height read on first use, `placedLater`): the chunks within a vehicle's half
 * side (`onPaving` reads the ground under its corners) and what their terrain reads (`groundReads`). Before step 5 every
 * scene asked which of its props are Neon Koi's back's, so the Old Town's made the back's props on Krakowskie's terrain,
 * two rings of chunks off; before step 6 a scene's props stood on the terrain all along its site when it was grouped.
 */
const axisGap = (a: Box, b: Box): number => Math.max(0, a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);
/** How far off its centre a scene's prop reads the ground (m): a block's half side, a vehicle's corners on the paving. */
const PROP_FOOT = Math.max(...GAME_SCENES.flatMap((s) => (s.ownChunk ? [] : s.props.map((p) => (p.view.kind === "block" ? Math.max(p.view.size.x, p.view.size.z) / 2 : 0)))));
const sceneReads = (id: string): Set<string> => {
  const bounds = MAP_CHUNKS.find((c) => c.id === id)!.bounds;
  const walls = MAP_CHUNKS.filter((c) => GAME_SCENES.some((s) => rectsMeet(s.site, bounds) && axisGap(c.bounds, s.site) <= BUILDING_OVERHANG));
  return new Set([...walls.map((c) => c.id), ...groundReads(CITY.chunks, id, PROP_FOOT)]);
};

describe("a chunk's game props alone (ADR-0115 B3c6d1e step 5, Z13)", () => {
  afterEach(() => {
    setLublinTables(CITY);
    vi.resetModules();
  });

  // Step 6: what groups a scene by chunk, each prop's centre's x and z, reads the map's buildings alone (the walls a sign
  // hangs on), and only its height the ground under it; before, M0's and the Old Town's props stood on the terrain when
  // made, so a chunk by either site read the terrain of every chunk under it (228 m off).
  it("places the scenes' props by the walls alone, their heights on the ground on first use", async () => {
    const keys = new Set<string>();
    const chunks = CITY.chunks.map((c) => new Proxy(c, { get: (t, k, r) => (typeof k === "string" && !["id", "district", "bounds"].includes(k) && keys.add(k), Reflect.get(t, k, r) as unknown) }));
    setLublinTables({ ...CITY, chunks });
    vi.resetModules();
    const scenes = (await import("../src/content/game-scenes")) as { GAME_SCENES: typeof GAME_SCENES };
    const grouped = scenes.GAME_SCENES.filter((s) => s.name === "M0" || s.name === "kanal");
    expect(grouped.map((s) => text(s.props.map((p) => [p.center.x, p.center.z])))).toEqual(grouped.map((s) => text(GAME_SCENES.find((g) => g.name === s.name)!.props.map((p) => [p.center.x, p.center.z]))));
    expect([...keys]).toEqual(["buildings"]);
    expect(grouped.map((s) => text(s.props))).toEqual(grouped.map((s) => text(GAME_SCENES.find((g) => g.name === s.name)!.props)));
    expect(keys.has("terrain")).toBe(true);
  });

  it("places a prop with a moving part with its height", () => {
    const lift = { center: { x: 1, y: 2, z: 3 }, view: { kind: "block", size: { x: 1, y: 1, z: 1 } }, solid: true, mechanism: { kind: "door" } } as unknown as StaticProp;
    expect(() => placedLater({ x: 0, y: 0, z: 0 }, [lift])).toThrow(/moving part/);
    const crate = { center: { x: 1, y: 2, z: 3 }, view: { kind: "block", size: { x: 1, y: 1, z: 1 } }, solid: true } as unknown as StaticProp;
    let reads = 0;
    const at = { x: 10, z: 20, get y(): number { return (reads++, 5); } };
    const [placed] = placedLater(at, [crate], (q) => q.center.y + 0.5);
    expect([placed!.center.x, placed!.center.z, reads]).toEqual([11, 23, 0]);
    expect([placed!.center.y, placed!.center.y, reads]).toEqual([7.5, 7.5, 1]);
  });

  it.each(MAP_CHUNKS.map((c) => [c.id] as const))("gives chunk %s alone the city's game props, reading only the chunks its scenes' sites give", async (id) => {
    const read = new Set<string>();
    const note = (c: string): void => void (c !== id && read.add(c));
    const chunks = CITY.chunks.map((c) => (c.id === id ? c : new Proxy(c, { get: (t, k, r) => (typeof k === "string" && !["id", "district", "bounds"].includes(k) && note(c.id), Reflect.get(t, k, r) as unknown) })));
    const props = new Proxy(CITY.props, { get: (t, k, r) => (typeof k === "string" && MAP_CHUNKS.some((c) => c.id === k) && note(k), Reflect.get(t, k, r) as unknown) });
    setLublinTables({ ...CITY, chunks, props });
    vi.resetModules();
    const wm = (await import("../src/content/world-map")) as typeof WorldMap;
    expect(text(wm.gamePropsOf(id))).toBe(text(gamePropsOf(id)));
    const range = sceneReads(id);
    expect([...read].filter((c) => !range.has(c)).sort()).toEqual([]);
  });
});

/*
 * A lazy height is first read only once every tile its place reads is in (ADR-0115 B3c6d3, the curator's k1639 and
 * k1640): the tile under it and its `CONTENT_REACH` row. With a tile of the row still out, the read fails naming that
 * tile and keeps nothing; the tile in, it gives the whole city's height. KARAOKE's neon hangs 6.2 m off the edge of 2_0
 * (k1640), the car wash's props stand in 1_-1 by `placedLater` (M0's `parked` too).
 */
describe("a lazy height over the tiles round it (ADR-0115 B3c6d3, k1639, k1640)", () => {
  afterEach(() => {
    setLublinTables(CITY);
    vi.resetModules();
  });

  const karaoke = (props: readonly StaticProp[]) => props.find((p) => p.view.kind === "neon" && p.view.label === "KARAOKE")!;
  it.each([
    ["KARAOKE's neon", "2_0", "3_1", async () => karaoke((await import("../src/content/district-kanal")).KANAL_PROPS), async () => karaoke(KANAL_PROPS)],
    ["the car wash's first prop", "1_-1", "2_0", async () => (await import("../src/content/district-car-wash")).CAR_WASH_PROPS[0]!, async () => CAR_WASH_PROPS[0]!],
  ] as const)("reads %s's height in %s only with %s, its row's last, in", async (_, tile, late, over, city) => {
    const want = text((await city()).center);
    expect(CONTENT_REACH[tile]).toContain(late);
    const ids = INDEX.tiles.map((t) => t.id).filter((id) => id !== late);
    const registry = new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(ids.map((id) => [id, content(id)])), CONTENT_REACH);
    setLublinTables(registry.tables);
    vi.resetModules();
    const prop = await over();
    const at = { x: prop.center.x, z: prop.center.z };
    expect(INDEX.tiles.find((t) => t.chunks.some((c) => at.x >= c.bounds.minX && at.x <= c.bounds.maxX && at.z >= c.bounds.minZ && at.z <= c.bounds.maxZ))!.id).toBe(tile);
    const fails = new RegExp(`its tiles are not loaded, its height read \\(map tile ${late}\\)`);
    expect(() => prop.center.y).toThrow(fails);
    expect(() => prop.center.y).toThrow(fails);
    registry.enter(late, content(late));
    expect(text(prop.center)).toBe(want);
  });
});
