import { describe, expect, it } from "vitest";
import type { DomainEvents } from "@seki/core";
import { ROLL_TIME, SIM_DT, TAKEDOWN_PROMPT, type Simulation, gangerEntity, type Entity } from "../src";
import { collect, input, run } from "./helpers";
import { quietStreet, ticks } from "./takedown-scenes";

/*
 * Nobody is grabbed out of a dodge roll or while she is staggered (G-2302): the roll's picture went on under the
 * hold's. The slow walk after a hard landing leaves her hands free, as it does for a blow.
 */

const RUN = input({ moveZ: 1 });
const ROLL = input({ moveZ: 1, crouch: true });

/** She runs north with a guard kept 1.2 m ahead, its back to her. */
const scene = (): { sim: Simulation; p: Entity; step: (i?: typeof RUN) => void } => {
  const sim = quietStreet();
  const p = sim.player()!;
  p.yaw = 0;
  run(sim, ticks(1), RUN);
  const guard = sim.world.add(gangerEntity(4012, { key: "guard", position: { ...p.position, z: p.position.z + 1.2 }, yaw: 0 }, null, 80, p.chunk ?? "", undefined, "tessen_guard"));
  const step = (i = RUN): void => {
    guard.position = { ...p.position, z: p.position.z + 1.2 };
    guard.yaw = 0;
    guard.ai!.suspicion = 0;
    sim.step(i);
  };
  step();
  return { sim, p, step };
};

const promptOf = (sim: Simulation): (() => string | null) => {
  const focus = collect<DomainEvents["InteractionFocusChanged"]>(sim, "InteractionFocusChanged");
  return () => focus.at(-1)?.prompt ?? null;
};

describe("a takedown and what her body is busy with (G-2302)", () => {
  it("none is offered nor started through a whole roll, and it works from the first step after", () => {
    const { sim, p, step } = scene();
    const prompt = promptOf(sim);
    step();
    expect(sim.session.takedownTarget).not.toBeNull();
    step(ROLL);
    expect(p.roll?.t).toBe(0);
    for (let k = 1; k < ticks(ROLL_TIME); k++) {
      expect(prompt(), `${k} steps in`).toBeNull();
      // As if the prompt were still up from the step before the roll.
      sim.session.takedownTarget = { id: 4012, distance: 1.2 };
      sim.enqueue({ type: "takedown" });
      step(ROLL);
      expect(sim.session.takedown, `${k} steps in`).toBeNull();
    }
    step(ROLL);
    expect(p.roll!.t).toBeGreaterThanOrEqual(ROLL_TIME);
    expect(prompt()).toBe(TAKEDOWN_PROMPT);
    sim.enqueue({ type: "takedown" });
    step(ROLL);
    expect(sim.session.takedown?.phase).toBe("grab");
  });

  it("nor while she is staggered, till its last step", () => {
    const { sim, p, step } = scene();
    p.melee!.stagger = 3.5 * SIM_DT;
    for (let k = 0; k < 3; k++) {
      step();
      expect(sim.session.takedownTarget, `${k} steps in`).toBeNull();
      sim.session.takedownTarget = { id: 4012, distance: 1.2 };
      sim.enqueue({ type: "takedown" });
    }
    step();
    expect(sim.session.takedown).toBeNull();
    expect(sim.session.takedownTarget?.id).toBe(4012);
  });

  it("in the slow walk after a hard landing she grabs, as she strikes", () => {
    const { sim, p, step } = scene();
    p.landing = 0.35;
    step();
    expect(sim.session.takedownTarget?.id).toBe(4012);
    sim.enqueue({ type: "takedown" });
    step();
    expect(p.landing).toBeGreaterThan(0);
    expect(sim.session.takedown?.phase).toBe("grab");
  });
});
