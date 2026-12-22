import { hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { SIM_DT } from "../src/step-rate";
import { CITY_LIMIT, LIVING_LIMIT, hurryCap } from "../src/systems/traffic-headway";
import { BOLD, CIVIL, type DriverProfile, TROLLEY, driverOf } from "../src/world/driver-profile";
import { lanePose, timetable, vehiclePlan } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";

/*
 * Who drives the street's traffic (ADR-0133 point 5, stage P2b2; the user's answers to questions 2 and 3, 19.12): a car's
 * civil driver keeps T = 1.0 s, one in ten is bold (T = 0.6 s, up to 1.15 × the limit), a trolleybus's T = 1.5 s; the draw
 * its own stream's. A delivery lane runs in a home zone at 20 km/h (art. 20 ust. 2 PoRD). The gaps on Aleja Solidarności's
 * straight lane, as `traffic-headway.test.ts` reads them: the follower given the driver, the leader driven by the test.
 */

type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> & { driver?: DriverProfile } };

const S0 = 2.2;
const WAY_MARGIN = 0.25;
const SEED = 1;
const LANE = "Aleja Solidarności#podzamcze-0-0.1:0";
const route = TRAFFIC_ROWS.findIndex((r) => r.id === LANE);
const lane = TRAFFIC_ROUTES[route]!;
const cars = TRAFFIC_ROWS.filter((r) => r.use === "cars");

const vehicles = (sim: Simulation): V[] => [...sim.world].filter((e): e is V => e.vehicle !== undefined);

