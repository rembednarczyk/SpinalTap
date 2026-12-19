import { describe, expect, it } from "vitest";
import { hm, vehicleSpec } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lanePose, timetable, vehicleCount, vehiclePlan } from "../src/world/traffic";
import type { CarState } from "../src/world/vehicle/state";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { carAt, teleportPlayer } from "./helpers";

/**
 * A vehicle far off its timetable jumps back onto it (RESYNC) only where it lands clear of the cars
 * with physics and out of the player's sight (G-1187, spawn-point validation): one jumped into her
 * car left standing in its lane (B3c5a, seed 3), and one into a patrol car on a call she watched
 * (the check of #1511), where only the place it jumped from was out of her sight.
 *
 * The scene is built, not drawn from the lanes: of the street's vehicles round the player, the
 * lowest id on a long lane is put `LAG` metres behind its timetable, and what stands where it would
 * land (her car, her eyes) is put there by the test.
 */
type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
type Car = Entity & { car: CarState };

/** Over RESYNC (40 m): the vehicle jumps on its next step where nothing holds it back. */
const LAG = 45;
/** Where she stands: this far beside its landing place, off the lane (m). */
const BESIDE = 4;
/** Further than a vehicle drives in a step: a jump back onto the timetable (m). */
const JUMP = 5;
const SEEDS = [3, 5, 9];

const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

