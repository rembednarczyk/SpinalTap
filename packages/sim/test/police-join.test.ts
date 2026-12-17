import { type DomainState, type HeatState, type Vec3, angleTo, hm } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { CHASE_UNITS } from "../src/world/police-chase";
import { MAX_UNITS } from "../src/world/police-unit";
import { patrolAt, patrolBeats, patrolId, patrolPlan } from "../src/world/police-patrol";
import { firstDivergence, reload } from "./contract-save-helpers";
import { run, teleportPlayer } from "./helpers";

/*
 * A patrol car joins the hunt (ADR-0116 stage 8b): Tessen hunting her, the crew of a patrol on its beat on
 * Kapucyńska that sees her reports in (`PoliceJoined`) and goes after her, past the level's number of cars
 * (`CHASE_UNITS`), up to `MAX_UNITS` in all; where she was last seen is where she is. Not hunted, it drives on.
 * A save made just after it joined loads into the same game.
 */

type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const SEED = 3;
const KAPUCYNSKA = patrolBeats().find((b) => TRAFFIC_ROUTES[b.route]!.street === "Kapucyńska")!.unit;
const ROUTE = TRAFFIC_ROUTES[patrolPlan(SEED, KAPUCYNSKA).route]!;
const PATROL = patrolId(KAPUCYNSKA);
/** She stands by the beat's lane, 4 m off it, at 60% of its way. */
const HER_S = ROUTE.length * 0.6;
const STAND: Vec3 = (() => {
  const [p, q] = [pointAt(ROUTE.points, HER_S), pointAt(ROUTE.points, HER_S + 1)];
  const [tx, tz] = [q.x - p.x, q.z - p.z];
  const n = Math.hypot(tx, tz);
  return ground(p.x - (tz / n) * 4, p.z + (tx / n) * 4);
})();

const holder = (sim: Simulation): { domain: DomainState } => (sim as unknown as { holder: { domain: DomainState } }).holder;
const patrolCar = (sim: Simulation): Vehicle | undefined => [...sim.world].find((e): e is Vehicle => e.id === PATROL && e.vehicle !== undefined);
const gap = (p: Entity): number => Math.hypot(STAND.x - p.position.x, STAND.z - p.position.z);
const ahead = (p: Entity): boolean => Math.abs(angleTo({ x: p.position.x, z: p.position.z, yaw: p.yaw }, STAND.x, STAND.z)) <= 0.8;
const out = (sim: Simulation) => sim.session.police.units.filter((u) => u.stage !== "return");

/** Noon (no fog), Tessen neutral, the patrol 50–90 m before her along its way; stepped on till its crew is 20–36 m off, facing her, between two dispatches. */
const patrolComing = (): Simulation => {
  const fresh = Simulation.create({ seed: SEED, crowd: "off", traffic: "off" });
  const now = Math.floor((fresh.clock.seconds % 86400) / 60);
  fresh.enqueue({ type: "wait", minutes: (hm(12) - now + 1440) % 1440 });
  fresh.step();
  const coming = (k: number): boolean => {
    const at = patrolAt(SEED, KAPUCYNSKA, { seconds: fresh.clock.seconds + k * 60 });
    return at.route === patrolPlan(SEED, KAPUCYNSKA).route && HER_S - at.s > 50 && HER_S - at.s < 90;
  };
  const k = Array.from({ length: 240 }, (_, i) => i).find(coming)!;
  expect(k).toBeDefined();
  if (k > 0) fresh.enqueue({ type: "wait", minutes: k });
  fresh.step();
  const sim = Simulation.fromSnapshot(fresh.snapshot(null, "test", ""));
  teleportPlayer(sim, STAND, 0);
  const near = (): boolean => {
    const p = patrolCar(sim);
    return !!p && gap(p) < 36 && gap(p) > 20 && ahead(p) && sim.tick % 60 > 10 && sim.tick % 60 < 50;
  };
  for (let i = 0; i < 900 && !near(); i++) sim.step();
  expect(near()).toBe(true);
  return sim;
};

/** Tessen hunts her at `level`, searching 80 m off where she is. */
const hunt = (sim: Simulation, level: HeatState["level"]): void => {
  const lastKnown = { x: STAND.x + 80, y: STAND.y, z: STAND.z };
  holder(sim).domain = { ...holder(sim).domain, heat: { level, faction: "tessen", searching: true, lastKnown, searchLeft: 30, cooldown: 0 } };
};

describe("a patrol car joins the hunt (ADR-0116 stage 8b)", () => {
  it("Tessen hunting her at level 1, the patrol that sees her reports in and goes after her, past the level's one car", () => {
    const sim = patrolComing();
    const joined: number[] = [];
    sim.bus.on("PoliceJoined", (e) => joined.push(e.vehicleId));
    hunt(sim, 1);
    sim.step();
    expect(joined).toEqual([PATROL]);
    expect(out(sim).map((u) => u.id)).toContain(PATROL);
    const heat = sim.domain.heat;
    expect(heat.searching).toBe(false);
    expect(Math.hypot(heat.lastKnown!.x - STAND.x, heat.lastKnown!.z - STAND.z)).toBeLessThan(2);
    run(sim, 120);
    expect(out(sim).length).toBeGreaterThan(CHASE_UNITS[1]);
    expect(out(sim).length).toBeLessThanOrEqual(MAX_UNITS);
    expect(out(sim).map((u) => u.id)).toContain(PATROL);
  });

  it("at level 3 it joins too, and the level's cars come up to MAX_UNITS in all, not past it", () => {
    const sim = patrolComing();
    hunt(sim, 3);
    sim.step();
    expect(out(sim).map((u) => u.id)).toContain(PATROL);
    run(sim, 180);
    expect(sim.session.police.units.length).toBe(MAX_UNITS);
    expect(out(sim).map((u) => u.id)).toContain(PATROL);
  });

  it("not hunted, the patrol that passes her drives on: nobody reports in", () => {
    const sim = patrolComing();
    const joined: number[] = [];
    sim.bus.on("PoliceJoined", (e) => joined.push(e.vehicleId));
    run(sim, 120);
    expect(joined).toEqual([]);
    expect(sim.session.police.units).toEqual([]);
  });

  it("saved and loaded just after it joined, the game goes on as the one it was saved from", () => {
    const sim = patrolComing();
    hunt(sim, 1);
    sim.step();
    expect(out(sim).map((u) => u.id)).toContain(PATROL);
    expect(firstDivergence(sim, reload(sim), 360, "none")).toBeNull();
    expect(out(sim).map((u) => u.id)).toContain(PATROL);
  });
});
