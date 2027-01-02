import { expect, it } from "vitest";
import { hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lanePose, plannedFrom, timetable, vehiclePlan } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/**
 * Aleja Tysiąclecia's trolleybus turns into Lubartowska and goes on along its line (G-2326). It drove there as a guest at the
 * lane's pace and passed the line's stop 42 m on (G-2342); it keeps the line's timetable from where it came onto it.
 */
type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

it("a trolleybus turned into Lubartowska stands at its next stop for a dwell, its door by the stop, and drives on (G-2342)", () => {
  const route = TRAFFIC_ROUTES.findIndex((r) => r.use === "trolley" && r.street === "Aleja Tysiąclecia" && r.then !== undefined);
  const lane = TRAFFIC_ROUTES[route]!;
  const onto = TRAFFIC_ROUTES[lane.then!.route]!;
  const stop = onto.stops.find((s) => s > lane.then!.s)!;
  expect(stop - lane.then!.s, "a stop a little way on").toBeLessThan(60);
  const sim = Simulation.create({ seed: 7, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  const at = lanePose(lane, lane.length);
  const from = lanePose(lane, lane.length - 5);
  // Off the kerb past the turn, looking back at it: it does not jump back onto its timetable in her sight.
  const her = { x: at.x + at.tz * 6 + at.tx * 8, z: at.z - at.tx * 6 + at.tz * 8 };
  teleportPlayer(sim, ground(her.x, her.z), Math.atan2(from.x - her.x, from.z - her.z));
  for (let i = 0; i < 12; i++) sim.step();
  const all = () => [...sim.world].filter((e): e is V => e.vehicle !== undefined);
  const bus = all().find((e) => e.view?.kind === "vehicle" && e.view.model === "trolleybus")!;
  Object.assign(bus.vehicle, { route, s: lane.length - 5, v: 4, aside: 0, guest: false, bend: null });
  [bus.position, bus.yaw] = [{ ...bus.position, x: from.x, z: from.z }, from.yaw];
  let [stood, place, slowing, left] = [0, 0, 0, 0];
  /** It stands on, put `past` m past the stop. */
  const standsOn = (past: number): boolean => {
    const p = lanePose(onto, stop + past);
    Object.assign(bus.vehicle, { s: stop + past, v: 0 });
    [bus.position, bus.yaw] = [{ ...bus.position, x: p.x, z: p.z }, p.yaw];
    sim.step();
    return bus.vehicle.v === 0;
  };
  const on: boolean[] = [];
  for (let i = 0; i < 40 * 60 && (!bus.vehicle.guest || bus.vehicle.s < stop + 5); i++) {
    for (const e of all()) if (e !== bus) sim.world.remove(e);
    sim.step();
    if (bus.vehicle.guest && slowing === 0 && bus.vehicle.s > stop - 4) slowing = bus.vehicle.v;
    if (bus.vehicle.v === 0) [stood, place] = [stood + 1 / 60, bus.vehicle.s];
    if (stood > 3 && on.length === 0) on.push(standsOn(0.4), standsOn(0.6), standsOn(0));
    if (bus.vehicle.v === 0 && bus.vehicle.signal === -1) left++;
  }
  expect(bus.vehicle.guest).toBe(true);
  expect(Math.abs(place - stop)).toBeLessThan(0.5);
  // At 3 m/s² from 4 m off: 4.9 m/s. Within half a metre past the stop it still stands at it.
  expect(slowing).toBeGreaterThan(4.3);
  expect(slowing).toBeLessThan(5.3);
  expect(on).toEqual([true, false, true]);
  // Its left indicator before it pulls away, as at its own line's stops.
  expect(left).toBeGreaterThan(30);
  // A little shorter than the dwell of 12 s: it comes to the stop off the turn and slowing, later than its timetable at its full pace.
  expect(stood).toBeGreaterThan(9.5);
  expect(stood).toBeLessThan(12.5);
  expect(bus.vehicle.s, "and it drives on").toBeGreaterThan(stop + 4);
});

it("a plan phased from a place on a line has its timetable there then, the stops before it stood at, and on from there (G-2342)", () => {
  const route = TRAFFIC_ROUTES.findIndex((r) => r.use === "trolley" && r.stops.length > 2);
  const [, second, third] = TRAFFIC_ROUTES[route]!.stops as readonly [number, number, number];
  const clock = { seconds: 8 * 3600 };
  const plan = plannedFrom(vehiclePlan(7, route, 0), (second + third) / 2, clock);
  expect(timetable(plan, clock).s).toBeCloseTo((second + third) / 2, 6);
});
