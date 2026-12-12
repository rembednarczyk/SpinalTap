import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_TRAFFIC_ROUTES_FILE } from "@seki/core";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { TrafficLayers } from "../src/content/lublin/traffic-layers";
import type { RouteRow, RouteTable, TrafficTile } from "../src/content/lublin/traffic-pieces";
import { INDEX, load, read } from "./fixtures/tile-registry";

/*
 * The systems' memories of the routes' geometry letting go of a route whose tile left (ADR-0115 B3c8b3b): a route's
 * bends (`traffic-bodies.ts`), its samples and the stretches where two routes' bodies meet, its points' box
 * (`traffic-body-stretches.ts`) and a trolleybus's timetable (`world/traffic.ts`). A tile that leaves and comes back
 * with other pieces between two uses gives what a module graph over those pieces from the start gives; while it is out,
 * a memory of its routes reads a ghost and throws naming it.
 */

const SOURCE = trafficSource();
afterEach(() => {
  setTrafficSource(SOURCE);
  vi.resetModules();
});

const TABLE = read(MAP_TRAFFIC_ROUTES_FILE);
const ROWS: readonly RouteRow[] = (TABLE as RouteTable).routes;
const LAYERS = new Map(INDEX.tiles.map((t) => [t.id, load(t.id, "traffic")] as const));
const SEED = 41;

/** A trolleybus's lane with a stop, and a tile of it with one. */
const TROLLEY = ROWS.findIndex((r) => r.use === "trolley" && r.tiles.some((t) => (LAYERS.get(t) as TrafficTile).pieces.some((p) => p.route === r.id && p.stops.length > 0)));
const STOP = ROWS[TROLLEY]!.tiles.find((t) => (LAYERS.get(t) as TrafficTile).pieces.some((p) => p.route === ROWS[TROLLEY]!.id && p.stops.length > 0))!;
/** The car's lanes on one tile, with an inner point: those meeting another lane is the probe's (`CAR`, picked in the test). */
const CARS = ROWS.flatMap((r, i) => (r.use === "cars" && r.tiles.length === 1 && (LAYERS.get(r.tiles[0]!) as TrafficTile).pieces.some((p) => p.route === r.id && p.points.length > 2) ? [i] : []));
let CAR = -1;
/** The tiles the probe changes: the trolleybus's and the car's. */
const tiles = (): string[] => [...new Set([STOP, ROWS[CAR]!.tiles[0]!])];

/**
 * The tile's layer with other pieces: the car's lane a kilometre east, an inner point of it moved 2 m, so its bends,
 * samples and box are others and it meets no lane it met; the trolleybus's lane one stop short, so its timetable is another.
 */
const changed = (id: string): TrafficTile => {
  const base = LAYERS.get(id) as TrafficTile;
  let [nudged, dropped] = [false, false];
  const pieces = base.pieces.map((p) => {
    if (p.route === ROWS[CAR]!.id) {
      const east = p.points.map(([x, z]) => [x + 1000, z] as const);
      if (nudged || east.length < 3) return { ...p, points: east };
      nudged = true;
      return { ...p, points: east.map(([x, z], k) => (k === 1 ? ([x, z + 2] as const) : ([x, z] as const))) };
    }
    if (dropped || p.route !== ROWS[TROLLEY]!.id || p.stops.length === 0) return p;
    dropped = true;
    return { ...p, stops: p.stops.slice(1) };
  });
  return { ...base, pieces };
};

/** The memories' modules in a graph of their own over the net `net`. */
const fresh = async (net: TrafficLayers) => {
  setTrafficSource({ net });
  vi.resetModules();
  const { bends } = await import("../src/systems/traffic-bodies");
  const { mayMeet, pointsBox } = await import("../src/systems/traffic-body-stretches");
  const { vehiclePlan } = await import("../src/world/traffic");
  return { bends, mayMeet, pointsBox, vehiclePlan };
};
type Memories = Awaited<ReturnType<typeof fresh>>;

/** What the memories give of the car's and the trolleybus's lanes: the lanes the car's met (`others`) both ways round. */
const read3 = (m: Memories, others: readonly number[]) => {
  const len = (i: number) => ROWS[i]!.length;
  return {
    bends: m.bends(CAR),
    box: m.pointsBox(CAR),
    // Each pair asked both ways, half of them the car's lane first: a pair's two keys are let go together.
    meets: others.flatMap((b, k) => {
      const [ab, ba] = [() => m.mayMeet(CAR, 0, len(CAR), b, 0, len(b)), () => m.mayMeet(b, 0, len(b), CAR, 0, len(CAR))];
      return k % 2 ? [ba(), ab()] : [ab(), ba()];
    }),
    plans: [0, 1, 2].map((k) => m.vehiclePlan(SEED, TROLLEY, k).phase),
  };
};

describe("the systems' memories of the routes letting go of a tile (ADR-0115 B3c8b3b)", () => {
  it("gives a tile back with other pieces between two uses as a graph over them from the start, and throws naming it while out", async () => {
    const net = new TrafficLayers(INDEX, TABLE, LAYERS);
    const m = await fresh(net);
    const meeting = (a: number) => ROWS.flatMap((r, b) => (b !== a && m.mayMeet(a, 0, ROWS[a]!.length, b, 0, r.length) ? [b] : []));
    CAR = CARS.find((a) => meeting(a).length > 0)!;
    const others = meeting(CAR);
    expect(others.length).toBeGreaterThan(0);
    const before = read3(m, others);
    // Out and back with other pieces, no use in between: the memories see it at their next use.
    for (const id of tiles()) net.leave(id);
    for (const id of tiles()) net.enter(id, changed(id));
    const back = read3(m, others);
    const want = read3(await fresh(new TrafficLayers(INDEX, TABLE, new Map([...LAYERS, ...tiles().map((id) => [id, changed(id)] as const)]))), others);
    expect(back).toEqual(want);
    for (const k of ["bends", "box", "meets", "plans"] as const) expect([k, back[k]]).not.toEqual([k, before[k]]);
    // Out: each memory of its routes reads a ghost.
    for (const id of tiles()) net.leave(id);
    const out = (tile: string) => new RegExp(`its tiles ${tile} are not loaded`);
    expect(() => m.bends(CAR)).toThrow(out(ROWS[CAR]!.tiles[0]!));
    expect(() => m.pointsBox(CAR)).toThrow(out(ROWS[CAR]!.tiles[0]!));
    expect(() => m.mayMeet(CAR, 0, 1, others[0]!, 0, 1)).toThrow(out(ROWS[CAR]!.tiles[0]!));
    expect(() => m.vehiclePlan(SEED, TROLLEY, 0)).toThrow(out(STOP));
    // Back as it was: what the memories gave first.
    for (const id of tiles()) net.enter(id, LAYERS.get(id));
    expect(read3(m, others)).toEqual(before);
  });
});
