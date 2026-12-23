import { type EntityId, GRUDGE_STEP, standingOf } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Entity, type Simulation, gangerEntity } from "../src";
import type { SimContext } from "../src/world/context";
import { type DamageHit, dealDamage } from "../src/world/deal-damage";
import { phaseOf } from "../src/world/vehicle/strike-run";
import { placeEntity } from "../src/world/vehicle/world-car";
import { carAt } from "./helpers";
import { type Car, WALKER, atTheWheel, crimes, press, record, roll, untilStrike, walker } from "./strike-helpers";

/*
 * The last blow counts (user's decision of 22.12, G-1964): a car she does not drive takes over
 * from her earlier hit, and hers from its; the dead stay their killer's.
 */

/** Her car's wheel or anyone's: with nobody of hers at the wheel its blows are the car's. */
const drive = (sim: Simulation, car: Car, hers: boolean): void => void (sim.session.driving = hers ? car.id : null);

/** A man of the Rynek's gang ahead of the car, any harm his death, hit by her a while ago (`shot`), as the gang and the law see him. */
const member = (sim: Simulation, at: { x: number; y: number; z: number }): Entity => {
  const g = gangerEntity(WALKER, { key: "rynek-member", position: at, yaw: 0 }, null, 100, sim.streamer.chunkIdAt(at));
  g.ai = { ...g.ai!, territory: "rynek" };
  g.health = { current: 10, max: 100 };
  g.lastHitBy = sim.player()!.id;
  g.lastHitStyle = "pistol";
  g.lastHitCause = "shot";
  g.wronged = true;
  return sim.world.add(g);
};

/** What the death of the man she hit before cost and gave her, the car at 60 km/h hers or not. */
const runDown = (hers: boolean) => {
  const { sim, car, ahead } = atTheWheel(5);
  const g = member(sim, ahead(14));
  const killed = record(sim, "EntityKilled");
  const provoked = record(sim, "TerritoryProvoked");
  const xp = record(sim, "ExperienceGained");
  const seen = crimes(sim);
  const before = { hebi: sim.domain.reputation.hebi, style: sim.domain.progression.style };
  drive(sim, car, hers);
  roll(car, 60 / 3.6);
  untilStrike(sim, car, record(sim, "VehicleRanOver"));
  for (let i = 0; i < 600 && killed.length === 0; i++) sim.step(hers ? press({ moveZ: -1 }) : press({}));
  sim.step();
  expect(killed).toHaveLength(1);
  return {
    byCar: killed[0]!.killerId === car.id,
    hers: killed[0]!.killerId === sim.player()!.id,
    style: g.lastHitStyle,
    murders: seen.filter((c) => c.crime === "murder").length,
    hebi: sim.domain.reputation.hebi - before.hebi,
    xp: xp.length,
    counted: sim.domain.progression.style !== before.style,
    provoked: provoked.map((p) => p.cause).filter((c, i, all) => all.indexOf(c) === i),
    grudge: standingOf(sim.domain.gangStandings, "hebi", "kanal").grudge,
  };
};

/**
 * Thrown by one car (`first` hers or not), then under a fatal wheel of another (`second`) while it
 * still slides: whose death it is where it stops. `doomed`: the throw was already its death.
 */
const wheelInTheSlide = (first: boolean, second: boolean, doomed: boolean): "hers" | "the car's" => {
  const { sim, car, ahead } = atTheWheel(5);
  const w = walker(sim, ahead(doomed ? 14 : 9), { health: { current: doomed ? 10 : 100, max: 100 } });
  const killed = record(sim, "EntityKilled");
  const over = record(sim, "VehicleRanOverBody");
  drive(sim, car, first);
  roll(car, (doomed ? 60 : 35) / 3.6);
  untilStrike(sim, car, record(sim, "VehicleRanOver"));
  const run = w.struck!.run!;
  expect(run.fatal).toBe(doomed);
  for (let i = 0; i < 240 && phaseOf(run) !== "slide"; i++) sim.step();
  // On the road by it, coming along its way, faster than it slides: the wheels' blow is any harm's.
  w.health = { current: 1, max: 100 };
  const [a, b] = [w.position, run.plan.rest.at];
  const yaw = Math.atan2(b.x - a.x, b.z - a.z);
  const across = { x: Math.cos(yaw) * 0.7, z: -Math.sin(yaw) * 0.7 };
  car.car = carAt(sim, "sedan", a.x - Math.sin(yaw) * 3 + across.x, a.z - Math.cos(yaw) * 3 + across.z, yaw, sim.streamer.ground.heightAt(a.x, a.z, a.y + 1));
  car.yaw = yaw;
  placeEntity(car, car.car);
  roll(car, 22);
  drive(sim, car, second);
  for (let i = 0; i < 60 && over.length === 0; i++) sim.step();
  expect(over.length).toBeGreaterThan(0);
  expect(phaseOf(run)).toBe("slide");
  expect(run.fatal).toBe(true);
  expect(killed).toEqual([]);
  for (let i = 0; i < 600 && killed.length === 0; i++) sim.step();
  expect(killed).toHaveLength(1);
  expect([car.id, sim.player()!.id]).toContain(killed[0]!.killerId);
  return killed[0]!.killerId === car.id ? "the car's" : "hers";
};

describe("the last blow counts (G-1964)", () => {
  it("one she shot and another's car killed is not hers: no murder, no reputation, no experience, no style, no grudge", () => {
    expect(runDown(false)).toEqual({ byCar: true, hers: false, style: undefined, murders: 0, hebi: 0, xp: 0, counted: false, provoked: [], grudge: 0 });
  });

  it("killed by the car she drives he is hers, though the shot's style is gone", () => {
    const { hebi, xp, ...rest } = runDown(true);
    expect(rest).toEqual({ byCar: false, hers: true, style: undefined, murders: 1, counted: false, provoked: ["alarm", "kill"], grudge: GRUDGE_STEP.kill + 2 * GRUDGE_STEP.provoke });
    expect(hebi).toBeLessThan(0);
    expect(xp).toBeGreaterThan(0);
  });

  it.each([true, false])("a fatal wheel over one still sliding takes the death over (the throw fatal already: %s)", (doomed) => {
    expect(wheelInTheSlide(false, true, doomed)).toBe("hers");
    expect(wheelInTheSlide(true, false, doomed)).toBe("the car's");
  });

  it("a hit on the already dead leaves the death its killer's, one on the living takes it over", () => {
    const { sim, ahead } = atTheWheel(5);
    const ctx = (sim as unknown as { context(input: unknown): SimContext }).context(press({}));
    const w = walker(sim, ahead(14), { health: { current: 2, max: 100 } });
    const hit = (by: EntityId, over: Partial<DamageHit>): DamageHit => ({ amount: 1, critical: false, by, cause: "shot", style: null, zone: "torso", at: w.position, noteAssault: false, alert: "none", ...over });
    const told = record(sim, "DamageDealt");
    dealDamage(ctx, w, hit(1, { cause: "melee", style: "melee" }));
    expect(w).toMatchObject({ lastHitBy: 1, lastHitStyle: "melee", lastHitCause: "melee" });
    dealDamage(ctx, w, hit(2, { style: "pistol" }));
    expect(w.health!.current).toBe(0);
    dealDamage(ctx, w, hit(3, { cause: "blast" }));
    expect(w).toMatchObject({ lastHitBy: 2, lastHitStyle: "pistol", lastHitCause: "shot" });
    expect(told.map((t) => t.sourceId)).toEqual([1, 2, 3]);
  });
});
