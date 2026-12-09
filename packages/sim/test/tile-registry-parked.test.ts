import { afterEach, describe, expect, it, vi } from "vitest";
import { VEHICLE_SIZE, mapTilesWithin, MAP_TILE_DRAW_RADIUS } from "@seki/core";
import type * as ParkedCars from "../src/content/parked-cars";
import type * as BarrierRoom from "../src/content/barrier-room";
import type * as TrafficNet from "../src/content/traffic-net";
import { PARKED_CARS, parkedCarsOf } from "../src/content/parked-cars";
import { byCar, byParkedCar } from "../src/content/barrier-room";
import { EDGE_ROOM, LOT_QUERY_REACH, PARKING_LOTS, bodyInLot, lotOfChunk, lotsNear } from "../src/content/parked-lots";
import { overlap } from "../src/content/parked-clash";
import { footprint } from "../src/content/parked-geometry";
import { MAP_CHUNKS } from "../src/content/lublin/map-chunks";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { INDEX, NOT_LOADED, START, enterQuay, overRegistry, text } from "./fixtures/tile-registry";

/**
 * The parked cars per map tile (ADR-0115 B3c4): each tile's cars laid from its own chunks, clear of its edge. Over the
 * registry of the tiles round the start, the cars of every chunk there are the city's and read no chunk of the quay; a
 * quay chunk's fail with its name until its tiles are in, then they are the city's. The traffic's lanes, which `fits`
 * keeps a car off, come from outside here (the city's): the traffic network is read whole until B3c5.
 */

const CITY = lublinTables();
/** The city's traffic routes, handed to the modules over the registry (the network per tile is B3c5). */
const given = globalThis as { cityRoutes?: ReturnType<typeof TrafficNet.trafficRoutes> };
vi.mock("../src/content/traffic-net", async (orig) => {
  const m = await orig<typeof TrafficNet>();
  return { ...m, trafficRoutes: () => given.cityRoutes ?? m.trafficRoutes() };
});

afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

/** The chunks of the tiles round the start, and the quay's (the four tiles out of it). */
const held = new Set(mapTilesWithin(INDEX, START.x, START.z, MAP_TILE_DRAW_RADIUS));
const START_CHUNKS = INDEX.tiles.filter((t) => held.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id));
const QUAY_CHUNKS = INDEX.tiles.filter((t) => !held.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id));

/** Off each car's front, back and both sides, a little inside and outside the barriers' room round it. */
const aroundCars = (cars: readonly (typeof PARKED_CARS)[number][]): { x: number; z: number }[] =>
  cars.flatMap((c) => {
    const { width, length } = VEHICLE_SIZE[c.model];
    const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    return [0.2, 0.5, 0.8].flatMap((k) =>
      [-1, 1].flatMap((s) => [
        { x: c.x + s * fx * (length / 2 + k), z: c.z + s * fz * (length / 2 + k) },
        { x: c.x + s * fz * (width / 2 + k), z: c.z - s * fx * (width / 2 + k) },
      ]),
    );
  });

