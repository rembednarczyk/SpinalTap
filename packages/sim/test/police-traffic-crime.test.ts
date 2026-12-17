import { type DomainEvents, type Vec3, angleTo, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { patrolAt, patrolBeats, patrolId, patrolPlan } from "../src/world/police-patrol";
import { PLAYER_CAR_ID_BASE } from "../src/world/vehicle/saved-cars";
import { patrol as guardAt } from "./takedown-scenes";
import { type Car, atTheWheel, press, record, roll, untilStrike, walker } from "./strike-helpers";
import { firstDivergence, reload } from "./contract-save-helpers";
import { arm, carAt, run, teleportPlayer } from "./helpers";

/*
 * Deeds on the road before Tessen's eyes (ADR-0116 stage 8c): her shot from behind the wheel is a drive-by,
 * heat 2 and a unit of the hunt at once; a pedestrian her car strikes is a hit-and-run, heat 1. A guard of
 * Tessen on foot by the road sees them, and so does the crew of a patrol car on Kapucyńska coming at her
 * (`crewWitness`, the eyes of stage 8a); with nobody of Tessen's about, nothing comes of them. A save made
 * just after the report loads into the same game.
 */

const GUARD = 9001;
const hunted = (sim: Simulation): number => sim.session.police.calls.length + sim.session.police.units.filter((u) => u.stage !== "return").length;

/** Her at the wheel on Aleja Tysiąclecia; with `watched`, a guard of Tessen 10 m off the car's right, facing it. */
const scene = (seed: number, watched: boolean): { sim: Simulation; car: Car; ahead: (m: number) => { x: number; y: number; z: number } } => {
  const s = atTheWheel(seed);
  if (watched) {
    const yaw = s.car.yaw;
    const at = s.ahead(4);
    const post = { x: at.x + Math.cos(yaw) * 10, y: at.y, z: at.z - Math.sin(yaw) * 10 };
    guardAt(s.sim, GUARD, post, Math.atan2(at.x - post.x, at.z - post.z));
  }
  return s;
};

const SEED = 3;
const KAPUCYNSKA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Kapucyńska")!.unit;
const ROUTE = TRAFFIC_ROUTES[patrolPlan(SEED, KAPUCYNSKA).route]!;
/** Her car 4 m off the beat's lane at 60% of its way, heading along it: the patrol comes up from behind. */
const HER_S = ROUTE.length * 0.6;
const [P, Q] = [pointAt(ROUTE.points, HER_S), pointAt(ROUTE.points, HER_S + 1)];
const HEADING = Math.atan2(Q.x - P.x, Q.z - P.z);
const AT: Vec3 = ground(P.x - Math.cos(HEADING) * 4, P.z + Math.sin(HEADING) * 4);

const patrolCar = (sim: Simulation): Entity | undefined => [...sim.world].find((e) => e.id === patrolId(KAPUCYNSKA) && e.vehicle !== undefined);
/** Is the patrol car `lo`–`hi` m off her, facing her? */
const behind = (sim: Simulation, lo: number, hi: number): boolean => {
  const p = patrolCar(sim);
  if (!p) return false;
  const d = Math.hypot(AT.x - p.position.x, AT.z - p.position.z);
  return d > lo && d < hi && Math.abs(angleTo({ x: p.position.x, z: p.position.z, yaw: p.yaw }, AT.x, AT.z)) <= 0.8;
};

/** Noon (no fog), Tessen neutral, her armed at the wheel by the beat; stepped on till the patrol is `lo`–`hi` m behind her, facing her. */
const patrolBehind = (lo: number, hi: number): { sim: Simulation; car: Car } => {
  const fresh = Simulation.create({ seed: SEED, crowd: "off", traffic: "off" });
  const now = Math.floor((fresh.clock.seconds % 86400) / 60);
  fresh.enqueue({ type: "wait", minutes: (hm(12) - now + 1440) % 1440 });
  fresh.step();
  const coming = (k: number): boolean => {
    const at = patrolAt(SEED, KAPUCYNSKA, { seconds: fresh.clock.seconds + k * 60 });
    return at.route === patrolPlan(SEED, KAPUCYNSKA).route && HER_S - at.s > 60 && HER_S - at.s < 100;
  };
  const k = Array.from({ length: 240 }, (_, i) => i).find(coming)!;
  expect(k).toBeDefined();
  if (k > 0) fresh.enqueue({ type: "wait", minutes: k });
  fresh.step();
  const sim = arm(Simulation.fromSnapshot(fresh.snapshot(null, "test", "")));
  teleportPlayer(sim, AT, HEADING);
  sim.step();
  const car = sim.world.add({ id: PLAYER_CAR_ID_BASE, position: { ...AT }, prevPosition: { ...AT }, yaw: HEADING, prevYaw: HEADING, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car: carAt(sim, "sedan", AT.x, AT.z, HEADING, AT.y) }) as Car;
  sim.session.driving = car.id;
  for (let i = 0; i < 900 && !behind(sim, lo, hi); i++) sim.step();
  expect(behind(sim, lo, hi)).toBe(true);
  expect(sim.domain.heat.level).toBe(0);
  return { sim, car };
};
const ahead = (car: Car, m: number): Vec3 => ground(car.car.pos.x + Math.sin(HEADING) * m, car.car.pos.z + Math.cos(HEADING) * m);

const reported = (sim: Simulation): DomainEvents["CrimeReported"][] => record(sim, "CrimeReported");

describe("deeds on the road before Tessen's eyes (ADR-0116 stage 8c)", () => {
  it("a shot from behind the wheel before a guard of Tessen is a drive-by: heat 2 at once, and a unit on the hunt within a second", () => {
    const { sim } = scene(3, true);
    const seen = reported(sim);
    sim.step(press({ fire: true }));
    expect(seen).toContainEqual(expect.objectContaining({ crime: "driveBy", channel: "patrol", witnessId: GUARD }));
    expect(sim.domain.heat).toMatchObject({ level: 2, faction: "tessen" });
    run(sim, 61);
    expect(hunted(sim)).toBeGreaterThanOrEqual(1);
  });

  it("the same shot with nobody of Tessen's about brings no heat", () => {
    const { sim } = scene(3, false);
    const seen = reported(sim);
    sim.step(press({ fire: true }));
    run(sim, 60);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("a pedestrian her car strikes before a guard of Tessen is a hit-and-run: heat 1", () => {
    const { sim, car, ahead } = scene(3, true);
    walker(sim, ahead(14), { faction: "civilians" });
    const seen = reported(sim);
    const hits = record(sim, "VehicleRanOver");
    roll(car, 30 / 3.6);
    untilStrike(sim, car, hits);
    sim.step();
    expect(seen).toContainEqual(expect.objectContaining({ crime: "hitAndRun", channel: "patrol", witnessId: GUARD }));
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  it("the same strike with nobody of Tessen's about brings no heat", () => {
    const { sim, car, ahead } = scene(3, false);
    walker(sim, ahead(14), { faction: "civilians" });
    const seen = reported(sim);
    const hits = record(sim, "VehicleRanOver");
    roll(car, 30 / 3.6);
    untilStrike(sim, car, hits);
    run(sim, 60);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("a shot from behind the wheel before the crew of a patrol car coming up is a drive-by: heat 2, a unit on the hunt within a second", () => {
    const { sim } = patrolBehind(15, 30);
    const seen = reported(sim);
    sim.step(press({ fire: true }));
    expect(seen).toContainEqual(expect.objectContaining({ crime: "driveBy", channel: "patrol", witnessId: patrolId(KAPUCYNSKA) }));
    expect(sim.domain.heat).toMatchObject({ level: 2, faction: "tessen" });
    run(sim, 61);
    expect(hunted(sim)).toBeGreaterThanOrEqual(1);
  });

  it("the same shot with the patrol car coming up past its crew's 40 m (and the 30 m it hears a shot from) brings no heat", () => {
    const { sim } = patrolBehind(44, 55);
    const seen = reported(sim);
    sim.step(press({ fire: true }));
    run(sim, 30);
    expect(seen).toEqual([]);
    expect(sim.domain.heat.level).toBe(0);
  });

  it("a pedestrian her car strikes before the crew of a patrol car coming up is a hit-and-run: heat 1", () => {
    const { sim, car } = patrolBehind(15, 30);
    walker(sim, ahead(car, 12), { faction: "civilians" });
    const seen = reported(sim);
    const hits = record(sim, "VehicleRanOver");
    roll(car, 30 / 3.6);
    untilStrike(sim, car, hits);
    sim.step();
    expect(seen).toContainEqual(expect.objectContaining({ crime: "hitAndRun", channel: "patrol", witnessId: patrolId(KAPUCYNSKA) }));
    expect(sim.domain.heat).toMatchObject({ level: 1, faction: "tessen" });
  });

  // The crew's scene: a guard added by the test is no saved character of its chunk.
  it("saved and loaded just after the crew reported a drive-by, the hunt on its way, the game goes on as the one it was saved from", () => {
    const { sim } = patrolBehind(15, 30);
    sim.step(press({ fire: true }));
    expect(sim.domain.heat.level).toBe(2);
    expect(firstDivergence(sim, reload(sim), 360, "none")).toBeNull();
    expect(hunted(sim)).toBeGreaterThanOrEqual(1);
  });
});