let made: Simulation | null = null;
const street = (): Simulation => {
  if (made) return made;
  const sim = Simulation.create({ seed: SEED, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  return (made = sim);
};

/** Across to the lane beside going the same way (m): the player stands there, out of the follower's way, in her sight. */
const SIDE = (() => {
  const [here, there] = [lanePose(lane, 300, 3.5), lanePose(TRAFFIC_ROUTES[route + 1]!, 300)];
  return Math.hypot(here.x - there.x, here.z - there.z) < 1.5 ? 3.5 : -3.5;
})();

const beside = (sim: Simulation, s: number): void => {
  const [at, on] = [lanePose(lane, s - 15, SIDE), lanePose(lane, s)];
  teleportPlayer(sim, ground(at.x, at.z), Math.atan2(on.x - at.x, on.z - at.z));
};

const put = (v: V, s: number, speed: number): void => {
  const p = lanePose(lane, s);
  Object.assign(v.vehicle, { route, s, v: speed, aside: 0, blocked: 0, panic: null, damage: 0, guest: false });
  v.position = v.prevPosition = { x: p.x, y: v.position.y, z: p.z };
  v.yaw = v.prevYaw = p.yaw;
};

/** A car of the lane 20 m behind its timetable at `speed`, driven by `driver`, and another of the lane as its leader, alone. */
const pair = (speed: number, driver: DriverProfile) => {
  const sim = street();
  beside(sim, 175);
  const due = (v: V) => timetable(vehiclePlan(SEED, route, v.vehicle.index), sim.clock).s;
  let f: V | undefined;
  for (let i = 0; i < 30 / SIM_DT && !f; i++) {
    sim.step();
    f = vehicles(sim).find((v) => v.vehicle.route === route && !v.vehicle.patrol && due(v) > 150 && due(v) < 200);
  }
  expect(f, "a car of the lane on its timetable at 150–200 m").toBeDefined();
  const lead = vehicles(sim).find((v) => v !== f && v.vehicle.route === route && !v.vehicle.patrol);
  expect(lead, "another car of the lane").toBeDefined();
  put(f!, due(f!) - 20, speed);
  Object.assign(f!.vehicle, { driver });
  const step = (): void => {
    beside(sim, f!.vehicle.s);
    sim.step();
    for (const v of vehicles(sim)) if (v !== f && v !== lead) sim.world.remove(v);
  };
  return { sim, f: f!, lead: lead!, step };
};

const gapOf = (f: V, lead: V): number => lead.vehicle.s - f.vehicle.s - f.vehicle.half.l - lead.vehicle.half.l;

describe("the drivers of the street's traffic (ADR-0133 point 5, questions 2 and 3)", () => {
  it("a trolleybus has its own driver, a delivery van and a patrol car a civil one", () => {
    const trolley = TRAFFIC_ROWS.find((r) => r.use === "trolley")!;
    const deliveries = TRAFFIC_ROWS.find((r) => r.use === "deliveries")!;
    for (let i = 0; i < 20; i++) {
      expect(driverOf(SEED, trolley.id, "trolley", i, false)).toBe(TROLLEY);
      expect(driverOf(SEED, deliveries.id, "deliveries", i, false)).toBe(CIVIL);
      expect(driverOf(SEED, cars[0]!.id, "cars", i, true)).toBe(CIVIL);
    }
  });

  // Decision 20.12 (night mode): stage P2b2 goes without bold drivers, their 10% waits for P2b3 (ADR-0133).
  it("no car's driver is drawn bold until stage P2b3", () => {
    for (const row of cars.slice(0, 50)) for (let i = 0; i < 20; i++) expect(driverOf(SEED, row.id, "cars", i, false)).toBe(CIVIL);
  });

  it("a vehicle of the street drives with the driver drawn for it", () => {
    const sim = street();
    beside(sim, 300);
    sim.step();
    const seen = vehicles(sim).filter((v) => !v.vehicle.patrol);
    expect(seen.length).toBeGreaterThan(5);
    for (const v of seen) {
      const row = TRAFFIC_ROWS[v.vehicle.route]!;
      if (!v.vehicle.guest) expect(v.vehicle.driver).toBe(driverOf(SEED, row.id, row.use, v.vehicle.index, false));
    }
  });

  // Behind one at 10 m/s each keeps s0 + v·T of its own driver: 8.2 m bold, 12.2 m civil, 17.2 m a trolleybus's.
  it.each([
    ["bold", BOLD, 0.6],
    ["civil", CIVIL, 1],
    ["trolleybus's", TROLLEY, 1.5],
  ] as const)("a %s driver keeps its own reaction's way behind the one ahead", (_, driver, t) => {
    const speed = 10;
    const { f, lead, step } = pair(speed, driver);
    const kept = S0 + speed * t + f.vehicle.half.w + lead.vehicle.half.w + WAY_MARGIN;
    let s = f.vehicle.s + f.vehicle.half.l + lead.vehicle.half.l + kept;
    put(lead, s, speed);
    const late: number[] = [];
    for (let i = 0; i < 10 / SIM_DT; i++) {
      step();
      s += speed * SIM_DT;
      put(lead, s, speed);
      if (i >= 8 / SIM_DT) late.push(gapOf(f, lead));
    }
    // Read along its way at 1 m steps (`onItsWay`, `WAY_STEP`): up to a step closer.
    expect(Math.min(...late)).toBeGreaterThan(kept - 1);
    expect(Math.max(...late)).toBeLessThan(kept + 0.5);
  });

  // Under its cap it closes on its timetable at GAIN = 0.5 m/s over the pace a metre behind (`want`, the rule of the game).
  it("a metre behind its timetable, under the cap, it drives half a metre a second over the pace", () => {
    const { sim, f, lead, step } = pair(vehiclePlan(SEED, route, 0).speed, CIVIL);
    sim.world.remove(lead);
    const plan = vehiclePlan(SEED, route, f.vehicle.index);
    const lag = () => timetable(plan, sim.clock).s - f.vehicle.s;
    for (let i = 0; i < 30 / SIM_DT && lag() > 1.2; i++) step();
    expect(lag()).toBeGreaterThan(0.6);
    expect(lag()).toBeLessThan(1.2);
    step();
    const gain = (f.vehicle.v - plan.speed) / lag();
    expect(gain).toBeGreaterThan(0.4);
    expect(gain).toBeLessThan(0.6);
  });

  it("hurrying after its timetable a bold driver goes up to 1.15 × 50 km/h, a civil one to 50 km/h", () => {
    const pace = vehiclePlan(SEED, route, 0).speed;
    // The lane's pace with its hurry reaches past the bold driver's cap, so the cap is what is read.
    expect(pace * 1.3).toBeGreaterThan(CITY_LIMIT * 1.15 + 0.2);
    for (const [driver, cap] of [[BOLD, CITY_LIMIT * 1.15], [CIVIL, CITY_LIMIT]] as const) {
      const { sim, f, lead, step } = pair(13.5, driver);
      sim.world.remove(lead);
      for (let i = 0; i < 4 / SIM_DT; i++) step();
      expect(f.vehicle.v).toBeGreaterThan(cap - 0.05);
      expect(f.vehicle.v).toBeLessThanOrEqual(cap + 1e-9);
    }
  });
});

describe("the speed limits a vehicle hurries to (art. 20 PoRD, `hurryCap`)", () => {
  it("a delivery lane's is a home zone's 20 km/h, a car lane's the town's 50 km/h", () => {
    expect(LIVING_LIMIT).toBeCloseTo(20 / 3.6, 9);
    // Just under the limit the hurry is read, just over it the limit.
    expect(hurryCap(LIVING_LIMIT / 1.3 - 0.1, 1.3, "deliveries", CIVIL)).toBeCloseTo(LIVING_LIMIT - 0.13, 9);
    expect(hurryCap(LIVING_LIMIT / 1.3 + 0.1, 1.3, "deliveries", CIVIL)).toBeCloseTo(LIVING_LIMIT, 9);
    // A delivery van at its 3.5 m/s hurries to 4.55 m/s, under the limit; at a car lane's 8 m/s it would be held to 20 km/h.
    expect(hurryCap(3.5, 1.3, "deliveries", CIVIL)).toBeCloseTo(4.55, 9);
    expect(hurryCap(8, 1.3, "deliveries", CIVIL)).toBeCloseTo(LIVING_LIMIT, 9);
    expect(hurryCap(8, 1.3, "cars", CIVIL)).toBeCloseTo(10.4, 9);
    expect(hurryCap(13.5, 1.3, "cars", CIVIL)).toBeCloseTo(CITY_LIMIT, 9);
    expect(hurryCap(13.5, 1.3, "trolley", TROLLEY)).toBeCloseTo(CITY_LIMIT, 9);
  });

  it("a bold driver's is 1.15 × the lane's limit", () => {
    const cap = CITY_LIMIT * 1.15;
    expect(hurryCap(cap / 1.3 - 0.1, 1.3, "cars", BOLD)).toBeCloseTo(cap - 0.13, 9);
    expect(hurryCap(cap / 1.3 + 0.1, 1.3, "cars", BOLD)).toBeCloseTo(cap, 9);
    expect(hurryCap(8, 1.3, "deliveries", BOLD)).toBeCloseTo(LIVING_LIMIT * 1.15, 9);
  });
});
