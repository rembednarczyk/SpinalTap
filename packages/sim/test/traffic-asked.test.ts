import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { MAP_TRAFFIC_ROUTES_FILE, type MapTileBounds, type MapTileId } from "@seki/core";
import type * as Crowd from "../src/content/crowd";
import type * as Parked from "../src/content/parked-cars";
import type * as Lots from "../src/content/parked-lots";
import type * as Barriers from "../src/content/world-barriers";
import type * as Chunks from "../src/content/lublin/map-chunks";
import { trafficRoutes } from "../src/content/traffic-net";
import type { TrafficRoute } from "../src/content/traffic-lane";
import { byLane } from "../src/content/parked-cars";
import { onCarLane } from "../src/content/crowd";
import { nearCarLane } from "../src/content/barrier-room";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { ASK_OVERHANG, LANE_READ_REACH, TrafficLayers, TrafficRing } from "../src/content/lublin/traffic-layers";
import type { TrafficTile } from "../src/content/lublin/traffic-pieces";
import { INDEX, load, read } from "./fixtures/tile-registry";
import { mainReaders } from "./fixtures/traffic-main";

/*
 * The points the game asks the lanes at (ADR-0115 B3c5c3, the curator's W5b): a chunk's crowd round its streets and
 * squares (`onCarLane`), a tile's parked cars at their middles and ends (`byLane` in `fits` and `endsOffLanes`), a
 * chunk's barriers along their lines (`nearCarLane` in `barrierCuts`: baked since B3c6d1e step 4, so asked by the bake
 * and by the game only when the table misses a line). Each is asked as the content of a chunk of one tile is laid, so it
 * is answered with that tile's ring of `traffic` layers alone: no tile not loaded, and as main.
 */

const TABLE = read(MAP_TRAFFIC_ROUTES_FILE);
const LAYERS = new Map(INDEX.tiles.map((t) => [t.id, load(t.id, "traffic")] as const));
const SOURCE = trafficSource();
const TILE_OF = new Map(INDEX.tiles.flatMap((t) => t.chunks.map((c) => [c.id, t.id] as const)));
const CHUNKS_OF = new Map(INDEX.tiles.map((t) => [t.id, t.chunks.map((c) => c.bounds)] as const));
/** The first laying of the crowd, the parked cars and the barriers in a module graph of their own: the hook's own limit, as the app's first city (`CITY_BUILD_MS`). */
const LAY_MS = 60_000;

type Reader = "crowd" | "parked" | "barriers";
/** A point the game asked the lanes at for the content of a chunk of `tile`, by `reader`, within `r` of it. */
interface Ask {
  readonly tile: MapTileId;
  readonly reader: Reader;
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

const ASKED = new Map<string, Ask>();
let MAIN: readonly TrafficRoute[] = [];

/** How far (x, z) lies past the nearest of the tile's chunks (0 in one). */
const pastTile = (tile: MapTileId, x: number, z: number): number =>
  Math.min(...CHUNKS_OF.get(tile)!.map((b: MapTileBounds) => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ))));

/**
 * Lays every chunk's crowd, every tile's parked cars and cuts every chunk's barriers in a module graph of their own (nothing
 * laid before), over the whole city's layers, keeping each point asked by whose content asked it.
 */
beforeAll(async () => {
  MAIN = trafficRoutes();
  const full = new TrafficLayers(INDEX, TABLE, LAYERS);
  let asking: { tile: MapTileId; reader: Reader } | null = null;
  const tilesNear = (x: number, z: number, r: number) => {
    if (asking) ASKED.set(`${asking.tile} ${asking.reader} ${x} ${z} ${r}`, { ...asking, x, z, r });
    return full.tilesNear(x, z, r);
  };
  setTrafficSource({ net: { routes: full.routes, rows: full.rows, whole: (i) => full.whole(i), districts: full.districts, loops: full.loops, graph: full.graph, tilesNear } });
  vi.resetModules();
  const crowd = (await import("../src/content/crowd")) as typeof Crowd;
  const parked = (await import("../src/content/parked-cars")) as typeof Parked;
  const { PARKING_LOTS } = (await import("../src/content/parked-lots")) as typeof Lots;
  const { barrierCuts } = (await import("../src/content/world-barriers")) as typeof Barriers;
  const { MAP_CHUNKS } = (await import("../src/content/lublin/map-chunks")) as typeof Chunks;
  for (const c of MAP_CHUNKS) {
    asking = { tile: TILE_OF.get(c.id)!, reader: "crowd" };
    crowd.chunkCrowdLanes(c);
  }
  for (const lot of PARKING_LOTS()) {
    asking = { tile: TILE_OF.get(lot.chunks[0]!.id)!, reader: "parked" };
    parked.parkedCarsInLot(lot);
  }
  // A barrier keeps off the crowd's lanes of the chunks round it (`crowdLanesOf`, B3c6d1): laid unasked first, as each chunk's are above.
  asking = null;
  for (const c of MAP_CHUNKS) crowd.crowdLanesOf(c.id);
  for (const c of MAP_CHUNKS) {
    asking = { tile: TILE_OF.get(c.id)!, reader: "barriers" };
    for (const b of c.barriers ?? []) barrierCuts(b);
  }
  setTrafficSource(SOURCE);
  vi.resetModules();
}, LAY_MS);

