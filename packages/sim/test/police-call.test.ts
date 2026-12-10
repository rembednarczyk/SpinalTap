import { EMPTY_INPUT, type SaveSnapshot, type Vec3, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, type TrafficDensity } from "../src/content/traffic";
import type { MicroEventRun, SimContext } from "../src/world/context";
import { PATROL_RADIUS, patrolAt, patrolBeats, patrolId } from "../src/world/police-patrol";
import { type PoliceStage, callPolice, onCall } from "../src/world/police-unit";
import { closeCrime } from "../src/world/street-crimes";
import { lanePose } from "../src/world/traffic";
import { inPlayerView } from "../src/systems/crime-system";
import { ownCarToEnter } from "../src/systems/vehicle-system";
import { teleportPlayer } from "./helpers";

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

/** A crime's place `ahead` m past the patrol on its lane, 5 m off it; she 20 m past that. Steps till the stage is `until` (or `most` s). */
const answer = (sim: Simulation, ahead: number, until: PoliceStage | "released", most: number, seconds = 60): Drive & { call: Vec3 } => {
  const patrol = patrolOnStreet(sim);
  const s = patrol.vehicle!.s;
  const p = lanePose(ROUTE, s + ahead, 5);
  const call = ground(p.x, p.z, 0);
  standAt(sim, s + ahead + 20);
  let worst = 0;
  const off = sim.bus.on("VehicleHit", (e) => {
    if (e.vehicleId === patrolId(GRAFA.unit)) worst = Math.max(worst, e.energy);
  });
  callPolice(sim.session.police, call, seconds);
  const out: Drive = { arrived: Infinity, gap: Infinity, worst: 0, bodied: true, stages: [] };
  for (let i = 0; i < most * 60; i++) {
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
    if ((until === "released" && !u) || stage === until) break;
  }
  off();
  return { ...out, worst, call };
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

  it("the patrol nearest drives there by its driver's controls, through the traffic without a hit, and stops by the kerb (median of seeds 3, 5, 9)", () => {
    const runs = [3, 5, 9].map((seed) => answer(game(seed), 70, "arrive", 30));
    for (const r of runs) {
      expect(r.stages).toEqual(["respond", "arrive"]);
      // A car with physics all the way, near her; at most a touch, no damage.
      expect(r.bodied).toBe(true);
      expect(r.worst).toBeLessThan(DAMAGE);
      expect(r.gap).toBeLessThan(6);
    }
    // 70 m along a main road at its pace (some 11 m/s) with its traffic: well within 20 s.
    expect(median(runs.map((r) => r.arrived))).toBeLessThan(20);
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
    // it stops short of her with no throttle; after a while stuck, unseen, it drives on with no body.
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
    const [a, b] = [game(5), game(5)];
    // Six seconds of its drive there, arrived or not: how long the drive takes is the traffic's draw (since
    // ADR-0115 B3c5a's route ids 23 s behind 57 cars, the test's time doubled), and both games drive alike.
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
