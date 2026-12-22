import { describe, expect, it } from "vitest";
import { type DomainEvents, type DomainState, QUICKHACKS, STORM_HACK_RAM, weatherAt } from "@seki/core";
import { EYE_HEIGHT, Simulation, gangerEntity, w3 } from "../src";
import { collect, input, streetSim, teleportPlayer } from "./helpers";

/*
 * ADR-0112, the fourth effect of the weather (17.12, the agent's recommendation): a storm jams
 * the uplink and every quickhack costs a RAM more. Seed 5 at 16:00: dry on day 2, a storm's
 * downpour on day 5.
 */
const SEED = 5;
const DAY = 86_400;
const DRY = DAY + 16 * 3600;
const STORM = 4 * DAY + 16 * 3600;

/** A new game of seed 5 in the street at `seconds`, nobody about. */
const streetAt = (seconds: number): Simulation => {
  const snap = streetSim({ seed: SEED }).snapshot(null, "t", "");
  const domain: DomainState = { ...snap.domain, clock: { ...snap.domain.clock, seconds } };
  const sim = Simulation.fromSnapshot({ ...snap, domain });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  return sim;
};

/** The first quickhack started on a guard 8 m away, looked at through the scanner, and the RAM left. */
const firstUpload = (sim: Simulation): { started: DomainEvents["QuickhackStarted"]; ram: number } => {
  teleportPlayer(sim, w3(2590, 0, 418), -Math.PI / 2);
  sim.step();
  const p = sim.player()!.position;
  sim.world.add(gangerEntity(90010, { key: "test-guard", position: { ...p, x: p.x - 8 }, yaw: Math.PI / 2 }, null, 1e6, "nabrzeze-1-1", undefined, "tessen_guard"));
  sim.player()!.pitch = Math.atan2(EYE_HEIGHT - 1.25, 8);
  const started = collect<DomainEvents["QuickhackStarted"]>(sim, "QuickhackStarted");
  sim.step(input({ scan: true }));
  sim.step(input({ scan: true, quickhack: 1 }));
  return { started: started[0]!, ram: sim.domain.netrun.ram };
};

describe("the storm jams the hacks (ADR-0112, fourth effect)", () => {
  it("the scene's weather: dry on day 2, a storm on day 5, at the same hour", () => {
    expect(weatherAt(SEED, { seconds: DRY }).id).not.toBe("storm");
    expect(weatherAt(SEED, { seconds: DRY }).rain).toBe(0);
    expect(weatherAt(SEED, { seconds: STORM }).id).toBe("storm");
  });

  it("the same quickhack on the same guard costs a RAM more in the storm", () => {
    const dry = firstUpload(streetAt(DRY));
    const storm = firstUpload(streetAt(STORM));
    expect(storm.started.hackId).toBe(dry.started.hackId);
    expect(dry.started.ram).toBe(QUICKHACKS[dry.started.hackId].ram);
    expect(storm.started.ram).toBe(dry.started.ram + STORM_HACK_RAM);
    expect(storm.ram).toBeCloseTo(dry.ram - STORM_HACK_RAM, 9);
  });
});
