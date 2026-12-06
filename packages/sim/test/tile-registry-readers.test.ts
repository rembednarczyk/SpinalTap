import { afterEach, describe, expect, it, vi } from "vitest";
import { BARRIER_THICKNESS, type GroundPoint, LAMP_HOSTS, STANDING_LAMPS, type StreetPropItem, segmentDistance } from "@seki/core";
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
import { INDEX, NOT_LOADED, content, enterQuay, load, overRegistry } from "./fixtures/tile-registry";
import { MapTileRegistry } from "../src/content/lublin/tiles";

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
  return best?.p ?? null;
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
