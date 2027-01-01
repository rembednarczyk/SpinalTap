import { hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { SIM_DT } from "../src/step-rate";
import { CIVIL } from "../src/world/driver-profile";
import { lanePose, timetable, vehiclePlan } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * The gap a street car keeps under art. 19 ust. 2 pkt 3 PoRD (ADR-0133 point 3, stage P2a): read off its speed by Gipps's
 * car following with the civil driver's reaction T = 1 s, and its pace never over the town's 50 km/h (art. 20 ust. 1).
 * On Aleja Solidarności's straight lane (no turns over its 805 m) one car is driven by the test at a set pace, another
 * follows it, 20 m behind its timetable (it wants to catch up, to the limit), the street round them taken away.
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

/** Rules of `traffic-yield.ts` and `traffic-headway.ts` the gaps are read against. */
const S0 = 2.2;
const STOP_GAP = 1.2;
const BODY = 0.38;
const T = 1;
const WAY_MARGIN = 0.25;
const LIMIT = 50 / 3.6;
const CRAWL = 2;

const SEED = 1;
const LANE = "Aleja Solidarności#podzamcze-0-0.1:0";
const route = TRAFFIC_ROWS.findIndex((r) => r.id === LANE);

/** Across to the lane beside going the same way (m): the player stands there, out of the follower's way, in her sight. */
const SIDE = (() => {
  const [here, there] = [lanePose(TRAFFIC_ROUTES[route]!, 300, 3.5), lanePose(TRAFFIC_ROUTES[route + 1]!, 300)];
  return Math.hypot(here.x - there.x, here.z - there.z) < 1.5 ? 3.5 : -3.5;
})();

const vehicles = (sim: Simulation): V[] => [...sim.world].filter((e): e is V => e.vehicle !== undefined);

let made: Simulation | null = null;
/**
 * The morning street of seed 1 (8:05, high), made once for the file. At 8:00 since G-2288 (main's at 8:01 as well) the two cars
 * of the lane are others, and their bodies read on its bend leave the gap 0.50-0.65 m short of `kept`, 0.5 m being the test's.
 */
const street = (): Simulation => {
  if (made) return made;
  const sim = Simulation.create({ seed: SEED, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8, 5) - now + 1440) % 1440 });
  sim.step();
  return (made = sim);
};

/** The player 9 m beside the lane `s` m along it, looking at it there: held behind its timetable, a car she sees never jumps back onto it. */
const beside = (sim: Simulation, s: number): void => {
  const lane = TRAFFIC_ROUTES[route]!;
  const [at, on] = [lanePose(lane, s - 15, SIDE), lanePose(lane, s)];
  teleportPlayer(sim, ground(at.x, at.z), Math.atan2(on.x - at.x, on.z - at.z));
};

/** Puts `v` on the lane at `s`, driving at `speed`. */
const put = (v: V, s: number, speed: number): void => {
  const p = lanePose(TRAFFIC_ROUTES[route]!, s);
  // A civil driver's (ADR-0133 P2b2: one in ten drawn is bold, `traffic-driver-profile.test.ts`).
  Object.assign(v.vehicle, { route, s, v: speed, aside: 0, blocked: 0, panic: null, damage: 0, guest: false, driver: CIVIL });
  v.position = v.prevPosition = { x: p.x, y: v.position.y, z: p.z };
  v.yaw = v.prevYaw = p.yaw;
};

/**
 * A car of the lane whose timetable lies between 150 and 200 m, put 20 m behind it at `speed` (it hurries after it), and
 * another car of the lane (the leader), both alone on the street from then on: `step` drives one step and takes the rest away,
 * the player beside the follower (`watch`) or where she was put.
 */
const pair = (speed: number, watch = true) => {
  const sim = street();
  beside(sim, 175);
  const lag = (v: V) => timetable(vehiclePlan(SEED, route, v.vehicle.index), sim.clock).s;
  let f: V | undefined;
  for (let i = 0; i < 30 / SIM_DT && !f; i++) {
    sim.step();
    f = vehicles(sim).find((v) => v.vehicle.route === route && !v.vehicle.patrol && lag(v) > 150 && lag(v) < 200);
  }
  expect(f, "a car of the lane on its timetable at 150–200 m").toBeDefined();
  const lead = vehicles(sim).find((v) => v !== f && v.vehicle.route === route && !v.vehicle.patrol);
  expect(lead, "another car of the lane").toBeDefined();
  put(f!, lag(f!) - 20, speed);
  const step = (): void => {
    if (watch) beside(sim, f!.vehicle.s);
    sim.step();
    for (const v of vehicles(sim)) if (v !== f && v !== lead) sim.world.remove(v);
  };
  return { sim, f: f!, lead: lead!, step };
};

/** Bumper to bumper along the lane (m). */
const gapOf = (f: V, lead: V): number => lead.vehicle.s - f.vehicle.s - f.vehicle.half.l - lead.vehicle.half.l;

