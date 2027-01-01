import { afterEach, describe, expect, it, vi } from "vitest";
import { type GroundPoint, type Vec3, tileSlot } from "@seki/core";
import type { ActorDef } from "../src/content/builders";
import type { ChunkDef } from "../src/content/world-map";
import { actorChunkOf } from "../src/content/world-map";
import { type SetPieceBlock, clearedBy } from "../src/content/cleared-buildings";
import { lazyArray, lazyHeight, lazyPlace, lazyPoint, pointAnchor, pointRead } from "../src/content/lazy";
import { buildingWalls, placesOn, spotNear } from "../src/content/lublin/places";
import { chunkReach } from "../src/content/lublin/chunk-reach";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import type { LublinChunkData } from "../src/content/lublin/types";
import { IdAllocator } from "../src/world/factory";
import { StreamCatalog } from "../src/world/stream-catalog";

/*
 * The content's places read on first use (ADR-0115 B3b3b): a place by the walls or on the ground is a lazy point
 * (Virtual Proxy), whose coordinates read the map's buildings and terrain only when someone looks, and whose anchor,
 * the point asked for, gives a keyed character's chunk without them. A copy, `JSON.stringify` and `structuredClone`
 * read it as the plain point it stands for (the saves).
 */

const INDEX = new Set(["id", "district", "bounds"]);
const ghost = (c: LublinChunkData): LublinChunkData =>
  new Proxy({ id: c.id, district: c.district, bounds: c.bounds } as LublinChunkData, {
    get: (t, key) => {
      if (typeof key === "symbol" || INDEX.has(key)) return Reflect.get(t, key);
      throw new Error(`chunk ${c.id}: its tile is not loaded, ${String(key)} read`);
    },
  });

afterEach(() => vi.resetModules());

