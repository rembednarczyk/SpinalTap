import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { OLD_MARKET_CHUNK, market } from "./fixtures/old-market";
import { run, teleportPlayer } from "./helpers";

/*
 * A lift's gate does not close into someone standing in its line (G-375): like a lift's door with a
 * safety edge or a light curtain, it holds open while a body stands in the opening and closes once
 * the way is clear. The old market's freight lift (`fixtures/old-market.ts`): ridden up to the deck,
 * its deck gate sunk; then the platform called back down with the player in the gate's line.
 */

/** The old market with the player on the freight lift's platform, as `levels.test.ts` stands there. */
const at = (): Simulation => {
  const sim = Simulation.create({ seed: 1, chunks: [OLD_MARKET_CHUNK] });
  teleportPlayer(sim, market(108, 0.15, 85.7), 0);
  run(sim, 2);
  return sim;
};
const lift = (sim: Simulation) => sim.world.with("elevator", "solid").entities.find((e) => e.elevator.key === "targ-lift")!;
const gates = (sim: Simulation) => sim.world.with("gate", "solid").entities.filter((g) => g.gate.elevator === "targ-lift");

describe("a lift's gate and a body in its line (G-375)", () => {
  it("holds open while the player stands in the opening, and closes once the player steps away", () => {
    const sim = at();
    const l = lift(sim);
    const top = l.elevator.levels.length - 1;
    // The platform up at the deck: its gate there sinks open.
    l.elevator.target = top;
    run(sim, 400);
    const gate = gates(sim).find((g) => g.gate.level === top)!;
    const open = gate.solid.max.y;
    expect(open).toBeLessThan(gate.gate.closed.max.y);
    // The player in the gate's line, on the deck; the platform goes back down.
    const mid = { x: (gate.solid.min.x + gate.solid.max.x) / 2, z: (gate.solid.min.z + gate.solid.max.z) / 2 };
    teleportPlayer(sim, { x: mid.x, y: open, z: mid.z }, 0);
    run(sim, 2);
    l.elevator.target = 0;
    run(sim, 120);
    expect(gate.solid.max.y).toBeCloseTo(open, 5);
    // Out of the opening, the gate closes.
    teleportPlayer(sim, { x: mid.x, y: open, z: mid.z + 4 }, 0);
    run(sim, 120);
    expect(gate.solid.max.y).toBeCloseTo(gate.gate.closed.max.y, 5);
  });
});
