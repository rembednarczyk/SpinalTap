import { vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { RenderSync, type Simulation, ground } from "../src";
import { freshDowned } from "../src/world/bodies";
import { GANGER_MAX_HP, gangerEntity } from "../src/world/factory";
import { phaseOf, trackAt } from "../src/world/vehicle/strike-run";
import { LYING } from "../src/world/vehicle/strike-track";
import { PEDESTRIAN } from "../src/world/vehicle/strike-front";
import { armedSim, passerbyOnDeptak } from "./helpers";
import { type Car, WALKER, atTheWheel, crimes, port, press, record, roll, untilStrike, walker } from "./strike-helpers";

/*
 * A car with physics against people on foot, in a session without a renderer (ADR-0118, ADR-0046):
 * the throw along its planned track, the car's lost momentum, the wheels over the lying, a
 * background passer-by made a full character, an armed enemy back on its feet, the same run twice.
 */

describe("a car striking someone on foot (ADR-0118)", () => {
  it("throws them along the planned track, the car paying the momentum, and sets them down where it ends", () => {
    const { sim, car, ahead } = atTheWheel(5);
    const w = walker(sim, ahead(9));
    const hits = record(sim, "VehicleRanOver");
    const harm = record(sim, "DamageDealt");
    roll(car, 30 / 3.6);
    const { before, after } = untilStrike(sim, car, hits);
    expect(hits[0]!.kind).toBe("wrap");
    expect(hits[0]!.speed).toBeGreaterThan(7);
    const run = w.struck!.run!;
    // The momentum the pedestrian took along the push is the car's: 75 kg at the launch's speed over its 1350 kg.
    const taken = (PEDESTRIAN.mass * run.plan.taken) / vehicleSpec("sedan").mass;
    expect(taken).toBeGreaterThan(0.3);
    expect(before - after).toBeGreaterThan(taken - 0.05);
    expect(before - after).toBeLessThan(taken + 0.08);
    expect(car.car.damage).toBeGreaterThan(0);
    expect(harm.find((h) => h.targetId === w.id)?.dir?.y).toBe(0);
    // The picture's contract: the whole plan, the phase now, and the old clip laid along the track meanwhile.
    const { p, transforms } = port();
    const sync = new RenderSync(p);
    // Off the throttle onto the brake: the figure goes its track, phase by phase.
    const phases = new Set<string>();
    for (let i = 0; i < 60 * 6 && w.struck; i++) {
      sim.step(press({ moveZ: -1 }));
      if (!w.struck) break;
      sync.sync(sim.world, 1);
      const view = transforms.get(w.id)!;
      expect(view.struck?.phase).toBe(phaseOf(w.struck.run!));
      expect(view.struck?.track).toBe(run.plan.track);
      expect(view.car?.act).toBe(view.struck?.phase === "getup" ? "getup" : "thrown");
      phases.add(phaseOf(w.struck.run!));
      const c = trackAt(run.plan.track, run.t);
      expect(Math.hypot(w.position.x - c.x, w.position.z - c.z)).toBeLessThan(1e-9);
    }
    expect([...phases].slice(0, 3)).toEqual(["carried", "flight", "slide"]);
    const rest = run.plan.rest.at;
    expect(Math.hypot(rest.x - hits[0]!.at.x, rest.z - hits[0]!.at.z)).toBeGreaterThan(4);
    if (run.fatal) expect(sim.world.has(w)).toBe(false);
    else {
      expect(phases.has("getup")).toBe(true);
      expect(w.struck).toBeUndefined();
      // Lying on the cars' floor, the paving as drawn (10 cm over the ground here), up on the ground feet stand on.
      expect(rest.y - LYING - ground(rest.x, rest.z).y).toBeCloseTo(0.1, 3);
      expect(w.position.x).toBe(rest.x);
      expect(w.position.z).toBe(rest.z);
      expect(w.position.y).toBeCloseTo(ground(rest.x, rest.z).y, 6);
      expect(w.health!.current).toBeLessThan(100);
    }
  });

  it("runs over someone lying across the road once a wheel, the car lifting over them, never its body's blow", () => {
    const { sim, car, ahead } = atTheWheel(6);
    const at = ahead(9);
    const body = walker(sim, at, { yaw: car.yaw + Math.PI / 2, unconscious: true, downed: freshDowned(at, false) });
    const over = record(sim, "VehicleRanOverBody");
    const struck = record(sim, "VehicleRanOver");
    const harm = record(sim, "DamageDealt");
    // The car's centre over the ground under it, highest over the pass, with the body and on the same road without it.
    const highest = (c: Car, s: Simulation): number => {
      roll(c, 6);
      let top = -Infinity;
      for (let i = 0; i < 180; i++) {
        s.step();
        top = Math.max(top, c.car.pos.y - ground(c.car.pos.x, c.car.pos.z).y);
      }
      return top;
    };
    const lift = highest(car, sim);
    const bare = atTheWheel(6);
    const lift0 = highest(bare.car, bare.sim);
    expect(struck).toHaveLength(0);
    expect(over.map((o) => o.wheel).sort()).toEqual([0, 1, 2, 3]);
    expect(lift - lift0).toBeGreaterThan(0.03);
    expect(lift - lift0).toBeLessThan(0.3);
    expect(harm.filter((h) => h.targetId === body.id).length).toBeLessThanOrEqual(4);
    // Where it lay: the car's body did not shove it.
    expect(Math.hypot(body.position.x - at.x, body.position.z - at.z)).toBeLessThan(1e-9);
  });

  it("makes a background passer-by a full character: hurt, the victim of her hit-and-run, killed where the throw ends", () => {
    for (const seed of [1, 2, 3]) {
      const { sim, car, ahead } = atTheWheel(seed);
      const at = ahead(14);
      const w = walker(sim, at, { health: undefined, faction: "civilians", civilian: { home: at }, passerby: { chunk: "test", index: 0, goal: at, yaw: 0, activity: "phone", waypoint: null, repath: 0 } });
      delete w.health;
      const hits = record(sim, "VehicleRanOver");
      const killed = record(sim, "EntityKilled");
      const seen = crimes(sim);
      roll(car, 100 / 3.6);
      untilStrike(sim, car, hits);
      expect(w.passerby).toBeUndefined();
      expect(w.health!.current).toBeLessThan(w.health!.max);
      expect(sim.session.runDown.has(w.id)).toBe(true);
      expect(seen).toContainEqual(expect.objectContaining({ crime: "hitAndRun", victim: w.id }));
      const rest = w.struck!.run!.plan.rest.at;
      let diedAt: { x: number; z: number } | null = null;
      sim.bus.on("EntityKilled", (e) => {
        if (e.entityId === w.id) diedAt = { x: w.position.x, z: w.position.z };
      });
      for (let i = 0; i < 60 * 6 && sim.world.has(w); i++) sim.step(press({ moveZ: -1 }));
      if (killed.length === 0) continue;
      expect(killed[0]!.entityId).toBe(w.id);
      expect(Math.hypot(diedAt!.x - rest.x, diedAt!.z - rest.z)).toBeLessThan(1e-9);
      expect(seen).toContainEqual(expect.objectContaining({ crime: "murder", victim: w.id }));
      return;
    }
    throw new Error("nobody of three killed at 100 km/h");
  });

  it("throws an armed enemy too: out of the fight while down, it gets up alerted and fights on", () => {
    const { sim, car, ahead } = atTheWheel(8);
    const at = ahead(9);
    const g = sim.world.add(gangerEntity(WALKER, { key: "", position: at, yaw: 0 }, null, GANGER_MAX_HP, "test"));
    const hits = record(sim, "VehicleRanOver");
    roll(car, 22 / 3.6);
    untilStrike(sim, car, hits);
    expect(g.struck?.run).toBeDefined();
    expect(g.ai!.alerted).toBe(true);
    // She stops where she hit it (rolled on, she would leave its sight; the test is its getting up).
    roll(car, 0);
    let held = 0;
    for (let i = 0; i < 60 * 6 && g.struck; i++) {
      sim.step();
      if (g.struck) held += g.ai!.sees ? 0 : 1;
    }
    expect(held).toBeGreaterThan(30);
    expect(g.struck).toBeUndefined();
    expect(g.health!.current).toBeGreaterThan(0);
    // Up again: its own mind, alerted, on her.
    const shots = record(sim, "ShotFired");
    for (let i = 0; i < 60 * 4 && !shots.some((s) => s.shooterId === g.id); i++) sim.step();
    expect(g.ai!.alerted).toBe(true);
    expect(shots.some((s) => s.shooterId === g.id)).toBe(true);
  });

  it("gives the same throw and the same outcome for the same seed and run", () => {
    const once = () => {
      const { sim, car, ahead } = atTheWheel(11);
      const w = walker(sim, ahead(12));
      const hits = record(sim, "VehicleRanOver");
      roll(car, 60 / 3.6);
      untilStrike(sim, car, hits);
      const run = w.struck!.run!;
      return JSON.stringify({ hit: hits[0], plan: run.plan, fatal: run.fatal, up: run.up, health: w.health, car: car.car.vel });
    };
    expect(once()).toBe(once());
  });

  it("never makes a struck passer-by again this session, while an untouched one comes back with its chunk's routine", () => {
    const sim = armedSim({ seed: 3, crowd: "off", traffic: "off" });
    const struck = passerbyOnDeptak(sim);
    const other = [...sim.world].filter((e) => e.passerby && e.id !== struck.id && !e.passerby.lane).sort((a, b) => a.id - b.id)[0]!;
    // Struck by a car (`strike.ts` keeps its id): gone from the world, its system must not make it again.
    sim.session.runDown.add(struck.id);
    sim.world.remove(struck);
    sim.world.remove(other);
    for (let i = 0; i < 3; i++) sim.step();
    const ids = new Set([...sim.world].map((e) => e.id));
    expect(ids.has(struck.id)).toBe(false);
    expect(ids.has(other.id)).toBe(true);
  });
});
