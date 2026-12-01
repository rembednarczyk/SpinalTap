import { describe, expect, it } from "vitest";
import { FLEE_DEAD_ZONE, FLEE_RADIUS, Simulation } from "../src";
import { safetyWork } from "../src/systems/ai/flee-map";
import { bareChunk } from "./fixtures/bare-chunk";
import { passerbyOnDeptak, watchStandOff } from "./helpers";

/**
 * The escape down the safety map (ADR-0113 stage 1): off by default, and with it on a passer-by of
 * a hostile street runs down the map of the player's cell past the flee radius and stands in the
 * dead zone, as with the probes. The stage's measurement of every scene is `audit/flee-descent.audit.ts`.
 */
const DEPTAK = bareChunk(300, -84);

const hostile = (fleeDescent: boolean): Simulation => {
  const snap = Simulation.create({ seed: 3, crowd: "high", chunks: DEPTAK }).snapshot(null, "test", "");
  const sim = Simulation.fromSnapshot({ ...snap, domain: { ...snap.domain, reputation: { ...snap.domain.reputation, civilians: -60 } } }, undefined, "high", "high", DEPTAK);
  sim.fleeDescent = fleeDescent;
  return sim;
};

describe("the escape down the safety map (ADR-0113 stage 1)", () => {
  it("is off by default", () => {
    expect(Simulation.create({ seed: 3, chunks: DEPTAK }).fleeDescent).toBe(false);
    expect(Simulation.create({ seed: 3, chunks: DEPTAK, fleeDescent: true }).fleeDescent).toBe(true);
  });

  it.each([false, true])("runs a passer-by past the flee radius and stands it in the dead zone (descent %s)", (on) => {
    const sim = hostile(on);
    const walker = passerbyOnDeptak(sim);
    const before = safetyWork(sim.world);
    const w = watchStandOff(sim, walker.id, 600);
    expect(w.flips).toBeLessThanOrEqual(2);
    expect(w.min).toBeGreaterThanOrEqual(FLEE_RADIUS);
    expect(w.max).toBeLessThanOrEqual(FLEE_RADIUS + FLEE_DEAD_ZONE);
    // Down the map only with the flag: the probes make no map in the open.
    expect(safetyWork(sim.world) > before).toBe(on);
  });
});
