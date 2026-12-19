import { describe, expect, it } from "vitest";
import { type VehicleModel, hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, projectOn } from "../src/content/traffic";
import { halfSize, lanePose, timetable, vehiclePlan } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/**
 * A vehicle never waits for the one following it (G-999). At Ruska and Lwowska a car of Rondo
 * Mohyły's lane stood just past its corner, its tail over the arc a car of Ruska turns along into
 * Lwowska right behind it. The one behind kept behind it (car following), while the one ahead gave
 * way to its body (G-744: their bodies met at once, the lower id went first): both stood, 18 s in
 * seed 3 of traffic-junction-drive with the curator's widths of Rondo Dmowskiego and Podzamcze. Here
 * the two are put where they stood, at rest, as the sedan and the taxi that stood there (their bodies
 * meeting 0.7 m along the one behind: it stops short of that place), alone by the junction, the player watching (so neither jumps back onto its timetable),
 * each a little behind its timetable, so it wants to drive on. Before the fix neither moved.
 */

type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

/** Where the two stood (seed 3), the turn's end on Ruska's route and a point well past the corner on Mohyły's. */
const RUSKA = { x: 1075.0, z: 449.6, past: 7.5 };
const MOHYLY = { x: 1080.8, z: 449.1, past: 8 };

const routeOf = (test: (id: string) => boolean): number => TRAFFIC_ROUTES.findIndex((r) => r.use === "cars" && test(r.id));
const ruska = routeOf((id) => id.includes("Ruska#podzamcze-2-1.2:0>Lwowska#podzamcze-2-0.10:0"));
const mohyly = routeOf((id) => id === "Rondo Metropolity Piotra Mohyły#podzamcze-2-1.6:0");

/** Other vehicles this close to the junction are taken away (m). */
const CLEAR = 40;

const cars = (sim: Simulation): Car[] => [...sim.world].filter((e): e is Car => e.vehicle !== undefined);

/** Puts a car at (x, z) of its route at rest, as `model`. */
const put = (car: Car, at: { x: number; z: number }, model: VehicleModel): void => {
  const lane = TRAFFIC_ROUTES[car.vehicle.route]!;
  const s = projectOn(lane.points, at.x, at.z).s;
  const p = lanePose(lane, s);
  const y = car.position.y;
  Object.assign(car.vehicle, { s, v: 0, aside: 0, half: halfSize(model) });
  car.position = car.prevPosition = { x: p.x, y, z: p.z };
  car.yaw = car.prevYaw = p.yaw;
};

/** The live car of `route` whose timetable lies `from` to `to` m past (x, z) along it. */
const behindItsTimetable = (sim: Simulation, seed: number, route: number, at: { x: number; z: number }, from: number, to: number): Car | undefined => {
  const lane = TRAFFIC_ROUTES[route]!;
  const s = projectOn(lane.points, at.x, at.z).s;
  return cars(sim).find((c) => {
    if (c.vehicle.route !== route) return false;
    const lag = timetable(vehiclePlan(seed, route, c.vehicle.index), sim.clock).s - s;
    return lag >= from && lag <= to;
  });
};

