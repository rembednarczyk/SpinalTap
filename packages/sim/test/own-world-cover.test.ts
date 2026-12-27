import { describe, expect, it } from "vitest";
import { type ChunkDef, Simulation, crate, deck, standingCar } from "../src";
import { W3_COVER_POINTS } from "../src/content/tessen-w3/cover";

/*
 * A world of its own given to the simulation (ADR-0144, the arena) brings its cover points and a car of hers: a gunner
 * takes a point of `ChunkDef.cover` by the rules of W-3's (ADR-0089 stage 7a), and the car stands as one she left.
 */

const EAST = Math.PI / 2;
/** A floor with a low wall 9 m ahead of her and a Tessen gunner on its far side. */
const floor = (cover: ChunkDef["cover"], from = 18): ChunkDef => ({
  id: "floor",
  district: "doki",
  bounds: { minX: -40, maxX: 40, minZ: -40, maxZ: 40 },
  props: [deck(-40, 40, -40, 40, 0), crate(16.1, 0, 0.4, 1.2, 2.4)],
  actors: [{ kind: "ganger", enemy: "tessen_guard", spawn: { key: "gunner", position: { x: from, y: 0, z: 0 }, yaw: -EAST, tag: null } }],
  ...(cover ? { cover } : {}),
});
const POINT = { id: "floor-1", at: { x: 17, y: 0, z: 0 }, facing: -EAST, low: true } as const;

/** Two seconds of the fight, or `steps`, she standing at the origin: the gunner after them, the points he hid at in them. */
const fought = (cover: ChunkDef["cover"], from?: number, steps = 120) => {
  const chunks = [floor(cover, from)];
  const fresh = Simulation.create({ seed: 7, chunks }).snapshot(null, "floor", "");
  const entities = fresh.entities.map((e) => (e.key === "player" ? { ...e, position: { x: 0, y: 0, z: 0 }, yaw: EAST } : e));
  const sim = Simulation.fromSnapshot({ ...fresh, entities }, undefined, "off", "off", chunks);
  const g = [...sim.world].find((e) => e.key === "gunner")!;
  g.ai!.alerted = true;
  const hidAt = new Set<string>();
  for (let i = 0; i < steps; i++) {
    sim.step();
    if (g.cover) hidAt.add(g.cover.pointId);
  }
  return { sim, g, hidAt: [...hidAt] };
};

describe("a world of its own", () => {
  it("has its chunks' cover points beside the city's, and a gunner there hides at one", () => {
    const { sim, g, hidAt } = fought([POINT]);
    expect(sim.streamer.cover.points).toEqual([...W3_COVER_POINTS, POINT]);
    expect(sim.streamer.cover.of("floor-1")).toEqual(POINT);
    expect(sim.streamer.cover.of("floor-2")).toBeUndefined();
    expect([g.ai!.tactic?.cover?.point, hidAt]).toEqual(["floor-1", ["floor-1"]]);
    expect(Math.abs(g.position.x - POINT.at.x)).toBeLessThan(0.5);
  });
  it("has a gunner go to a point within 15 m of him, not to one farther", () => {
    const chosen = (away: number) => fought([POINT], POINT.at.x + away, 6).g.ai!.tactic?.cover?.point;
    expect([chosen(11), chosen(17)]).toEqual(["floor-1", undefined]);
  });
  it("without one: the wall alone hides nobody", () => {
    const { sim, g, hidAt } = fought(undefined);
    expect(sim.streamer.cover.points).toEqual(W3_COVER_POINTS);
    expect([g.ai!.tactic?.cover?.point, hidAt]).toEqual([undefined, []]);
  });
  it("with a car of hers standing in it: whole, still, on the floor where it was put", () => {
    const chunks = [floor(undefined)];
    const fresh = Simulation.create({ seed: 7, chunks }).snapshot(null, "floor", "");
    const sim = Simulation.fromSnapshot({ ...fresh, cars: [standingCar("sedan", 3, { x: 5, y: 0, z: 2 }, EAST)] }, undefined, "off", "off", chunks);
    const car = sim.world.with("car").first!;
    const { y } = car.position;
    expect(car.view).toEqual({ kind: "vehicle", model: "sedan", tint: 3 });
    for (let i = 0; i < 60; i++) sim.step();
    expect([car.position.x, car.position.z, car.yaw]).toEqual([expect.closeTo(5, 2), expect.closeTo(2, 2), expect.closeTo(EAST, 3)]);
    expect(car.position.y).toBeCloseTo(y, 1);
    expect(car.car!.damage).toBe(0);
  });
});
