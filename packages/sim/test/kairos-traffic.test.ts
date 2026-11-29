import { describe, expect, it } from "vitest";
import { ABILITY_CATALOG } from "@seki/core";
import { SIM_DT, Simulation, type Entity } from "../src";
import { input, run, streetSim } from "./helpers";

/*
 * The Kairos overclock slows the street's traffic too (G-1015, ADR-0010: the overdrive scales the
 * time of everything but the player). Before the fix the cars drove on at full speed through its
 * window while the guards and passers-by slowed to 0.3. A car keeps to its timetable all the same:
 * it falls behind it by nothing, so it neither jumps back onto it nor hurries after the window.
 */

type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const OVERDRIVE = ABILITY_CATALOG.reflex_overdrive;
const steps = (seconds: number) => Math.round(seconds / SIM_DT);

/** Seed 77's street with high traffic, the Kairos overclock fitted or not, warmed up for two seconds. */
const street = (kairos: boolean): Simulation => {
  const base = streetSim({ seed: 77, traffic: "high" });
  const snap = base.snapshot(null, "t", "");
  const cyberware = kairos ? { ...snap.domain.character.cyberware, nervous: "kairos_overclock" as const } : snap.domain.character.cyberware;
  const sim = Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, character: { ...snap.domain.character, cyberware } } }, undefined, "high");
  run(sim, 120);
  return sim;
};

const places = (sim: Simulation): Map<number, { x: number; z: number }> =>
  new Map([...sim.world].filter((e): e is Car => e.vehicle !== undefined).map((c) => [c.id, { x: c.position.x, z: c.position.z }]));

/** The way each car there at both ends drove from `from` to now (m). */
const ways = (from: Map<number, { x: number; z: number }>, sim: Simulation): Map<number, number> =>
  new Map(
    [...places(sim)].flatMap(([id, p]) => {
      const was = from.get(id);
      return was ? [[id, Math.hypot(p.x - was.x, p.z - was.z)] as const] : [];
    }),
  );

/**
 * The median over the cars of both runs of the way each drove in `slow` over its way in `plain`.
 * Car by car, as the two runs are the same street up to the press; the median, as a car out of
 * sight may jump back onto its timetable in either run (tens of metres in a step).
 */
const medianRatio = (slow: Map<number, number>, plain: Map<number, number>): { ratio: number; cars: number } => {
  const r = [...slow].flatMap(([id, w]) => {
    const p = plain.get(id) ?? 0;
    return p > 1 ? [w / p] : [];
  }).sort((a, b) => a - b);
  return { ratio: r[Math.floor(r.length / 2)] ?? NaN, cars: r.length };
};

/** Steps `n` times with `frame`, the most any car moved in one step (m). */
const longestStep = (sim: Simulation, n: number, frame = input()): number => {
  let most = 0;
  for (let i = 0; i < n; i++) {
    const was = places(sim);
    sim.step(frame);
    for (const [id, p] of places(sim)) {
      const w = was.get(id);
      if (w) most = Math.max(most, Math.hypot(p.x - w.x, p.z - w.z));
    }
  }
  return most;
};

/**
 * The ability pressed, then a second in its window: the way the cars drove; the longest step of a
 * car from then till a second past the window; the way they drove in the second after that.
 */
const overdrive = (kairos: boolean) => {
  const sim = street(kairos);
  const from = places(sim);
  sim.step(input({ ability: true }));
  run(sim, 59);
  const inWindow = ways(from, sim);
  const active = sim.domain.ability.activeTime;
  const jump = longestStep(sim, steps(OVERDRIVE.duration));
  const tail = places(sim);
  run(sim, steps(1));
  return { inWindow, active, jump, afterWindow: ways(tail, sim) };
};

describe("the Kairos overclock and the street's traffic (G-1015)", () => {
  const plain = overdrive(false);
  const slowed = overdrive(true);

  it("slows the cars to the overdrive's time scale in its window", () => {
    expect(slowed.active).toBeGreaterThan(0);
    expect(plain.active).toBe(0);
    const { ratio, cars } = medianRatio(slowed.inWindow, plain.inWindow);
    expect(cars).toBeGreaterThan(10);
    // A car speeding up or braking (a queue, a turn) at the press drives a little off the scale.
    expect(ratio).toBeGreaterThan(OVERDRIVE.enemyTimeScale * 0.95);
    expect(ratio).toBeLessThan(OVERDRIVE.enemyTimeScale * 1.05);
  });

  it("neither jumps a car back onto its timetable nor makes it hurry after the window", () => {
    // A step at a main road's 50 km/h is 0.23 m; a jump back onto the timetable is metres.
    expect(slowed.jump).toBeLessThan(0.5);
    // A second after the window the cars drive at the pace they would have driven without it.
    const { ratio, cars } = medianRatio(slowed.afterWindow, plain.afterWindow);
    expect(cars).toBeGreaterThan(10);
    expect(ratio).toBeGreaterThan(0.95);
    expect(ratio).toBeLessThan(1.05);
  });
});
