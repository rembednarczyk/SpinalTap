import { EMPTY_INPUT, type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, type TrafficDensity } from "../src/content/traffic";
import { onRoad } from "../src/content/lublin/surfaces";
import type { MicroEventRun, SimContext } from "../src/world/context";
import { PATROL_RADIUS, patrolAt, patrolBeats, patrolId } from "../src/world/police-patrol";
import { type PoliceStage, callPolice, onCall } from "../src/world/police-unit";
import { closeCrime } from "../src/world/street-crimes";
import { lanePose } from "../src/world/traffic";
import { inPlayerView } from "../src/systems/crime-system";
import { ownCarToEnter } from "../src/world/vehicle/car-boarding";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { carAt, teleportPlayer } from "./helpers";
import { readAt } from "./traffic-drive";

/*
 * Tessen's patrol cars on calls (ADR-0116 §4, stage 5a), in Lublin: a crime of the board foiled calls
 * Tessen to its place; the nearest patrol leaves its beat as the car it is, drives there along the lane
 * graph by its driver's controls on the hover's physics, stops by the kerb, secures the place, drives
 * back to its beat and is the traffic's again; away from the player it drives on with no body.
 */

type Car = Entity & { car: NonNullable<Entity["car"]> };

/** Grafa's beat on the Nabrzeże: 480 m of a main road with the traffic's cars on it. */
const GRAFA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Emanuela Grafa")!;
const ROUTE = TRAFFIC_ROUTES[GRAFA.route]!;
/** A tap of a car: below it a touch, from it a hit that damages (`HIT_SPEED` 2.5 m/s of the radiowóz's 1600 kg). */
const DAMAGE = 0.5 * 1600 * 2.5 * 2.5;

const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const unitCar = (sim: Simulation): Car | undefined => [...sim.world].find((e): e is Car => e.police !== undefined && e.car !== undefined);

/** One new game at 10:00, its save made once: a new game costs a second or two, a load a fraction. */
let morning: SaveSnapshot | null = null;
const tenOClock = (): SaveSnapshot => {
  if (morning) return morning;
  const base = Simulation.create({ seed: 3, crowd: "off", traffic: "off" });
  base.enqueue({ type: "wait", minutes: (hm(10) - Math.floor((base.clock.seconds % 86400) / 60) + 1440) % 1440 });
  base.step();
  return (morning = base.snapshot(null, "test", ""));
};

/** That game with seed `seed` (its traffic's and patrols' timetables), the first minute Grafa's patrol is far enough along its beat, with the traffic of `density`. */
const game = (seed: number, density: TrafficDensity = "high"): Simulation => {
  const sim = Simulation.fromSnapshot({ ...tenOClock(), seed }, undefined, "off", density);
  const s = (k: number) => patrolAt(seed, GRAFA.unit, { seconds: sim.clock.seconds + k * 60 }).s;
  const k = Array.from({ length: 60 }, (_, i) => i).find((i) => s(i) > 60 && s(i) < ROUTE.length - 240)!;
  if (k > 0) sim.enqueue({ type: "wait", minutes: k });
  sim.step();
  return sim;
};

/** She stands `aside` m right of Grafa's lane `s` m along it, facing along it (her back to whoever comes behind). */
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

type Drive = { arrived: number; gap: number; worst: number; bodied: boolean; stages: PoliceStage[] };

/**
 * A crime's place `ahead` m past the patrol on its lane, 5 m off it; she 20 m past that. `to(most)` steps on till the stage
 * is `until` (or `most` s from the call) and says what came so far.
 */