describe("a vehicle and the one following it (G-999)", () => {
  it("finds Ruska's route into Lwowska and Rondo Mohyły's lane", () => {
    expect(ruska).toBeGreaterThanOrEqual(0);
    expect(mohyly).toBeGreaterThan(ruska);
  });

  // The seed only gives the two cars to put there (a fixture): in seed 7 none of Mohyły's turns up in the
  // half minute since Ruska's eastbound left lane starts where the carriageways part (G-1081).
  it.each([3, 8])("seed %i: the one ahead over the other's turn drives on, and the one behind turns after it", (seed) => {
    const sim = Simulation.create({ seed, crowd: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    teleportPlayer(sim, ground(1081, 423), 0);
    let pair: [Car, Car] | null = null;
    for (let t = 0; t < 60 * 30 && !pair; t++) {
      sim.step();
      const back = behindItsTimetable(sim, seed, ruska, RUSKA, 5, 30);
      const ahead = behindItsTimetable(sim, seed, mohyly, MOHYLY, 10, 30);
      if (back && ahead) pair = [back, ahead];
    }
    expect(pair).not.toBeNull();
    const [back, ahead] = pair!;
    put(back, RUSKA, "sedan");
    put(ahead, MOHYLY, "taxi");
    // Nobody else by the junction: the two alone (none comes in the player's view).
    for (const c of cars(sim)) if (c !== back && c !== ahead && Math.hypot(c.position.x - 1081, c.position.z - 448) < CLEAR) sim.world.remove(c);
    const [s0, s1] = [back.vehicle.s, ahead.vehicle.s];
    // How far each got (the one ahead runs off its lane's end and away within the time).
    let [went0, went1] = [0, 0];
    for (let t = 0; t < 60 * 6; t++) {
      sim.step();
      [went0, went1] = [Math.max(went0, back.vehicle.s - s0), Math.max(went1, ahead.vehicle.s - s1)];
    }
    expect(went1).toBeGreaterThan(MOHYLY.past);
    expect(went0).toBeGreaterThan(RUSKA.past);
  }, 120_000);
});

/**
 * Nor for one of the lane beside that it reads ahead round a bend (G-1640). On Aleja Andersa's bend before Mełgiewska a
 * trolleybus came up behind a delivery van in the lane beside, 3.2 m off; the van stood for the bus's body, already where
 * the two met (it swings out round the bend), and the bus kept behind the van, which its straight line ahead crossed:
 * both stood to the end of the minute, 16.5 s, in seed 3 of traffic-junction-drive with the trolleybus line coming onto
 * Mełgiewska from Andersa (G-1630). Here the two are put where they stood, at rest, alone, the player watching.
 */
describe("a trolleybus and a van of the lane beside it on Andersa's bend (G-1640)", () => {
  const VAN = { x: 2371.1, z: 315.7 };
  const BUS = { x: 2366.7, z: 319.7 };
  const van = routeOf((id) => id === "Aleja Władysława Andersa#nabrzeze-0-1.0:1");
  const bus = TRAFFIC_ROUTES.findIndex((r) => r.use === "trolley" && r.id.startsWith("Aleja Władysława Andersa#nabrzeze-0-1.0:t"));

  it("the bus drives past the van, and the van on after it", () => {
    expect([van, bus].every((r) => r >= 0)).toBe(true);
    const seed = 3;
    const sim = Simulation.create({ seed, crowd: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    teleportPlayer(sim, ground(2401, 257), 0);
    let pair: [Car, Car] | null = null;
    let waited = 0;
    for (; waited < 60 * 60 && !pair; waited++) {
      sim.step();
      const back = behindItsTimetable(sim, seed, bus, BUS, 5, 30);
      const ahead = behindItsTimetable(sim, seed, van, VAN, 5, 30);
      if (back && ahead) pair = [back, ahead];
    }
    expect(pair, `none found in ${waited / 60} s`).not.toBeNull();
    const [back, ahead] = pair!;
    put(back, BUS, "trolleybus");
    put(ahead, VAN, "delivery");
    for (const c of cars(sim)) if (c !== back && c !== ahead && Math.hypot(c.position.x - 2369, c.position.z - 318) < CLEAR) sim.world.remove(c);
    const [s0, s1] = [back.vehicle.s, ahead.vehicle.s];
    let [went0, went1] = [0, 0];
    for (let t = 0; t < 60 * 6; t++) {
      sim.step();
      [went0, went1] = [Math.max(went0, back.vehicle.s - s0), Math.max(went1, ahead.vehicle.s - s1)];
    }
    expect(went0, `the bus went ${went0.toFixed(1)} m`).toBeGreaterThan(10);
    expect(went1, `the van went ${went1.toFixed(1)} m`).toBeGreaterThan(5);
  }, 120_000);
});
