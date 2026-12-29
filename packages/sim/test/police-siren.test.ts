import { type SaveSnapshot, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, type TrafficDensity } from "../src/content/traffic";
import { patrolAt, patrolBeats, patrolId } from "../src/world/police-patrol";
import { callPolice } from "../src/world/police-unit";
import { SIREN_HEARD, SIREN_PERIOD, SIREN_SPEED } from "../src/world/police-siren";
import { speedOn } from "../src/world/police-driver";
import { lanePose } from "../src/world/traffic";
import { forwardSpeed } from "../src/world/vehicle/state";
import { teleportPlayer } from "./helpers";

/*
 * The siren of Tessen's cars on calls (ADR-0116 §4, stage 5c), in Lublin: on the way to the call it wails
 * (`PoliceSiren`, every `SIREN_PERIOD` where she hears it), drives at `SIREN_SPEED` times its lanes' pace,
 * and the traffic ahead of it in its lane pulls over to the right and lets it by.
 */

type Car = Entity & { car: NonNullable<Entity["car"]> };

/** Grafa's beat on the Nabrzeże: 480 m of a main road with the traffic's cars on it. */
const GRAFA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!;
const ROUTE = TRAFFIC_ROUTES[GRAFA.route]!;
/** A tap of a car: below it a touch, from it a hit that damages (`HIT_SPEED` 2.5 m/s of the radiowóz's 1600 kg). */
const DAMAGE = 0.5 * 1600 * 2.5 * 2.5;

const unitCar = (sim: Simulation): Car | undefined => sim.world.with("police", "car").first;

/** One new game at 10:00, its save made once. */
let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};

/** That game with seed `seed`, the first minute Grafa's patrol is far enough along its beat, with the traffic of `density`. */
const game = (seed: number, density: TrafficDensity = "high"): Simulation => {
  const sim = Simulation.fromSnapshot({ ...tenOClock(), seed }, undefined, "off", density);
  const s = (k: number) => patrolAt(seed, GRAFA.unit, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => s(i) > 60 && s(i) < ROUTE.length - 300)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  return sim;
};

/** She stands `aside` m right of Grafa's lane `s` m along it, facing along it. */
const standAt = (sim: Simulation, s: number, aside = 7): void => {
  const p = lanePose(ROUTE, s, aside);
  teleportPlayer(sim, ground(p.x, p.z, 0.05), p.yaw);
};

/** Grafa's patrol on the street behind her: she waits 60 m ahead of it till the traffic brings it on. */
const patrolOnStreet = (sim: Simulation): Entity => {
  standAt(sim, patrolAt(sim.seed, GRAFA.unit, sim.clock).s + 60);
  for (let i = 0; i < 900; i++) {
    const p = [...sim.world].find((e) => e.id === patrolId(GRAFA.unit) && e.vehicle);
    if (p) return p;
    sim.step();
  }
  throw new Error("no patrol");
};

/** Where `respond` stops once on its way (s). */
const HALFWAY = 9;

type Run = {
  /** The steps its siren wailed at on its way, and how many times after it. */
  wails: number[];
  after: number;
  /** Its top speed on the way (m/s), the most a vehicle of the traffic stepped aside meanwhile (m), the worst hit (J). */
  top: number;
  aside: number;
  worst: number;
  /** The traffic's vehicles it went past, pulled over for it; those that came across its way just ahead of it. */
  passed: number;
  cut: number;
  /** The longest it stood on its way (s) behind a vehicle of the traffic standing on its way just ahead (G-1776). */
  held: number;
};

/** Within this much across the car's heading (m) a vehicle is in its way: both half widths and a margin. */
const CROSSING = 2.24 / 2 + 1 + 0.5;

/** The vehicles of the traffic within `r` m of `c`. */
const near = (sim: Simulation, c: Entity, r: number): (Entity & { vehicle: NonNullable<Entity["vehicle"]> })[] =>
  sim.world.with("vehicle").entities.filter((e) => Math.hypot(e.position.x - c.position.x, e.position.z - c.position.z) < r);