const answering = (sim: Simulation, ahead: number, until: PoliceStage | "released", seconds = 60): { to(most: number): Drive & { call: Vec3 } } => {
  const patrol = patrolOnStreet(sim);
  const s = patrol.vehicle!.s;
  const p = lanePose(ROUTE, s + ahead, 5);
  const call = ground(p.x, p.z, 0);
  standAt(sim, s + ahead + 20);
  let worst = 0;
  // Hears the hits of the call's steps alone: a game goes on after its call (`released`).
  const hear = () =>
    sim.bus.on("VehicleHit", (e) => {
      if (e.vehicleId === patrolId(GRAFA.unit)) worst = Math.max(worst, e.energy);
    });
  callPolice(sim.session.police, call, seconds);
  const out: Drive = { arrived: Infinity, gap: Infinity, worst: 0, bodied: true, stages: [] };
  let [i, over] = [0, false];
  const step = () => {
    sim.step();
    const u = sim.session.police.units[0];
    const stage = u?.stage;
    if (stage && out.stages[out.stages.length - 1] !== stage) out.stages.push(stage);
    if (stage === "respond" || stage === "arrive") out.bodied &&= unitCar(sim) !== undefined;
    if (stage === "arrive" && out.arrived === Infinity) {
      out.arrived = i / 60;
      const c = unitCar(sim)!;
      out.gap = Math.hypot(c.position.x - call.x, c.position.z - call.z);
    }
    over = (until === "released" && !u) || stage === until;
  };
  return {
    to(most) {
      const off = hear();
      for (; i < most * 60 && !over; i++) step();
      off();
      return { ...out, stages: [...out.stages], worst, call };
    },
  };
};
const answer = (sim: Simulation, ahead: number, until: PoliceStage | "released", most: number, seconds = 60) => answering(sim, ahead, until, seconds).to(most);

/**
 * She at `at` faces the unit's car `steps` steps (her back to it in those `away` says): the most its car
 * moves in a step she faces it (gone, or back somewhere else, is Infinity), the steps her place is inside
 * its footprint (her radius round it) and where it was last.
 */