describe("the gap behind the vehicle ahead from the speed (ADR-0133 P2a, art. 19 ust. 2 pkt 3 PoRD)", () => {
  // Put at the gap it keeps: from the wall alone (√(2b(g − s0)), no T) it closed in by 2.9 m at 5 m/s and 1.7 m at 10, and
  // dropped back by 1.7 m at 13.5.
  it.each([5, 10, 13.5])("behind one driving %f m/s it keeps s0 + v·T for 10 s", (speed) => {
    const { f, lead, step } = pair(speed);
    const kept = S0 + speed * T + f.vehicle.half.w + lead.vehicle.half.w + WAY_MARGIN;
    let s = f.vehicle.s + f.vehicle.half.l + lead.vehicle.half.l + kept;
    put(lead, s, speed);
    let least = Infinity;
    const late: number[] = [];
    for (let i = 0; i < 10 / SIM_DT; i++) {
      step();
      s += speed * SIM_DT;
      put(lead, s, speed);
      least = Math.min(least, gapOf(f, lead));
      if (i >= 8 / SIM_DT) late.push(gapOf(f, lead));
    }
    // Never under the gap at which its safe speed is the leader's, −bT + √((bT)² + 2b(g − s0) + v²) = v, less half a metre;
    // over its last 2 s within half a metre of that and the room `onItsWay` reads the leader's body by along its way (both
    // widths and 0.25 m: there it keeps s0 behind the place their bodies would meet).
    expect(least).toBeGreaterThan(S0 + speed * T - 0.5);
    expect(Math.min(...late)).toBeGreaterThan(kept - 0.5);
    expect(Math.max(...late)).toBeLessThan(kept + 0.5);
    expect(f.vehicle.v).toBeCloseTo(speed, 0);
  });

  it("behind one braking from 13.5 m/s to a stop as hard as the traffic brakes (9 m/s²) it stops behind it and closes up", () => {
    const { f, lead, step } = pair(13.5);
    let [s, v] = [f.vehicle.s + f.vehicle.half.l + lead.vehicle.half.l + S0 + 13.5 * T, 13.5];
    put(lead, s, v);
    let least = Infinity;
    for (let i = 0; i < 9 / SIM_DT; i++) {
      step();
      if (i > 2 / SIM_DT) v = Math.max(0, v - 9 * SIM_DT);
      s += v * SIM_DT;
      put(lead, s, v);
      least = Math.min(least, gapOf(f, lead));
    }
    // Never closer than s0 less half a metre; the reaction's way shrinks with its speed: it closes up to the queue's gap
    // (as read along its way, `onItsWay`'s room beside).
    expect(least).toBeGreaterThan(S0 - 0.5);
    expect(f.vehicle.v).toBeLessThan(0.5);
    expect(gapOf(f, lead)).toBeLessThan(S0 + f.vehicle.half.w + lead.vehicle.half.w + WAY_MARGIN + 0.5);
  });

  it("before someone standing in its lane it brakes for its reaction's way too, closes up at a crawl, and stands `STOP_GAP` short", () => {
    const { sim, f, lead, step } = pair(13.5, false);
    sim.world.remove(lead);
    const at = f.vehicle.s + 70;
    const p = lanePose(TRAFFIC_ROUTES[route]!, at);
    teleportPlayer(sim, ground(p.x, p.z), p.yaw + Math.PI);
    const gap = () => at - f.vehicle.s - f.vehicle.half.l - BODY;
    let [at10, at05, rest] = [NaN, NaN, NaN];
    // Until it steps aside to go round her (`PASS_AFTER`): the least gap it stood at.
    for (let i = 0; i < 12 / SIM_DT && Math.abs(f.vehicle.aside) < 0.05; i++) {
      step();
      if (Number.isNaN(at10) && gap() <= 10) at10 = f.vehicle.v;
      if (Number.isNaN(at05) && gap() <= STOP_GAP + 0.5) at05 = f.vehicle.v;
      rest = Number.isNaN(rest) ? gap() : Math.min(rest, gap());
    }
    // At 10 m: −bT + √((bT)² + 2b(10 − 1.2)) = 5.9 m/s (from the wall alone, without T, it was 10.3).
    const safe = -6 * T + Math.sqrt(36 * T * T + 12 * (10 - STOP_GAP));
    expect(at10).toBeGreaterThan(safe - 0.5);
    expect(at10).toBeLessThan(safe + 0.5);
    // Half a metre off it, at a crawl: 2 m/s (Gipps alone gave 0.48 and closed up for good, its braking way alone 2.45).
    expect(at05).toBeGreaterThan(CRAWL - 0.3);
    expect(at05).toBeLessThan(CRAWL + 0.2);
    expect(rest).toBeGreaterThan(STOP_GAP - 0.15);
    expect(rest).toBeLessThan(STOP_GAP + 0.15);
  });

  it("hurrying after its timetable it drives no faster than 50 km/h (art. 20 ust. 1 PoRD)", () => {
    const { sim, f, lead, step } = pair(13.5);
    sim.world.remove(lead);
    for (let i = 0; i < 4 / SIM_DT; i++) step();
    // Its lane's pace is 11.9–13.5 m/s, its hurry 1.3 of it: up to the limit, not past it.
    expect(f.vehicle.v).toBeGreaterThan(LIMIT - 0.05);
    expect(f.vehicle.v).toBeLessThanOrEqual(LIMIT + 1e-9);
  });
});
