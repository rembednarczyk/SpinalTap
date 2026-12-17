import { describe, expect, it } from "vitest";
import { weatherAt } from "@seki/core";
import { CROWD_CAP, CROWD_CHUNKS, type Entity, SIM_HZ, Simulation, crowdCount } from "../src";
import { hidesFromRain, residentOf } from "../src/world/crowd";
import { armedSim, run } from "./helpers";

/*
 * ADR-0112 stage 3, the user's choice of 16.12: fewer people in the rain. Seed 4's weather at
 * 22:00, when the deptak (Krakowskie Przedmieście by Plac Łokietka) lives at night: dry on day 1,
 * a storm's downpour on day 3 (0.71), a drizzle on day 4 (0.03), dry on day 5.
 */
const SEED = 4;
const S7 = "krakowskie-2-0";
const DAY = 86_400;
const DRY = 22 * 3600;
const STORM = 2 * DAY + DRY;
const DRY_AGAIN = 4 * DAY + DRY;

const residents = (sim: Simulation): Entity[] => [...sim.world].filter((e) => e.view?.kind === "crowd" && e.chunk === S7);

/** A new game of seed 4 with a high crowd, loaded again at `seconds` and run two steps (a fresh chunk comes with its crowd). */
const deptakAt = (seconds: number): Simulation => {
  const snap = armedSim({ seed: SEED, crowd: "high" }).snapshot(null, "test", "");
  const sim = Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, clock: { ...snap.domain.clock, seconds } } }, undefined, "high");
  run(sim, 2);
  return sim;
};

/** The plans of the first `count` residents of `chunk` in seed 4. */
const plansOf = (chunk: string, count: number) =>
  Array.from({ length: count }, (_, i) => residentOf(SEED, chunk, i)).filter((p) => p !== null);

describe("fewer people in the rain (ADR-0112 stage 3)", () => {
  it("the scene's weather: dry, then a storm's downpour, then dry again at the same hour", () => {
    expect(weatherAt(SEED, { seconds: DRY }).rain).toBe(0);
    expect(weatherAt(SEED, { seconds: STORM }).rain).toBeCloseTo(0.71, 2);
    expect(weatherAt(SEED, { seconds: DRY_AGAIN }).rain).toBe(0);
  });

  it("the rain takes those in the open without an umbrella, as large a share as it falls, the same ones first", () => {
    const plans = Object.keys(CROWD_CHUNKS).flatMap((c) => plansOf(c, CROWD_CAP.high));
    const open = plans.filter((p) => !p.umbrella && !(p.role.kind === "stander" && p.role.spot.indoor));
    const share = (rain: number) => open.filter((p) => hidesFromRain(p, rain)).length / open.length;
    expect(plans.filter((p) => hidesFromRain(p, 0))).toHaveLength(0);
    expect(plans.filter((p) => hidesFromRain(p, 1)).length).toBe(open.length);
    expect(share(0.1)).toBeCloseTo(0.1, 1);
    expect(share(0.45)).toBeCloseTo(0.45, 1);
    expect(share(0.85)).toBeCloseTo(0.85, 1);
    // The umbrellas and the people indoors (the food hall's stools and tables) stay in any rain.
    expect(plans.some((p) => p.role.kind === "stander" && p.role.spot.indoor)).toBe(true);
    for (const p of plans) if (p.umbrella || (p.role.kind === "stander" && p.role.spot.indoor)) expect(hidesFromRain(p, 1)).toBe(false);
    // Whoever is under a roof in a drizzle is under it in the rain too.
    for (const p of plans) if (hidesFromRain(p, 0.1)) expect(hidesFromRain(p, 0.45)).toBe(true);
  });

  it("the deptak at night thins in a storm's downpour, the umbrellas out in it", () => {
    const dry = residents(deptakAt(DRY));
    const storm = residents(deptakAt(STORM));
    const count = crowdCount(S7, CROWD_CAP.high, { seconds: DRY });
    expect(count).toBe(crowdCount(S7, CROWD_CAP.high, { seconds: STORM }));
    expect(dry).toHaveLength(count);
    const stay = plansOf(S7, count).filter((p) => !hidesFromRain(p, weatherAt(SEED, { seconds: STORM }).rain));
    expect(storm).toHaveLength(stay.length);
    expect(storm.length).toBeLessThan(dry.length * 0.7);
    const umbrellas = (rs: readonly Entity[]) => rs.filter((r) => r.view?.kind === "crowd" && r.view.umbrella).length / rs.length;
    expect(umbrellas(storm)).toBeGreaterThan(umbrellas(dry));
  });

  it("they come back once it is dry", () => {
    const sim = deptakAt(STORM);
    const before = residents(sim).length;
    sim.enqueue({ type: "wait", minutes: (DRY_AGAIN - STORM) / 60 });
    run(sim, SIM_HZ);
    expect(residents(sim).length).toBeGreaterThan(before);
    expect(residents(sim)).toHaveLength(crowdCount(S7, CROWD_CAP.high, sim.clock));
  });
});