const watchIt = (sim: Simulation, at: Vec3, steps: number, away: (i: number) => boolean): { jump: number; inside: number; last: Vec3 | null } => {
  const half = { x: 2.24 / 2 + 0.38, z: 4.6 / 2 + 0.38 };
  let [jump, inside] = [0, 0];
  let last: Vec3 | null = null;
  for (let i = 0; i < steps; i++) {
    if (last) teleportPlayer(sim, { ...at }, Math.atan2(last.x - at.x, last.z - at.z) + (away(i) ? Math.PI : 0));
    sim.step();
    const c = unitCar(sim);
    if (!away(i) && last) jump = Math.max(jump, c ? Math.hypot(c.position.x - last.x, c.position.z - last.z) : Infinity);
    if (!c) continue;
    const [dx, dz] = [at.x - c.position.x, at.z - c.position.z];
    const [tx, tz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    if (Math.abs(dx * tx + dz * tz) < half.z && Math.abs(dx * tz - dz * tx) < half.x) inside++;
    last = { ...c.position };
  }
  return { jump, inside, last };
};

describe("Tessen's patrol cars on calls (ADR-0116 stage 5a)", () => {
  it("a crime of the board foiled calls Tessen to its place", () => {
    const sim = Simulation.fromSnapshot(tenOClock());
    const ctx = sim["context"](EMPTY_INPUT) as SimContext;
    const at = ground(2500, 280, 0);
    const run = { id: "t", kind: "mugging", at, crime: { id: "c", district: "doki", kind: "mugging", at }, victim: null, attackers: [] } as unknown as MicroEventRun;
    closeCrime(ctx, run, "failed");
    expect(sim.session.police.calls).toHaveLength(0);
    closeCrime(ctx, run, "won");
    expect(sim.session.police.calls).toEqual([{ at, kind: "secure", seconds: 60 }]);
  });

  // Each seed's drive in parts, each on with the run of the one before it (G-1816), and the median after them: a whole
  // drive in one test took 15.9 s on CI's runners (2.01), over 75 % of the 20 s limit. Part 0 brings the patrol on.
  const SEEDS = [3, 5, 9];
  const PARTS = [0, 3, 6, 9, 12, 16, 30];
  const driveAt = readAt((seed) => answering(game(seed), 70, "arrive"), PARTS);
  const driveOf = (seed: number): Drive => driveAt(seed, 30);

  it.each(SEEDS.flatMap((seed) => PARTS.map((s) => [seed, s] as const)))("the patrol nearest drives there by its driver's controls, through the traffic without a hit (seed %i, the first %i s)", (seed, seconds) => {
    const r = driveAt(seed, seconds);
    // A car with physics all the way, near her; at most a touch, no damage.
    expect(r.bodied).toBe(true);
    expect(r.worst).toBeLessThan(DAMAGE);
  });

  it.each(SEEDS)("and stops by the kerb at the place (seed %i)", (seed) => {
    const r = driveOf(seed);
    expect(r.stages).toEqual(["respond", "arrive"]);
    expect(r.gap).toBeLessThan(6);
  });

  it("the patrol nearest gets there well within 20 s (median of seeds 3, 5, 9)", () => {
    // 70 m along a main road at its pace (some 11 m/s) with its traffic: well within 20 s.
    expect(median(SEEDS.map(driveOf).map((r) => r.arrived))).toBeLessThan(20);
  });

  it("gives way to the traffic crossing its way: no hit through the junctions west of Grafa (seed 9)", () => {
    // Grafa's patrol where its timetable has it at 10:00, the call 260 m along its beat: its way runs round
    // through two junctions (some 320 m), where the traffic's cars come across it.
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 9 }, undefined, "off", "high");
    standAt(sim, 275, 6);
    sim.step();
    let worst = 0;
    sim.bus.on("VehicleHit", (e) => {
      if (e.vehicleId === patrolId(GRAFA.unit)) worst = Math.max(worst, e.energy);
    });
    const p = lanePose(ROUTE, 260, 5);
    callPolice(sim.session.police, ground(p.x, p.z, 0));
    for (let i = 0; i < 10 * 60; i++) sim.step();
    expect(sim.session.police.units[0]?.stage).toBe("respond");
    expect(worst).toBeLessThan(DAMAGE);
  });

  it("on a call it takes the junctions west of Grafa on the carriageway, the lane's corners read each 3 m (G-1588, seed 9)", () => {
    // The same call as above. Reading the bends over `CHASE_CHORD`, as after her car, it cut the corner at (2514, 221)
    // over the pavement and the grass: 154 steps off the carriageway, there in 18 s; keeping to them, 47 steps, 13 s.
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 9 }, undefined, "off", "high");
    standAt(sim, 275, 6);
    sim.step();
    const p = lanePose(ROUTE, 260, 5);
    callPolice(sim.session.police, ground(p.x, p.z, 0));
    let [off, driven] = [0, 0];
    for (let i = 0; i < 25 * 60; i++) {
      sim.step();
      if (sim.session.police.units[0]?.stage !== "respond") continue;
      driven++;
      const c = unitCar(sim);
      if (c && !onRoad(c.position.x, c.position.z)) off++;
    }
    expect(driven).toBeGreaterThan(5 * 60);
    expect(sim.session.police.units[0]?.stage).not.toBe("respond");
    expect(off).toBeLessThan(80);
  });

  it("secures the place, gets back in, drives back to its beat and is the traffic's again", () => {
    const sim = game(3);
    const r = answer(sim, 90, "released", 60, 3);
    expect(r.stages).toEqual(["respond", "arrive", "dismount", "engage", "remount", "return"]);
    expect(sim.session.police.units).toHaveLength(0);
    expect(onCall(sim.session.police, GRAFA.unit)).toBe(false);
    expect(unitCar(sim)).toBeUndefined();
  });

  it("never goes in her sight: she watches it secure the place and go back to its beat (seeds 3 and 5)", () => {
    // Her 15 m past the place, 8 m off the lane, her eyes on the car all the time. Where it parks, the
    // lane nearest it may be another route's with no way to its beat (seed 3 at 60 m, seed 5 at 120 m);
    // back on its beat it drives on in her sight: it goes only out of it, or when she looks away.
    const wrong: string[] = [];
    for (const [seed, ahead] of [
      [3, 60],
      [5, 120],
    ] as const) {
      const sim = game(seed, "off");
      const patrol = patrolOnStreet(sim);
      const s = patrol.vehicle!.s;
      const p = lanePose(ROUTE, s + ahead, 5);
      const her = lanePose(ROUTE, s + ahead + 15, 8);
      const at = ground(her.x, her.z, 0.05);
      const face = (e: Entity, away = 0): void => teleportPlayer(sim, at, Math.atan2(e.position.x - at.x, e.position.z - at.z) + away);
      teleportPlayer(sim, at, her.yaw + Math.PI);
      callPolice(sim.session.police, ground(p.x, p.z, 0), 3);
      const seen = (e: Entity): boolean => {
        const near = Math.hypot(e.position.x - at.x, e.position.z - at.z) < PATROL_RADIUS * 0.6;
        return near && inPlayerView(sim["context"](EMPTY_INPUT) as SimContext, sim.player()!, e.position);
      };
      let returned = false;
      for (let i = 0; i < 50 * 60 && (i === 0 || sim.session.police.units.length > 0); i++) {
        const before = unitCar(sim);
        if (before) face(before);
        const was = before && seen(before);
        sim.step();
        returned ||= sim.session.police.units[0]?.stage === "return";
        if (was && !unitCar(sim)) {
          wrong.push(`${seed}/${ahead}: gone in her sight at step ${i}, ${Math.round(Math.hypot(before.position.x - at.x, before.position.z - at.z))} m off, ${sim.session.police.units[0]?.stage ?? "released"}`);
          break;
        }
      }
      if (!returned) wrong.push(`${seed}/${ahead}: never on its way back`);
      // She looks away: it goes.
      const last = unitCar(sim);
      if (last) face(last, Math.PI);
      for (let i = 0; i < 60 && sim.session.police.units.length > 0; i++) sim.step();
      if (sim.session.police.units.length > 0) wrong.push(`${seed}/${ahead}: still out when she looks away`);
    }
    expect(wrong).toEqual([]);
  });

  it("does not stand for good before what lies on its lane: out of her sight it gets by (seed 3)", () => {
    // She stands on its lane 40 m ahead of it, her back to it, as a body lying there would (ADR-0119 E0):
    // it stops short of her with no throttle, then goes round her as the traffic does (G-1164).
    const sim = game(3, "off");
    const patrol = patrolOnStreet(sim);
    const s = patrol.vehicle!.s;
    const p = lanePose(ROUTE, s + 90, 5);
    standAt(sim, s + 40, 0);
    callPolice(sim.session.police, ground(p.x, p.z, 0), 60);
    let stage: PoliceStage | undefined;
    for (let i = 0; i < 30 * 60 && stage !== "arrive"; i++) {
      sim.step();
      stage = sim.session.police.units[0]?.stage;
    }
    expect(stage).toBe("arrive");
  });

  it("held up by her on its lane in her sight, it goes round her, and does not vanish at her first glance away (G-1164; median of seeds 3, 5, 9)", () => {
    // She stands on its lane 40 m ahead of it and watches it 12 s (it stood more than 6 s short of her
    // before the fix), looks away one step, then watches it 3 s more. As the traffic, it goes round her.
    const runs = [3, 5, 9].map((seed) => {
      const sim = game(seed, "off");
      const s = patrolOnStreet(sim).vehicle!.s;
      const p = lanePose(ROUTE, s + 90, 5);
      const her = lanePose(ROUTE, s + 40, 0);
      const at = ground(her.x, her.z, 0.05);
      teleportPlayer(sim, { ...at }, her.yaw + Math.PI);
      const me = sim.player()!.id;
      let blows = 0;
      const off = sim.bus.on("DamageDealt", (e) => {
        if (e.sourceId === patrolId(GRAFA.unit) && e.targetId === me) blows++;
      });
      callPolice(sim.session.police, ground(p.x, p.z, 0), 60);
      const seen = watchIt(sim, at, 15 * 60, (i) => i === 12 * 60);
      off();
      const past = seen.last ? (seen.last.x - at.x) * her.tx + (seen.last.z - at.z) * her.tz : -Infinity;
      return { ...seen, blows, past };
    });
    // A car moves some 0.2 m in a step at its 11 m/s.
    expect(median(runs.map((r) => r.jump))).toBeLessThan(1);
    expect(median(runs.map((r) => r.inside))).toBe(0);
    expect(median(runs.map((r) => r.blows))).toBe(0);
    expect(median(runs.map((r) => r.past))).toBeGreaterThan(0);
  });

  it("stuck before a car across its lane, it keeps its body at her glance away and gives it up only a while out of her sight (G-1164; median of seeds 3, 5, 9)", () => {
    // A car stands across its lane 40 m ahead; she stands past it, 6 m off the lane, and watches the unit
    // 11 s (stuck more than 6 s), looks away one step, watches it 2 s more, then looks away for good.
    const runs = [3, 5, 9].map((seed) => {
      const sim = game(seed, "off");
      const s = patrolOnStreet(sim).vehicle!.s;
      const p = lanePose(ROUTE, s + 90, 5);
      const across = lanePose(ROUTE, s + 40, 0);
      const c = ground(across.x, across.z, 0);
      const yaw = across.yaw + Math.PI / 2;
      sim.world.add({ id: nextCarId(sim.world), position: { ...c }, prevPosition: { ...c }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car: carAt(sim, "sedan", c.x, c.z, yaw, c.y) });
      const her = lanePose(ROUTE, s + 50, -6);
      const at = ground(her.x, her.z, 0.05);
      teleportPlayer(sim, { ...at }, her.yaw + Math.PI);
      callPolice(sim.session.police, ground(p.x, p.z, 0), 60);
      const seen = watchIt(sim, at, 13 * 60, (i) => i === 11 * 60);
      const bodied = unitCar(sim) !== undefined;
      teleportPlayer(sim, { ...at }, her.yaw);
      for (let i = 0; i < 2 * 60; i++) sim.step();
      return { ...seen, bodied, gone: unitCar(sim) === undefined };
    });
    expect(median(runs.map((r) => r.jump))).toBeLessThan(1);
    expect(runs.map((r) => r.bodied)).toEqual([true, true, true]);
    // Out of her sight past `UNSEEN_AFTER` (1.5 s), it drives on with no body.
    expect(runs.map((r) => r.gone)).toEqual([true, true, true]);
  });

  it("a car on a call is none of hers to get into, and stands still while it secures the place", () => {
    const sim = game(3);
    answer(sim, 90, "engage", 40);
    const car = unitCar(sim)!;
    const side = { x: car.position.x - Math.cos(car.yaw) * 1.6, y: car.position.y, z: car.position.z + Math.sin(car.yaw) * 1.6 };
    expect(ownCarToEnter({ world: sim.world, session: sim.session } as SimContext, { ...sim.player()!, position: side })).toBeNull();
    const at = { ...car.position };
    for (let i = 0; i < 120; i++) sim.step();
    expect(Math.hypot(unitCar(sim)!.position.x - at.x, unitCar(sim)!.position.z - at.z)).toBeLessThan(0.05);
  });

  it("the same game answers the same, step by step", () => {
    // Seed 3 (was 5): its patrol has its body at once. Since ADR-0115 B3c5a's route ids the patrol of seed 5
    // waits 171 steps for its body and drove 23 s behind 57 cars to the call, the test's time doubled.
    const [a, b] = [game(3), game(3)];
    // Six seconds of its drive there, arrived or not (how long the drive takes is the traffic's draw): both games drive alike.
    const [ra, rb] = [a, b].map((sim) => answer(sim, 90, "arrive", 6));
    expect(ra!.stages[0]).toBe("respond");
    expect(rb).toEqual(ra);
    const [ca, cb] = [unitCar(a)!, unitCar(b)!];
    expect(cb.car.pos).toEqual(ca.car.pos);
    expect(cb.car.q).toEqual(ca.car.q);
    expect(b.session.police.units[0]!.along).toBe(a.session.police.units[0]!.along);
  });

  it("away from her it drives on with no body, and is a car again where she comes, out of her sight", () => {
    const sim = game(3, "off");
    const at = patrolAt(sim.seed, GRAFA.unit, sim.clock);
    const p = lanePose(ROUTE, at.s + 90, 5);
    // She is far off: on the Old Town's edge, two kilometres away.
    const far = TRAFFIC_ROUTES[patrolBeats().find((x) => TRAFFIC_ROUTES[x.route]!.street === "Plac Zamkowy")!.route]!;
    const there = lanePose(far, 30, 6);
    teleportPlayer(sim, ground(there.x, there.z, 0.05), there.yaw);
    sim.step();
    callPolice(sim.session.police, ground(p.x, p.z, 0), 30);
    let bodied = false;
    for (let i = 0; i < 40 * 60 && sim.session.police.units[0]?.stage !== "engage"; i++) {
      sim.step();
      bodied ||= unitCar(sim) !== undefined;
    }
    expect(Math.hypot(there.x - p.x, there.z - p.z)).toBeGreaterThan(1000);
    expect(sim.session.police.units[0]?.stage).toBe("engage");
    expect(bodied).toBe(false);
    // She comes within 40 m, her back to it: it stands there as a car.
    const near = lanePose(ROUTE, at.s + 130, 7);
    teleportPlayer(sim, ground(near.x, near.z, 0.05), near.yaw);
    sim.step();
    const car = unitCar(sim);
    expect(car).toBeDefined();
    expect(Math.hypot(car!.position.x - p.x, car!.position.z - p.z)).toBeLessThan(6);
  });
});