afterEach(() => setTrafficSource(SOURCE));

describe("the points the game asks the lanes at (ADR-0115 B3c5c3, W5b)", () => {
  it("asks for a chunk's content only within ASK_OVERHANG of its tile's chunks, and no farther than LANE_READ_REACH", () => {
    const asks = [...ASKED.values()];
    const of = (reader: Reader) => asks.filter((a) => a.reader === reader);
    // Each reader as the step that laid it: the crowd's carriageway reach, a car's clearance and half its width, a barrier's room and half its thickness.
    expect(of("crowd").every((a) => a.r === 2.6)).toBe(true);
    expect(of("parked").every((a) => a.r > 2 && a.r <= LANE_READ_REACH)).toBe(true);
    expect(of("barriers").every((a) => a.r < 2)).toBe(true);
    expect([of("crowd").length, of("parked").length, of("barriers").length].map((n) => n > 1000)).toEqual([true, true, true]);
    const past = (reader: Reader) => Math.max(...of(reader).map((a) => pastTile(a.tile, a.x, a.z)));
    // A crowd's loop runs over its chunk's edge, and past its tile's too; a barrier's line is clipped to its chunk, a parked car's body stands in its tile.
    expect(past("crowd")).toBeGreaterThan(1);
    expect(past("crowd")).toBeLessThanOrEqual(ASK_OVERHANG);
    // Within rounding: a barrier of Podwale clipped at its chunk's edge on its tile's edge lies 1e-14 m past it (ADR-0114).
    expect([past("barriers"), past("parked")].map((p) => p < 1e-9)).toEqual([true, true]);
  });

  it("answers every point a chunk's content asks at as main with only its tile's ring in, naming no tile not loaded", () => {
    const main = mainReaders(MAIN);
    const ring = new TrafficRing(INDEX, TABLE);
    const [wrong, failed]: [string[], string[]] = [[], []];
    let [asked, near, crossed] = [0, 0, 0];
    for (const t of INDEX.tiles) {
      const ids = ring.nextTo([t.id]);
      setTrafficSource({ net: new TrafficLayers(INDEX, TABLE, new Map(ids.map((id) => [id, LAYERS.get(id)!]))) });
      // The lanes of this tile's own pieces alone: what a reader without the ring would see.
      const own = mainReaders(((LAYERS.get(t.id) as TrafficTile).pieces ?? []).map((p) => ({ ...MAIN.find((r) => r.id === p.route)!, points: p.points })));
      for (const a of ASKED.values()) {
        if (a.tile !== t.id) continue;
        asked++;
        const [got, want, alone] = [{ byLane, onCarLane, nearCarLane }, main, own].map((on) => () =>
          a.reader === "crowd" ? on.onCarLane(a.x, a.z) : a.reader === "parked" ? on.byLane(a.x, a.z, a.r) : on.nearCarLane(a.x, a.z, a.r),
        );
        try {
          if (got!() !== want!()) wrong.push(`${t.id} ${a.reader} ${a.x},${a.z}`);
        } catch (e) {
          failed.push(`${t.id} ${a.reader} ${a.x},${a.z}: ${(e as Error).message}`);
        }
        if (want!()) near++;
        if (want!() && !alone!()) crossed++;
      }
    }
    expect(failed).toEqual([]);
    expect(wrong).toEqual([]);
    expect(asked).toBe(ASKED.size);
    expect(asked).toBeGreaterThan(40_000);
    // By a lane at a tile's edge the answer comes from the tile next door.
    expect(near).toBeGreaterThan(1000);
    expect(crossed).toBeGreaterThan(20);
  });
});