describe("the parked cars per map tile (ADR-0115 B3c4)", () => {
  it("lays the cars of the start's tiles over the registry round the start as the city's, a quay chunk's once its tiles are in", async () => {
    const want = new Map([...START_CHUNKS, ...QUAY_CHUNKS].map((id) => [id, text(parkedCarsOf(id))]));
    expect(START_CHUNKS.filter((id) => parkedCarsOf(id).length > 0).length).toBeGreaterThan(8);
    expect(QUAY_CHUNKS.filter((id) => parkedCarsOf(id).length > 0).length).toBeGreaterThan(1);
    given.cityRoutes = (await import("../src/content/traffic-net")).trafficRoutes();
    try {
      const registry = overRegistry();
      const pc = (await import("../src/content/parked-cars")) as typeof ParkedCars;
      for (const id of START_CHUNKS) expect(text(pc.parkedCarsOf(id)), id).toBe(want.get(id));
      for (const id of QUAY_CHUNKS) expect(() => pc.parkedCarsOf(id), id).toThrow(NOT_LOADED);
      enterQuay(registry);
      for (const id of QUAY_CHUNKS) expect(text(pc.parkedCarsOf(id)), id).toBe(want.get(id));
    } finally {
      given.cityRoutes = undefined;
    }
  });

  it("keeps the barriers of the start's tiles off the parked cars as the city does, asking only the tiles near", async () => {
    const probes = aroundCars(START_CHUNKS.flatMap((id) => parkedCarsOf(id)));
    const want = probes.map((p) => byParkedCar(p.x, p.z));
    // The lots near a point hold every car the barriers keep off: as a pass over the whole city's cars, also past a tile's edge.
    const everywhere = aroundCars(PARKED_CARS);
    expect(everywhere.map((p) => byParkedCar(p.x, p.z))).toEqual(everywhere.map((p) => PARKED_CARS.some((c) => byCar(c, p.x, p.z, 0))));
    expect(want.filter(Boolean).length).toBeGreaterThan(probes.length / 10);
    expect(want.filter((w) => !w).length).toBeGreaterThan(probes.length / 10);
    given.cityRoutes = (await import("../src/content/traffic-net")).trafficRoutes();
    try {
      overRegistry();
      const br = (await import("../src/content/barrier-room")) as typeof BarrierRoom;
      expect(probes.map((p) => br.byParkedCar(p.x, p.z))).toEqual(want);
    } finally {
      given.cityRoutes = undefined;
    }
  });

  it("files every chunk in the lot of its map tile, and every car's body in its lot off its edge", () => {
    expect(PARKING_LOTS().flatMap((l) => l.chunks.map((c) => c.id)).sort()).toEqual(MAP_CHUNKS.map((c) => c.id).sort());
    for (const t of INDEX.tiles) for (const c of t.chunks) expect(lotOfChunk(c.id)!.chunks.map((k) => k.id), c.id).toEqual(t.chunks.map((k) => k.id));
    for (const c of PARKED_CARS) expect(bodyInLot(lotOfChunk(c.chunk)!, c.x, c.z, c.yaw, c.model), `${c.x},${c.z}`).toBe(true);
    // A chunk's cars are those standing in it, and the chunks' together the city's.
    const ofChunks = MAP_CHUNKS.flatMap((k) => parkedCarsOf(k.id).map((c) => ({ c, in: k.id })));
    for (const { c, in: id } of ofChunks) expect(c.chunk, `${c.x},${c.z}`).toBe(id);
    expect(ofChunks.length).toBe(PARKED_CARS.length);
    // The lots near a point (the barriers' query) hold the lot of every chunk within LOT_QUERY_REACH of it: round each chunk's bounds, out to the reach.
    const missed = MAP_CHUNKS.flatMap((k) => {
      const b = k.bounds;
      const lot = lotOfChunk(k.id)!;
      return [1, 4, LOT_QUERY_REACH - 0.01].flatMap((r) => {
        const along = (from: number, to: number) => Array.from({ length: Math.ceil((to - from) / 3) + 1 }, (_, i) => Math.min(to, from + 3 * i));
        const ring = [
          ...along(b.minX, b.maxX).flatMap((x) => [{ x, z: b.minZ - r }, { x, z: b.maxZ + r }]),
          ...along(b.minZ, b.maxZ).flatMap((z) => [{ x: b.minX - r, z }, { x: b.maxX + r, z }]),
        ];
        return ring.filter((p) => !lotsNear(p.x, p.z).includes(lot)).map((p) => `${k.id} ${p.x},${p.z}`);
      });
    });
    expect(missed).toEqual([]);
  });

  it("keeps two cars either side of a tile's edge apart: a body in its lot stands farther off the edge than the overlap pads it", () => {
    const lot = lotOfChunk("krakowskie-1-1")!;
    const edge = lot.box.maxX;
    const { length } = VEHICLE_SIZE.sedan;
    // Facing along x, its front at the edge less the room: in; a centimetre nearer: out.
    const at = edge - length / 2 - EDGE_ROOM;
    expect(bodyInLot(lot, at - 0.01, 50, Math.PI / 2, "sedan")).toBe(true);
    expect(bodyInLot(lot, at + 0.01, 50, Math.PI / 2, "sedan")).toBe(false);
    // Two such cars nose to nose across the edge, each in its own lot, do not overlap.
    const mine = { x: at - 0.01, z: 50, yaw: Math.PI / 2, model: "sedan" as const };
    const theirs = { x: edge + (edge - mine.x), z: 50, yaw: -Math.PI / 2, model: "sedan" as const };
    expect(footprint(theirs.x, theirs.z, theirs.yaw, theirs.model, 0).every(([x]) => x > edge)).toBe(true);
    expect(overlap(mine, theirs)).toBe(false);
  });
});
