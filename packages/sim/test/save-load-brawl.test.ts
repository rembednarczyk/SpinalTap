import { describe, expect, it } from "vitest";
import type { SaveSnapshot } from "@seki/core";
import { SIM_HZ, Simulation, stateHash, type Entity } from "../src";
import { collect, input, streetSim, teleportPlayer } from "./helpers";

/**
 * Saved in a fist fight (ADR-0125 stage 4a): a gunner whose magazine ran dry punches her. Its fists
 * follow from the empty magazine, and the swing from the melee state, both in the save: the loaded
 * game goes on as the saved one, step for step, through the blow and the reload after it.
 */

const STAND = input();
const roundTrip = (s: SaveSnapshot): SaveSnapshot => JSON.parse(JSON.stringify(s)) as SaveSnapshot;
const hash = (sim: Simulation) => stateHash(sim.snapshot(null, "t", ""));
const firstDivergence = (a: Simulation, b: Simulation, steps: number): number | null => {
  for (let i = 1; i <= steps; i++) {
    a.step(STAND);
    b.step(STAND);
    if (hash(a) !== hash(b)) return i;
  }
  return null;
};
type Holder = { holder: { domain: Simulation["domain"] } };

/** A keyed gunner of the street, alerted, its magazine empty, her 1.1 m in front of it: the step its punch starts. */
const swinging = (): { sim: Simulation; g: Entity } => {
  const sim = streetSim({ seed: 7 });
  const h = (sim as unknown as Holder).holder;
  h.domain = { ...h.domain, contracts: { ...h.domain.contracts, active: null } };
  const g = [...sim.world.with("ai")].filter((e) => e.key && e.combatant?.stats && !e.combatant.stats.melee).sort((a, b) => a.id - b.id)[0]!;
  teleportPlayer(sim, { ...g.position, z: g.position.z - 1.1 }, 0);
  sim.player()!.health = { current: 10_000, max: 10_000 };
  g.yaw = g.prevYaw = Math.PI;
  g.ai!.alerted = true;
  g.combatant!.loaded = 0;
  const swings = collect<{ entityId: number }>(sim, "MeleeSwing");
  for (let i = 0; i < SIM_HZ && !swings.some((s) => s.entityId === g.id); i++) sim.step(STAND);
  expect(g.melee!.phase).toBe("windup");
  return { sim, g };
};

describe("saved in a fist fight (ADR-0125 stage 4a)", () => {
  it("a load mid-punch goes on as the saved game, through the blow and the reload after it", () => {
    const { sim, g } = swinging();
    sim.step(STAND);
    const saved = roundTrip(sim.snapshot(null, "t", ""));
    const loaded = Simulation.fromSnapshot(saved);
    const twin = [...loaded.world].find((e) => e.key === g.key)!;
    expect(twin.melee?.phase).toBe("windup");
    expect(twin.combatant?.loaded).toBe(0);
    expect(firstDivergence(sim, loaded, 3 * SIM_HZ)).toBeNull();
    // The blow landed and the gun is loaded again in both.
    expect(g.combatant!.loaded).toBeGreaterThan(0);
  });
});
