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
/** The car's lanes with an inner point on their first tile: one meeting a lane off the tiles changed is the probe's (`CAR`, picked in the test). */
const CARS = ROWS.flatMap((r, i) => (r.use === "cars" && (LAYERS.get(r.tiles[0]!) as TrafficTile).pieces.some((p) => p.route === r.id && p.points.length > 2) ? [i] : []));
let CAR = -1;
/** The tiles the probe changes: the trolleybus's and the car's. */
const tiles = (): string[] => [...new Set([STOP, ROWS[CAR]!.tiles[0]!])];
/** The error of a route read while the tile `tile` of it is out. */
const out = (tile: string) => new RegExp(`its tiles (.+, )?${tile}(, .+)? are not loaded`);

/**
 * The tile's layer with other pieces: the car's lane's pieces there a kilometre east, an inner point of them moved 2 m, so its bends,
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

/** The bodies' module, the lanes and their poses in a graph of their own over the net `net`. */
const bodiesOver = async (net: TrafficLayers) => {
  setTrafficSource({ net });
  vi.resetModules();
  const { bodiesMeet } = await import("../src/systems/traffic-bodies");
  const { TRAFFIC_ROUTES } = await import("../src/content/traffic");
  const { lanePose } = await import("../src/world/traffic");
  return { bodiesMeet, pose: (route: number, s: number) => lanePose(TRAFFIC_ROUTES[route]!, s) };
};
type Memories = Awaited<ReturnType<typeof fresh>>;

/**
 * What the memories give of the car's and the trolleybus's lanes: the lanes the car's met (`others`) both ways round,
 * the car's lane first (`ab`) or last, so a pair's two keys must be let go together, whichever is asked first.
 */
const read3 = (m: Memories, others: readonly number[], first: "ab" | "ba") => {
  const len = (i: number) => ROWS[i]!.length;
  return {
    bends: m.bends(CAR),
    box: m.pointsBox(CAR),
    meets: others.flatMap((b) => {
      const [ab, ba] = [() => m.mayMeet(CAR, 0, len(CAR), b, 0, len(b)), () => m.mayMeet(b, 0, len(b), CAR, 0, len(CAR))];
      return first === "ab" ? [ab(), ba()] : [ba(), ab()];
    }),
    plans: [0, 1, 2].map((k) => m.vehiclePlan(SEED, TROLLEY, k).phase),
  };
};

describe("the systems' memories of the routes letting go of a tile (ADR-0115 B3c8b3b)", () => {
  it.each(["ab", "ba"] as const)("gives a tile back with other pieces between two uses as a graph over them from the start, and throws naming it while out (pairs %s)", async (first) => {
    const net = new TrafficLayers(INDEX, TABLE, LAYERS);
    const m = await fresh(net);
    const meeting = (a: number) => ROWS.flatMap((r, b) => (b !== a && m.mayMeet(a, 0, ROWS[a]!.length, b, 0, r.length) ? [b] : []));
    // A car's lane meeting one off the tiles the probe changes: that pair's key of the other lane first stays unless let go too.
    const off = (a: number, b: number) => !ROWS[b]!.tiles.some((t) => t === STOP || t === ROWS[a]!.tiles[0]);
    CAR = CARS.find((a) => meeting(a).some((b) => off(a, b)))!;
    const others = meeting(CAR);
    expect(others.filter((b) => off(CAR, b)).length).toBeGreaterThan(0);
    const read = (mm: Memories) => read3(mm, others, first);
    const before = read(m);
    // Out and back with other pieces, no use in between: the memories see it at their next use.
    for (const id of tiles()) net.leave(id);
    for (const id of tiles()) net.enter(id, changed(id));
    const back = read(m);
    const want = read(await fresh(new TrafficLayers(INDEX, TABLE, new Map([...LAYERS, ...tiles().map((id) => [id, changed(id)] as const)]))));
    expect(back).toEqual(want);
    for (const k of ["bends", "box", "meets", "plans"] as const) expect([k, back[k]]).not.toEqual([k, before[k]]);
    // Out: each memory of its routes reads a ghost.
    for (const id of tiles()) net.leave(id);
    expect(() => m.bends(CAR)).toThrow(out(ROWS[CAR]!.tiles[0]!));
    expect(() => m.pointsBox(CAR)).toThrow(out(ROWS[CAR]!.tiles[0]!));
    expect(() => m.mayMeet(CAR, 0, 1, others[0]!, 0, 1)).toThrow(out(ROWS[CAR]!.tiles[0]!));
    expect(() => m.vehiclePlan(SEED, TROLLEY, 0)).toThrow(out(STOP));
    // Back as it was: what the memories gave first.
    for (const id of tiles()) net.enter(id, LAYERS.get(id));
    expect(read(m)).toEqual(before);
  });
});

