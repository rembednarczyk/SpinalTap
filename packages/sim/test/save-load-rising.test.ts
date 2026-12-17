import { describe, expect, it } from "vitest";
import type { SaveSnapshot } from "@seki/core";
import { SIM_HZ, Simulation, TAKEDOWN_TIME, WAKE_RISE, stateHash, type Entity } from "../src";
import { input, run, streetSim, teleportPlayer } from "./helpers";

/**
 * A body woken from a knockout getting up (ADR-0125 etap 3c): the seconds left are in the save
 * (v67), so a game saved while it gets up goes on as the saved one, step for step.
 */

const STAND = input();
const ticks = (s: number) => Math.ceil(s * SIM_HZ - 1e-9);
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

/** A keyed ganger knocked out, a second one at its side: the sim on the step it wakes. */
const woken = (): { sim: Simulation; g: Entity } => {
  const sim = streetSim({ seed: 7 });
  const h = (sim as unknown as Holder).holder;
  h.domain = { ...h.domain, contracts: { ...h.domain.contracts, active: null } };
  const keyed = [...sim.world.with("ai")].filter((e) => e.key).sort((a, b) => a.id - b.id);
  const [g, f] = keyed as [Entity, Entity];
  for (const e of [...sim.world.with("ai")]) if (e !== g && e !== f) sim.world.remove(e);
  // The finder far off and both blinded while she takes it down.
  f.position = { ...g.position, x: g.position.x + 200 };
  f.prevPosition = { ...f.position };
  teleportPlayer(sim, { ...g.position, z: g.position.z - 1.2 });
  g.hackFx = { pinged: 0, blind: 100, crippled: 0 };
  f.hackFx = { pinged: 0, blind: 100, crippled: 0 };
  sim.step(STAND);
  sim.enqueue({ type: "takedown", lethal: false });
  run(sim, ticks(TAKEDOWN_TIME), STAND);
  expect(g.unconscious).toBe(true);
  sim.world.removeComponent(g, "hackFx");
  sim.world.removeComponent(f, "hackFx");
  // Not a job's mark held down for good: it can be woken.
  h.domain = { ...h.domain, flags: h.domain.flags.filter((x) => !x.startsWith("down:")) };
  teleportPlayer(sim, { ...g.position, x: g.position.x + 60 });
  f.position = { ...g.position, x: g.position.x + 1.2 };
  f.prevPosition = { ...f.position };
  f.yaw = f.prevYaw = -Math.PI / 2;
  g.downed!.finder = f.id;
  g.downed!.wake = 5.5;
  for (let i = 0; i < 30 * SIM_HZ && g.rising === undefined; i++) sim.step(STAND);
  expect(g.rising).toBe(WAKE_RISE);
  return { sim, g };
};

describe("saved while getting up after a knockout (ADR-0125 etap 3c)", () => {
  {
    // Saved a second into the getting up: without `rising` in the save the loaded one acts at once.
    const k = SIM_HZ;
    it("a load mid-way goes on as the saved game, through the rest of the getting up", () => {
      const { sim, g } = woken();
      run(sim, k, STAND);
      const left = g.rising!;
      const saved = roundTrip(sim.snapshot(null, "t", ""));
      expect(saved.entities.find((e) => e.key === g.key)?.rising).toBeCloseTo(left, 9);
      const loaded = Simulation.fromSnapshot(saved);
      expect([...loaded.world].find((e) => e.key === g.key)?.rising).toBeCloseTo(left, 9);
      // Past the getting up by half a second: it stands and goes looking in both.
      expect(firstDivergence(sim, loaded, ticks(WAKE_RISE) - k + SIM_HZ / 2)).toBeNull();
      expect(g.rising).toBeUndefined();
    });
  }
});
