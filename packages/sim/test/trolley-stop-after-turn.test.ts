import { expect, it } from "vitest";
import { hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { TROLLEY_DWELL, lanePose } from "../src/world/traffic";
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
  let [stood, place] = [0, 0];
  for (let i = 0; i < 40 * 60 && (!bus.vehicle.guest || bus.vehicle.s < stop + 5); i++) {
    for (const e of all()) if (e !== bus) sim.world.remove(e);
    sim.step();
    if (bus.vehicle.v === 0) [stood, place] = [stood + 1 / 60, bus.vehicle.s];
  }
  expect(bus.vehicle.guest).toBe(true);
  expect(Math.abs(place - stop)).toBeLessThan(0.5);
  // A little shorter than the dwell: it comes to the stop off the turn and slowing, later than its timetable at its full pace.
  expect(stood).toBeGreaterThan(TROLLEY_DWELL - 2.5);
  expect(stood).toBeLessThan(TROLLEY_DWELL + 0.5);
  expect(bus.vehicle.s, "and it drives on").toBeGreaterThan(stop + 4);
});