const rush = (seed: number) => {
  const sim = Simulation.create({ seed, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  teleportPlayer(sim, ground(820, 352), 0);
  for (let i = 0; i < 12; i++) sim.step();
  return sim;
};

const due = (sim: Simulation, v: V) => timetable(vehiclePlan(sim.seed, v.vehicle.route, v.vehicle.index), sim.clock).s;

/** The vehicle the scene is built round: of a long lane, with room before and after its timetable's place; the first `by` (its id). */
const pick = (sim: Simulation, by: (v: V) => number = (v) => v.id): V => {
  const v = [...sim.world]
    .filter((e): e is V => e.vehicle !== undefined && !e.vehicle.patrol && !e.vehicle.guest && e.view?.kind === "vehicle" && e.view.model !== "trolleybus")
    .filter((e) => {
      const lane = TRAFFIC_ROUTES[e.vehicle.route]!;
      const s = due(sim, e);
      return !lane.ring && !lane.ownWay && lane.length > 4 * LAG && s > LAG + 10 && s < lane.length - 60;
    })
    .sort((a, b) => by(a) - by(b))[0];
  expect(v, "a vehicle of a long lane round the player").toBeDefined();
  return v!;
};

/** Keeps the street's other vehicles off it: one near its landing place would hold the jump back as well. */
const holdOut = (sim: Simulation, keep: V) => {
  for (const e of [...sim.world]) if (e.vehicle !== undefined && e.id !== keep.id) sim.world.remove(e);
};

/** Puts `v` `LAG` metres behind its timetable and returns where it would land, `ahead` metres on for the steps to come. */
const behind = (sim: Simulation, v: V, ahead = 0) => {
  const lane = TRAFFIC_ROUTES[v.vehicle.route]!;
  const s = due(sim, v);
  const from = lanePose(lane, s - LAG);
  Object.assign(v.vehicle, { s: s - LAG, v: 0, aside: 0 });
  v.position = { ...v.position, x: from.x, z: from.z };
  v.yaw = from.yaw;
  return lanePose(lane, s + ahead);
};

/**
 * Her place beside the landing place `at`: looking at a point 3 m on from it (where it is now lies
 * 120 degrees off her eyes), or `away`, straight off the lane (both 95 degrees off and more).
 */
const herBeside = (sim: Simulation, at: ReturnType<typeof lanePose>, away: boolean) => {
  const me = ground(at.x + at.tz * BESIDE, at.z - at.tx * BESIDE);
  const [lx, lz] = away ? [at.tz, -at.tx] : [at.x + at.tx * 3 - me.x, at.z + at.tz * 3 - me.z];
  teleportPlayer(sim, me, Math.atan2(lx, lz));
};

/** Her car left standing along the lane at `at`. */
const herCar = (sim: Simulation, at: ReturnType<typeof lanePose>): Car => {
  const p = ground(at.x, at.z);
  const car = carAt(sim, "sedan", p.x, p.z, at.yaw, p.y);
  return sim.world.add({ id: nextCarId(sim.world), position: p, prevPosition: p, yaw: at.yaw, prevYaw: at.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
};

/** Do the vehicle's footprint and the car's overlap (separating axes on the two rectangles)? */
const overlaps = (v: V, c: Car): boolean => {
  const h = vehicleSpec(c.car.model).half;
  const boxes = [
    { x: v.position.x, z: v.position.z, yaw: v.yaw, l: v.vehicle.half.l, w: v.vehicle.half.w },
    { x: c.position.x, z: c.position.z, yaw: c.yaw, l: h.z, w: h.x },
  ];
  for (const axis of boxes.flatMap((b) => [b.yaw, b.yaw + Math.PI / 2])) {
    const [ax, az] = [Math.sin(axis), Math.cos(axis)];
    const [a, b] = boxes.map((o) => {
      const c0 = o.x * ax + o.z * az;
      const r = o.l * Math.abs(Math.sin(o.yaw) * ax + Math.cos(o.yaw) * az) + o.w * Math.abs(Math.cos(o.yaw) * ax - Math.sin(o.yaw) * az);
      return [c0 - r, c0 + r] as const;
    });
    if (a![1] < b![0] || b![1] < a![0]) return false;
  }
  return true;
};

/** Steps `n` times holding the others out; per step, did `v` jump, and the `check` read then. */
const watch = (sim: Simulation, v: V, n: number, check: () => boolean): { jumps: number; hits: number } => {
  let [jumps, hits] = [0, 0];
  for (let i = 0; i < n && sim.world.has(v); i++) {
    holdOut(sim, v);
    const s = v.vehicle.s;
    sim.step();
    const jumped = Math.abs(v.vehicle.s - s) > JUMP;
    if (jumped) jumps++;
    if (jumped && check()) hits++;
  }
  return { jumps, hits };
};

describe("a vehicle jumping back onto its timetable (G-1187)", () => {
  it("does not land in a car with physics standing on its lane: it waits until its place is clear", () => {
    const hits: number[] = [];
    const jumps: number[] = [];
    for (const seed of SEEDS) {
      const sim = rush(seed);
      const v = pick(sim);
      holdOut(sim, v);
      // Her car stands on its lane where its timetable takes it on the next steps; she is beside it, looking away.
      const at = behind(sim, v, 1);
      herBeside(sim, at, true);
      const c = herCar(sim, at);
      const seen = watch(sim, v, 120, () => overlaps(v, c));
      hits.push(seen.hits);
      jumps.push(seen.jumps);
    }
    expect(median(hits), `landings in her car per seed ${hits.join(", ")}`).toBe(0);
    // Not held for good: once its timetable's place is past her car, it lands there.
    expect(median(jumps), `jumps per seed ${jumps.join(", ")}`).toBeGreaterThan(0);
  });

  it("does not land in the player's sight though it leaves out of it: it waits until she looks away", () => {
    const seen: number[] = [];
    const later: number[] = [];
    for (const seed of SEEDS) {
      const sim = rush(seed);
      const v = pick(sim);
      holdOut(sim, v);
      // She stands beside where it would land, looking at it; where it is now lies behind her.
      const at = behind(sim, v);
      herBeside(sim, at, false);
      const me = sim.player()!;
      const look = () => {
        const p = lanePose(TRAFFIC_ROUTES[v.vehicle.route]!, due(sim, v) + 3);
        me.yaw = Math.atan2(p.x - me.position.x, p.z - me.position.z);
      };
      // She follows its timetable's place with her eyes for a second: it must not jump.
      let jumps = 0;
      for (let i = 0; i < 60; i++) {
        look();
        jumps += watch(sim, v, 1, () => true).jumps;
      }
      seen.push(jumps);
      // She turns away, straight off the lane: it jumps back onto its timetable.
      me.yaw = Math.atan2(at.tz, -at.tx);
      later.push(watch(sim, v, 30, () => true).jumps);
    }
    expect(median(seen), `jumps in her sight per seed ${seen.join(", ")}`).toBe(0);
    expect(median(later), `jumps once she looked away per seed ${later.join(", ")}`).toBeGreaterThan(0);
  });

  it("does not come onto the street in her car standing on its lane either: it comes once its place is past it", () => {
    const hits: number[] = [];
    const came: number[] = [];
    for (const seed of SEEDS) {
      const sim = rush(seed);
      const v = pick(sim);
      sim.world.remove(v);
      // Off the street, it comes at the next look of the traffic where its timetable is then: in her car.
      const at = lanePose(TRAFFIC_ROUTES[v.vehicle.route]!, due(sim, v) + 1.5);
      herBeside(sim, at, true);
      const c = herCar(sim, at);
      let [inCar, back] = [0, false];
      for (let i = 0; i < 120; i++) {
        holdOut(sim, v);
        sim.step();
        const on = [...sim.world].find((e): e is V => e.id === v.id && e.vehicle !== undefined);
        if (on && overlaps(on, c)) inCar++;
        back ||= on !== undefined;
      }
      hits.push(inCar);
      came.push(back ? 1 : 0);
    }
    expect(median(hits), `steps in her car per seed ${hits.join(", ")}`).toBe(0);
    expect(median(came), `came onto the street per seed ${came.join(", ")}`).toBe(1);
  });

  it("does not land within its stopping distance behind a vehicle stood on its lane: it lands where it can stop behind it (G-1647)", () => {
    const hits: number[] = [];
    const jumps: number[] = [];
    for (const seed of SEEDS) {
      const sim = rush(seed);
      const speed = (e: V) => timetable(vehiclePlan(seed, e.vehicle.route, e.vehicle.index), sim.clock).v;
      const v = pick(sim, (e) => -speed(e));
      // Another of the street's vehicles stood on its lane, one the hour's count keeps there, the rest held out.
      const count = vehicleCount(seed, v.vehicle.route, "high", sim.clock);
      const o = [...sim.world].find((e): e is V => e.vehicle !== undefined && e !== v && !e.vehicle.patrol && e.vehicle.index < count)!;
      const others = () => [...sim.world].filter((e) => e.vehicle !== undefined && e !== v && e !== o);
      const at = behind(sim, v);
      v.vehicle.v = speed(v);
      herBeside(sim, at, true);
      // Just past 9 m and its length on from where `v` lands in a step: as near as it lands by one, at 11-12 m/s within its
      // stopping distance. It stands for good (a guest keeps no timetable, a fright stops it).
      const s = due(sim, v) + speed(v) / 60 + o.vehicle.half.l + 9.1;
      const there = lanePose(TRAFFIC_ROUTES[v.vehicle.route]!, s);
      Object.assign(o.vehicle, { route: v.vehicle.route, s, v: 0, aside: 0, guest: true, panic: { kind: "stop", left: 1e6 } });
      [o.position, o.yaw] = [{ ...o.position, x: there.x, z: there.z }, there.yaw];
      let [hit, jumped] = [0, 0];
      for (let i = 0; i < 300 && sim.world.has(v); i++) {
        for (const e of others()) sim.world.remove(e);
        const was = v.vehicle.s;
        sim.step();
        if (Math.abs(v.vehicle.s - was) > JUMP) jumped++;
        if (v.vehicle.s < s && s - v.vehicle.s < v.vehicle.half.l + o.vehicle.half.l) hit++;
      }
      hits.push(hit);
      jumps.push(jumped);
    }
    expect(hits, "steps it stood in the one ahead per seed").toEqual(SEEDS.map(() => 0));
    // Not held for good: once its timetable's place is past the one stood there, it lands.
    expect(Math.min(...jumps), `jumps per seed ${jumps.join(", ")}`).toBeGreaterThan(0);
  });
});
