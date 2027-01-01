import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { ground } from "../src/content/lublin/terrain";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { embody } from "../src/systems/police-unit-body";
import { laneRoute } from "../src/world/police-lanes";
import { patrolId } from "../src/world/police-patrol";
import { crewSeats } from "../src/world/police-seats";
import { PARKED_INPUT } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";
import { called, carOf, crewOf, ctxOf, stage, tenOClock, unitOf, until } from "./police-crew-scene";

/*
 * A call's place by a wall (G-2318): a post of the crew's there has no room for a body, and the guard walked at it at his
 * full pace with the wall across his way, ever slower along it, for as long as the unit stood there. He stands by it instead.
 */
const crewAt = (route: number, s: number, t: number, side: number, up = 0) => {
  const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 1 }, undefined, "off", "off");
  const lane = TRAFFIC_ROUTES[route]!;
  const [a, place] = [lanePose(lane, s - 6, 0), lanePose(lane, t, side)];
  teleportPlayer(sim, ground(a.x - 30 * a.tx, a.z - 30 * a.tz, 0.05), Math.atan2(-a.tx, -a.tz));
  for (let i = 0; i < 40; i++) sim.step();
  const path = laneRoute({ route, s: s - 6 }, { route, s })!;
  sim.session.police.units.push({ unit: 0, id: patrolId(0), call: { at: ground(place.x, place.z, up), kind: "secure", seconds: 25 }, stage: "respond", path, along: 1, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [] } as never);
  embody(ctxOf(sim), unitOf(sim)!, 0);
  return sim;
};

describe("the crew's posts by a wall", () => {
  // The last four: his way to the place bends round a corner with his own car at it, he turned back and forth behind it; a
  // place a bank off the posts' level, and one the call has on the height of a deck over it, were another floor's, and both stayed by their doors;
  // and a place a wall cuts one of the posts off from, the nearest he gets to over 2.5 m off it.
  it.each([
    [54, 44.24, 30.68, 9.81, 0],
    [44, 21.06, 52, 5.6, 0],
    [24, 185.93, 222.78, 8.24, 0],
    [36, 664.77, 675.88, -9.11, 0],
    [44, 21.06, 52, 5.6, 1.9],
    [22, 71.95, 47.67, 6.81, 0],
  ])("are where a body has room: both stand by the place on route %i (%f to %f, %f beside it, %f up), and walk at no wall", (route, s, t, side, up) => {
    const sim = crewAt(route, s, t, side, up);
    expect(until(sim, () => unitOf(sim)?.stage === "engage", 30)).toBe(true);
    for (let i = 0; i < 24 * 60; i++) sim.step();
    const crew = crewOf(sim);
    expect(crew).toHaveLength(2);
    for (const e of crew) {
      expect(Math.hypot(e.velocity!.x, e.velocity!.z)).toBeLessThan(0.1);
      expect(Math.hypot(e.position.x - unitOf(sim)!.call.at.x, e.position.z - unitOf(sim)!.call.at.z)).toBeLessThan(2.9);
    }
  });
});

describe("a call's place past the steering's window", () => {
  it("is where the crew sets out for, though no way to it is known yet", () => {
    const sim = crewAt(24, 26, 82, 7);
    expect(until(sim, () => crewOf(sim).length === 2, 30)).toBe(true);
    const [car, at] = [carOf(sim)!.position, unitOf(sim)!.call.at];
    expect(Math.hypot(car.x - at.x, car.z - at.z)).toBeGreaterThan(50);
    for (const g of crewOf(sim)) expect(Math.hypot(g.ai!.home.x - at.x, g.ai!.home.z - at.z)).toBeLessThan(2.9);
  });
});

/** A call with a block `half` m each way round its place put there as the car parks: the guards' farthest from it, of where they are headed and of their doors. */
const blocked = (half: number) => {
  const sim = called(1);
  expect(until(sim, () => stage(sim) === "arrive")).toBe(true);
  const { at } = unitOf(sim)!.call;
  const block = sim.world.add({ id: 9_990_002, position: { ...at }, solid: { min: { x: at.x - half, y: at.y - 1, z: at.z - half }, max: { x: at.x + half, y: at.y + 3, z: at.z + half } } } as never);
  expect(until(sim, () => crewOf(sim).length === 2)).toBe(true);
  const homes = () => crewOf(sim).map((g) => g.ai!.home);
  const fromCall = () => homes().map((h) => Math.hypot(h.x - at.x, h.z - at.z));
  const fromCar = () => homes().map((h) => Math.hypot(h.x - carOf(sim)!.position.x, h.z - carOf(sim)!.position.z));
  return { sim, block, fromCall, fromCar };
};

describe("a guard whose post is in a block", () => {
  it("stands by it up to 3 m off, and by his door with no room nearer", () => {
    const near = blocked(1.2);
    for (const d of near.fromCall()) {
      expect(d).toBeGreaterThan(1.2 + 0.38);
      expect(d).toBeLessThan(2 + 0.81);
    }
    // The nearest of the twelve places a ring, the rings a quarter of a metre apart, on the car's side.
    for (const d of near.fromCall()) expect(d).toBeCloseTo(1.747, 2);
    for (const d of near.fromCar()) expect(d).toBeGreaterThan(2.5);
    for (const d of blocked(3.6).fromCar()) expect(d).toBeLessThan(2);
  });

  it("looks for a way from his door again every half second, and goes once there is one", () => {
    const { sim, block, fromCar } = blocked(3.6);
    const tick = (): number => ctxOf(sim).tick;
    // Out of their clips, and the block away just after the look at a tick of 90.
    expect(until(sim, () => stage(sim) === "engage" && tick() % 90 === 5)).toBe(true);
    for (const d of fromCar()) expect(d).toBeLessThan(2);
    sim.world.remove(block);
    const from = tick();
    expect(until(sim, () => fromCar().every((d) => d > 3), 3)).toBe(true);
    expect(tick() - from).toBeGreaterThan(20);
    expect(tick() - from).toBeLessThan(30);
  });
});