describe("a vehicle's bodies ahead letting go of a route whose tile left (ADR-0115 B3c8d, v1682)", () => {
  it("reads a sweep again once its route came back with other pieces, as a graph over them from the start", async () => {
    const car = (CAR = CARS[0]!);
    const tile = ROWS[car]!.tiles[0]!;
    const net = new TrafficLayers(INDEX, TABLE, LAYERS);
    const m = await bodiesOver(net);
    const other = await bodiesOver(new TrafficLayers(INDEX, TABLE, new Map([...LAYERS, [tile, changed(tile)] as const])));
    // A place on the car's lane whose stretch 15 m on lies elsewhere once the tile's pieces are a kilometre east.
    const s0 = Array.from({ length: Math.floor(ROWS[car]!.length / 5) }, (_, k) => k * 5).find((s) =>
      [0, 5, 10, 15].every((d) => Math.hypot(m.pose(car, s + d).x - other.pose(car, s + d).x, m.pose(car, s + d).z - other.pose(car, s + d).z) > 100),
    )!;
    const vehicle = (s: number, aside: number) => {
      const p = m.pose(car, s);
      const st = { route: car, index: 0, guest: false, half: { w: 1, l: 2.3 }, s, v: 0, aside, blocked: 0, horn: 0 };
      return { id: 1, position: { x: p.x, y: 0, z: p.z }, yaw: p.yaw, vehicle: st } as unknown as Parameters<typeof m.bodiesMeet>[0];
    };
    // Stepped aside: no stretch of the lanes is asked (`mayMeet`), only the bodies ahead.
    const [a, b] = [vehicle(s0, 0.5), vehicle(s0 + 10, 0)];
    const before = m.bodiesMeet(a, 15, b, 0);
    expect(before).not.toBeNull();
    net.leave(tile);
    net.enter(tile, changed(tile));
    const back = m.bodiesMeet(a, 15, b, 0);
    expect(back).toEqual(other.bodiesMeet(a, 15, b, 0));
    expect(back).toBeNull();
  });
});

describe("the narrow places of two lanes letting go of a route whose tile left (G-2375, ADR-0115 B3c8b3b)", () => {
  // Whichever of the two left, and whichever way round the pair was asked.
  it.each([0, 1])("reads them again once lane %i of the two came back with other pieces", async (moved) => {
    const net = new TrafficLayers(INDEX, TABLE, LAYERS);
    setTrafficSource({ net });
    vi.resetModules();
    const { narrowsBetween } = await import("../src/systems/traffic-narrows");
    // Chmielna's two lanes, a delivery van on each: they share its bend.
    const lanes = ["Chmielna#", "Bolesława Prusa#"].map((id) => ROWS.findIndex((r) => r.use === "cars" && r.id.startsWith(id) && r.id.includes("Chmielna#")));
    const van = (route: number) => ({ vehicle: { route, half: { w: 1.025, l: 2.9 } } }) as unknown as Parameters<typeof narrowsBetween>[0];
    const ask = () => [narrowsBetween(van(lanes[0]!), van(lanes[1]!)).length, narrowsBetween(van(lanes[1]!), van(lanes[0]!)).length];
    expect(ask()).toEqual([1, 1]);
    CAR = lanes[moved]!;
    for (const id of ROWS[CAR]!.tiles) {
      net.leave(id);
      net.enter(id, changed(id));
    }
    expect(ask()).toEqual([0, 0]);
  });
});
