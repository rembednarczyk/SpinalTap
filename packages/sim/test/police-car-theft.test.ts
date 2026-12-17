import { EMPTY_INPUT, VEHICLE_SIZE, type Vec3, angleTo, hm, isDrivable } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { PARKED_CARS } from "../src/content/parked-cars";
import { TRAFFIC_ROUTES, projectOn } from "../src/content/traffic";
import { patrolAt, patrolBeats, patrolId, patrolPlan } from "../src/world/police-patrol";
import { BREAK_IN_PROMPT } from "../src/world/vehicle/break-in";
import { firstDivergence, reload } from "./contract-save-helpers";
import { patrol as guardAt } from "./takedown-scenes";
import { run, teleportPlayer } from "./helpers";

/*
 * A car stolen before Tessen's eyes (ADR-0116 stage 8a): breaking into a car parked on Kapucyńska with the
 * crew of its patrol car seeing her brings heat 1 with Tessen and a unit of the hunt at once (stage 6b), as a
 * guard on foot seeing it does; with the patrol still past its crew's sight, nothing comes of it. A save made
 * at the wheel just after the theft loads into the same game.
 */

type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const SEED = 3;
const KAPUCYNSKA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Kapucyńska")!.unit;
const ROUTE = TRAFFIC_ROUTES[patrolPlan(SEED, KAPUCYNSKA).route]!;
/**
 * The car at the south end of the row of the kerb's bays by the beat's lane (none parked beyond it to stand
 * between her and a patrol coming from the south), and where she stands at its side away from the lane.
 */
const CAR = PARKED_CARS.filter((c) => isDrivable(c.model) && projectOn(ROUTE.points, c.x, c.z).d < 4).sort((a, b) => a.z - b.z)[0]!;
const STAND: Vec3 = (() => {
  const out = VEHICLE_SIZE[CAR.model].width / 2 + 0.7;
  const sides = [1, -1].map((k) => ground(CAR.x - k * Math.cos(CAR.yaw) * out, CAR.z + k * Math.sin(CAR.yaw) * out, CAR.y + 0.05));
  return sides.sort((a, b) => projectOn(ROUTE.points, b.x, b.z).d - projectOn(ROUTE.points, a.x, a.z).d)[0]!;
})();

const patrolCar = (sim: Simulation): Vehicle | undefined => [...sim.world].find((e): e is Vehicle => e.id === patrolId(KAPUCYNSKA) && e.vehicle !== undefined);
const gap = (sim: Simulation, p: Entity): number => Math.hypot(STAND.x - p.position.x, STAND.z - p.position.z);
/** Is she in front of the car, within `cone` of its heading? */
const ahead = (p: Entity, cone: number): boolean => Math.abs(angleTo({ x: p.position.x, z: p.position.z, yaw: p.yaw }, STAND.x, STAND.z)) <= cone;

/**
 * At noon (clear air: no fog to cut the crew's sight) with Tessen neutral (its crews let her be), past the minute its timetable has the patrol some 70 m
 * before her on its way, beside the car with its prompt up.
 */
const atTheKerb = (): Simulation => {
  const fresh = Simulation.create({ seed: SEED, crowd: "off", traffic: "off" });
  const now = Math.floor((fresh.clock.seconds % 86400) / 60);
  fresh.enqueue({ type: "wait", minutes: (hm(12) - now + 1440) % 1440 });
  fresh.step();
  const coming = (k: number): boolean => {
    const at = patrolAt(SEED, KAPUCYNSKA, { seconds: fresh.clock.seconds + k * 60 });
    const d = Math.hypot(STAND.x - at.x, STAND.z - at.z);
    return d > 50 && d < 90 && Math.abs(angleTo(at, STAND.x, STAND.z)) < 0.6;
  };
  const k = Array.from({ length: 240 }, (_, i) => i).find(coming)!;
  expect(k).toBeDefined();
  if (k > 0) fresh.enqueue({ type: "wait", minutes: k });
  fresh.step();
  const sim = Simulation.fromSnapshot(fresh.snapshot(null, "test", ""));
  teleportPlayer(sim, STAND, CAR.yaw);
  for (let i = 0; i < 120 && sim.session.focusPrompt !== BREAK_IN_PROMPT; i++) sim.step();
  expect(sim.session.focusPrompt).toBe(BREAK_IN_PROMPT);
  expect(sim.domain.heat.level).toBe(0);
  return sim;
};

/** Steps on till `when` holds of the patrol car (15 s at most), then breaks into the car. */
const breakInWhen = (sim: Simulation, when: (p: Vehicle) => boolean): void => {
  for (let i = 0; i < 900; i++) {
    const p = patrolCar(sim);
    if (p && when(p)) break;
    sim.step();
  }
  expect(when(patrolCar(sim)!)).toBe(true);
  sim.step({ ...EMPTY_INPUT, interact: true });
  expect(sim.session.driving).not.toBeNull();
};

const hunted = (sim: Simulation): number => sim.session.police.calls.length + sim.session.police.units.filter((u) => u.stage !== "return").length;

describe("a car stolen before Tessen's eyes (ADR-0116 stage 8a)", () => {
  it("the crew of a patrol car coming at her sees it: heat 1 with Tessen at once, and a unit on the hunt within a second", () => {
    const sim = atTheKerb();
    breakInWhen(sim, (p) => gap(sim, p) < 36 && ahead(p, 0.8));
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
    run(sim, 61);
    expect(hunted(sim)).toBeGreaterThanOrEqual(1);
  });

  it("the patrol car coming at her past its crew's 40 m sees nothing: no heat, nobody on the hunt", () => {
    const sim = atTheKerb();
    breakInWhen(sim, (p) => gap(sim, p) > 42 && gap(sim, p) < 48 && ahead(p, 0.8));
    run(sim, 120);
    expect(sim.domain.heat.level).toBe(0);
    expect(hunted(sim)).toBe(0);
  });

  it("a guard of Tessen on foot facing her sees it as well: heat 1", () => {
    const sim = atTheKerb();
    const yaw = Math.atan2(CAR.x - STAND.x, CAR.z - STAND.z);
    guardAt(sim, 9001, ground(STAND.x - 5 * Math.sin(yaw), STAND.z - 5 * Math.cos(yaw)), yaw);
    sim.step({ ...EMPTY_INPUT, interact: true });
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  it("saved and loaded at the wheel just after the theft, the hunt on its way, the game goes on as the one it was saved from", () => {
    const sim = atTheKerb();
    breakInWhen(sim, (p) => gap(sim, p) < 36 && ahead(p, 0.8));
    expect(sim.domain.heat.level).toBe(1);
    // The first step at the wheel: a save in the act of getting in loses her walk to the door (G-1087).
    for (let i = 0; i < 600 && sim.session.carAct; i++) sim.step();
    expect(sim.session.carAct).toBeNull();
    expect(sim.domain.heat.level).toBe(1);
    expect(firstDivergence(sim, reload(sim), 360, "none")).toBeNull();
    expect(hunted(sim)).toBeGreaterThanOrEqual(1);
  });
});