describe("the content's places read on first use (ADR-0115 B3b3b)", () => {
  it("computes a lazy point once, on its first read, and reads as the plain point it stands for", () => {
    let calls = 0;
    const p = lazyPoint({ x: 1, z: 2 }, () => (calls++, { x: 1.5, y: 7, z: 2.5 }));
    expect([calls, pointRead(p), pointAnchor(p)]).toEqual([0, false, { x: 1, z: 2 }]);
    expect(p.z).toBe(2.5);
    expect([p.x, p.y, calls, pointRead(p)]).toEqual([1.5, 7, 1, true]);
    expect({ ...p }).toEqual({ x: 1.5, y: 7, z: 2.5 });
    expect(Object.keys(p)).toEqual(["x", "y", "z"]);
    expect(JSON.parse(JSON.stringify({ at: p }))).toEqual({ at: { x: 1.5, y: 7, z: 2.5 } });
    expect(structuredClone(p)).toEqual({ x: 1.5, y: 7, z: 2.5 });
    expect(p).toEqual({ x: 1.5, y: 7, z: 2.5 });
    // A copy is the plain point: no anchor of its own.
    expect(pointAnchor({ ...p })).toEqual({ x: 1.5, y: 7, z: 2.5 });
    // A height alone: its x and z read nothing.
    const h = lazyHeight(3, 4, () => (calls++, 9));
    expect([h.x, h.z, calls, pointRead(h)]).toEqual([3, 4, 1, false]);
    expect([h.y, calls, { ...h }]).toEqual([9, 2, { x: 3, y: 9, z: 4 }]);
    expect(pointRead({ x: 0, y: 0, z: 0 } as Vec3)).toBe(true);
  });

  it("computes a lazy array again after its computation failed, instead of finding it empty (ADR-0115 B3b3b2a)", () => {
    // A chunk whose tile is not loaded yet fails the first use; once it is in, the next use is the array.
    let loaded = false;
    const items = lazyArray(() => {
      if (!loaded) throw new Error("chunk x: its tile is not loaded");
      return [1, 2, 3];
    });
    expect(() => items.length).toThrow("its tile is not loaded");
    loaded = true;
    expect([...items]).toEqual([1, 2, 3]);
  });

  it("fails a lazy array read from within its own computation, instead of reading it empty or half made (ADR-0115 B3b3b2b)", () => {
    let self = false;
    const items: readonly number[] = lazyArray(() => [1, self ? items.length : 2, 3]);
    self = true;
    expect(() => items[0]).toThrow("read while it was being computed");
    // The cycle gone, the next use computes it whole.
    self = false;
    expect([...items]).toEqual([1, 2, 3]);
  });

  it("places by the walls and on the ground without reading the map; a read reads it, naming a chunk not loaded", () => {
    const chunks = MAP_CHUNKS.map(ghost);
    const walls = buildingWalls(chunks, chunkReach(chunks));
    const places = placesOn(walls, () => {
      throw new Error("ground read");
    });
    const at = places.spotNear(559.6, -83.5);
    const wall = places.againstWall(571.5, -31, 0.16);
    expect([pointAnchor(at), pointAnchor(wall.at), walls.loaded()]).toEqual([{ x: 559.6, z: -83.5 }, { x: 571.5, z: -31 }, []]);
    expect(() => at.x).toThrow("its tile is not loaded");
    expect(() => wall.yaw).toThrow("its tile is not loaded");
    // With the walls in, the ground is read only for the height.
    const city = placesOn(buildingWalls(MAP_CHUNKS, chunkReach(MAP_CHUNKS)), () => {
      throw new Error("ground read");
    });
    const spot = city.spotNear(559.6, -83.5);
    expect(() => spot.y).toThrow("ground read");
    expect(Number.isFinite(city.againstWall(571.5, -31).yaw)).toBe(true);
  });

  it("reads a place's x and z by the walls alone, its ground only when its height is read (ADR-0115 B3c6d1e step 5)", () => {
    const calls = { place: 0, height: 0 };
    const p = lazyPlace({ x: 1, z: 2 }, () => (calls.place++, { x: 1.5, z: 2.5 }), (q) => (calls.height++, q.x + 5));
    expect([p.x, p.z, calls, pointRead(p), pointAnchor(p)]).toEqual([1.5, 2.5, { place: 1, height: 0 }, false, { x: 1, z: 2 }]);
    expect([p.y, { ...p }, calls, pointRead(p)]).toEqual([6.5, { x: 1.5, y: 6.5, z: 2.5 }, { place: 1, height: 1 }, true]);
    // The city's places: which chunk holds one, and whether it is near a seat, read no terrain (a neighbour's whole grid).
    const city = placesOn(buildingWalls(MAP_CHUNKS, chunkReach(MAP_CHUNKS)), () => {
      throw new Error("ground read");
    });
    const spot = city.spotNear(559.6, -83.5);
    const wall = city.againstWall(571.5, -31, 0.16);
    expect([Number.isFinite(spot.x + spot.z), Number.isFinite(wall.at.x + wall.at.z + wall.yaw)]).toEqual([true, true]);
    expect(() => wall.at.y).toThrow("ground read");
  });

  it("knows a keyed character by key and chunk without its place, and makes it with its place still unread", () => {
    const place = lazyPoint({ x: 50, z: 50 }, () => {
      throw new Error("place read");
    });
    const def: ActorDef = { kind: "npc", spawn: { key: "lazy-npc", position: place, yaw: 0 }, preset: "civilian", faction: "civilians" };
    expect(actorChunkOf(def)).toBe(actorChunkOf({ ...def, spawn: { ...def.spawn, position: { x: 50, y: 0, z: 50 } } }));
    const chunk: ChunkDef = { id: "lazy", district: "kanal", bounds: { minX: 10, maxX: 100, minZ: 10, maxZ: 100 }, tile: tileSlot(0, 0), props: [], actors: [def] };
    const catalog = new StreamCatalog(new IdAllocator(), [chunk], [], []);
    const t = catalog.placeOf("lazy-npc", []);
    expect([t?.key, t?.chunk, pointRead(place)]).toEqual(["lazy-npc", "lazy", false]);
    const npc = t!.make();
    expect([npc.position === place, pointRead(place)]).toEqual([true, false]);
    expect(() => npc.position!.x).toThrow("place read");
  });

  it("loads the content without reading the places of the encounters' rewards, Kaito's job under the footbridge and Hideo's bus stop", async () => {
    vi.resetModules();
    await import("../src");
    const { lazyFilled, pointRead: read } = await import("../src/content/lazy");
    // Nor the crowd's spots by the walls (v1415: computed at once they read 34 places more, 98 instead of 64).
    const { CROWD_SPOTS } = await import("../src/content/crowd");
    expect(lazyFilled(CROWD_SPOTS)).toBe(false);
    const { MICRO_SPOTS } = await import("../src/content/encounter-rewards");
    const { KANAL_CONTRACT_SITE_SPAWNS } = await import("../src/content/district-kanal");
    const { HIDEO_BUS_STOP } = await import("../src/content/schedules");
    const places: readonly GroundPoint[] = [...Object.values(MICRO_SPOTS).flat(), ...KANAL_CONTRACT_SITE_SPAWNS.kanal_bridge, HIDEO_BUS_STOP];
    expect(places.length).toBe(33);
    expect(places.filter((p) => read(p))).toEqual([]);
    // The same places as on the first read of a fresh graph: the walls' and the ground's answer does not hang on when.
    expect(spotNear(729.5, 156)).toEqual({ ...HIDEO_BUS_STOP });
    // And the crowd's spots were a lazy array not yet computed, not a plain one (which `lazyFilled` never names).
    expect(CROWD_SPOTS.length).toBeGreaterThan(0);
    expect(lazyFilled(CROWD_SPOTS)).toBe(true);
  });

  it("keeps a building standing under a set piece's block off the ground, cleared under one on it (a case laid by hand)", () => {
    const block = (onGround: boolean): SetPieceBlock => ({ minX: 0, maxX: 4, minZ: 0, maxZ: 4, onGround: () => onGround });
    // A house reaching 1 m under the block's corner, far from any cleared square.
    const house = { x: 0, z: 0, outline: [3, 3, 20, 3, 20, 20, 3, 20] };
    expect(clearedBy([block(false)], [], house)).toBe(false);
    expect(clearedBy([block(true)], [], house)).toBe(true);
  });
});