/** Grafa's patrol called `ahead` m along its lane past where it drives, she 20 m past the call: its way there, `most` s at most; stops once at `HALFWAY`. */
function* respond(seed: number, ahead: number, most: number): Generator<Run, Run> {
  const sim = game(seed);
  const patrol = patrolOnStreet(sim);
  const p = lanePose(ROUTE, patrol.vehicle!.s + ahead, 5);
  standAt(sim, patrol.vehicle!.s + ahead + 20);
  const run: Run = { wails: [], after: 0, top: 0, aside: 0, worst: 0, passed: 0, cut: 0, held: 0 };
  sim.bus.on("PoliceSiren", (e) => {
    expect(e.vehicleId).toBe(patrolId(GRAFA.unit));
    if (sim.session.police.units[0]?.stage === "respond") run.wails.push(sim.tick);
    else run.after++;
  });
  sim.bus.on("VehicleHit", (e) => {
    if (e.vehicleId === patrolId(GRAFA.unit)) run.worst = Math.max(run.worst, e.energy);
  });
  callPolice(sim.session.police, ground(p.x, p.z, 0), 5);
  // The vehicles that pulled over with it behind them, and of those the ones it got past; the ones that came across it.
  const over = new Set<number>();
  const [passed, cut] = [new Set<number>(), new Set<number>()];
  let held = 0;
  for (let i = 0; i < most * 60; i++) {
    if (i === HALFWAY * 60) yield run;
    sim.step();
    const u = sim.session.police.units[0];
    const c = unitCar(sim);
    if (u?.stage === "respond" && c) {
      run.top = Math.max(run.top, forwardSpeed(c.car));
      const [tx, tz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
      // Standing, a vehicle standing just ahead of it in its way: held up there.
      const before = near(sim, c, 12).some((e) => {
        const [dx, dz] = [e.position.x - c.position.x, e.position.z - c.position.z];
        return e.vehicle.v === 0 && dx * tx + dz * tz > 0 && Math.abs(dx * tz - dz * tx) < CROSSING;
      });
      held = Math.abs(forwardSpeed(c.car)) < 0.5 && before ? held + 1 / 60 : 0;
      run.held = Math.max(run.held, held);
      for (const e of near(sim, c, 40)) {
        const fwd = (e.position.x - c.position.x) * tx + (e.position.z - c.position.z) * tz;
        const across = (e.position.x - c.position.x) * tz - (e.position.z - c.position.z) * tx;
        run.aside = Math.max(run.aside, e.vehicle.aside);
        if (e.vehicle.aside > 1 && fwd > 0) over.add(e.id);
        if (over.has(e.id) && fwd < -4) passed.add(e.id);
        // Across its heading, in the room it drives through in the next second or so: cut in before it.
        if (Math.abs(Math.sin(e.yaw) * tx + Math.cos(e.yaw) * tz) < 0.7 && Math.abs(across) < CROSSING && fwd > 0 && fwd < 12) cut.add(e.id);
      }
    }
    if (u?.stage === "engage") break;
  }
  [run.passed, run.cut] = [passed.size, cut.size];
  return run;
}

/** Each seed's way to the call 160 m ahead, 26 s at most, run once: the same run for every test that reads it (G-1771). Half of it is a test's of its own (G-2248: whole, it took 14.4 s of 20 on CI). */
const ways = new Map<number, { readonly going: Generator<Run, Run>; at: IteratorResult<Run, Run> }>();
const halfWayOf = (seed: number) => {
  const known = ways.get(seed);
  if (known) return known;
  const going = respond(seed, 160, 26);
  const way = { going, at: going.next() };
  ways.set(seed, way);
  return way;
};
const wayOf = (seed: number): Run => {
  const way = halfWayOf(seed);
  while (!way.at.done) way.at = way.going.next();
  return way.at.value;
};

describe("the siren of Tessen's cars on calls (ADR-0116 stage 5c)", () => {
  it.each([9, 3])("on the first half of its way it wails, and hits nothing (seed %i)", (seed) => {
    const { at } = halfWayOf(seed);
    expect(at.done).toBe(false);
    expect(at.value.wails.length).toBeGreaterThan(0);
    expect(at.value.after).toBe(0);
    expect(at.value.worst).toBeLessThan(DAMAGE);
  });

  it("wails every SIREN_PERIOD on its way to the call, and drives faster than its lanes' pace (seed 9)", () => {
    const r = wayOf(9);
    const beat = Math.round(SIREN_PERIOD * 60);
    // Some 13 s on the way within her earshot (150 m; it sets off 180 m from her): a wail every 2.4 s, each its beat
    // after the one before; none once it stopped by the kerb.
    expect(r.wails.length).toBeGreaterThanOrEqual(4);
    expect(r.wails.slice(1).every((t, k) => t - r.wails[k]! === beat)).toBe(true);
    expect(r.after).toBe(0);
    // Grafa's 12 m/s, times 1.4: well over it on the straight before the junctions.
    expect(r.top).toBeGreaterThan(ROUTE.speed * 1.25);
    expect(r.top).toBeLessThan(ROUTE.speed * SIREN_SPEED + 0.5);
  });

  it.each([3, 9])("the traffic ahead in its lane pulls over and lets it by, the traffic across its way waits for it, with no hit (seed %i)", (seed) => {
    const r = wayOf(seed);
    expect(r.aside).toBeGreaterThan(2);
    expect(r.passed).toBeGreaterThan(0);
    expect(r.cut).toBe(0);
    expect(r.worst).toBeLessThan(DAMAGE);
  });

  it.each([3, 9])("it does not stand on its way behind a car of the traffic stopped in its row's places: it parks behind it (G-1776, seed %i)", (seed) => {
    // Seed 3: a car pulled over for it stood 12 m short of its place, held by the junction ahead: 3 s behind it standing, 6 s in all.
    expect(wayOf(seed).held).toBeLessThan(1);
  });

  it("away from her, with no body, it drives on at SIREN_SPEED times its lanes' pace; where she is far off it does not wail", () => {
    const sim = game(3, "off");
    const at = patrolAt(sim.seed, GRAFA.unit, sim.clock);
    const p = lanePose(ROUTE, at.s + 90, 5);
    const far = TRAFFIC_ROUTES[patrolBeats().find((x) => TRAFFIC_ROUTES[x.route]!.street === "Plac Zamkowy")!.route]!;
    const there = lanePose(far, 30, 6);
    teleportPlayer(sim, ground(there.x, there.z, 0.05), there.yaw);
    sim.step();
    let wails = 0;
    sim.bus.on("PoliceSiren", () => wails++);
    callPolice(sim.session.police, ground(p.x, p.z, 0), 30);
    sim.step();
    const u = sim.session.police.units[0]!;
    expect(Math.hypot(there.x - p.x, there.z - p.z)).toBeGreaterThan(SIREN_HEARD);
    for (let i = 0; i < 60; i++) {
      const [was, pace] = [u.along, speedOn(u.path, u.along)];
      sim.step();
      if (u.stage !== "respond" || unitCar(sim)) break;
      expect(u.along - was).toBeCloseTo((pace * SIREN_SPEED) / 60, 9);
    }
    expect(u.along).toBeGreaterThan(10);
    expect(wails).toBe(0);
  });
});
