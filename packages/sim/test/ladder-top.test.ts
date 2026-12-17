import { describe, expect, it } from "vitest";
import type { EntityId, RenderPort, Transform } from "@seki/core";
import { LADDER_TOP_TIME, RenderSync, SIM_DT, Simulation } from "../src";
import { input, run, teleportPlayer } from "./helpers";
import { BALCONY_TOP, OLD_MARKET_CHUNK, market } from "./fixtures/old-market";

/*
 * ADR-0127 stage 1: the way out over a ladder's top lasts `LADDER_TOP_TIME`, goes along the hips of
 * “Climbing To Top” (up over the roof as she pulls herself up, then down onto it) and ends on the
 * ladder's exit; the picture learns from `Transform.ladderOut` how far into it she is.
 */

const SOUTH = Math.PI;

const port = () => {
  const transforms = new Map<EntityId, Transform>();
  const p = {
    spawn: (id: EntityId, _v: unknown, t: Transform) => transforms.set(id, t),
    updateTransform: (id: EntityId, t: Transform) => transforms.set(id, t),
    despawn: () => {},
    clear: () => {},
    setCameraMode: () => {},
    attachCamera: () => {},
    playEffect: () => {},
    setAppearance: () => {},
  } as unknown as RenderPort;
  return { p, transforms };
};

/** On the balcony at the foot of the market's second ladder, on its rungs (the interact key). */
const onSecondLadder = (): Simulation => {
  const sim = Simulation.create({ seed: 1, chunks: [OLD_MARKET_CHUNK] });
  const at = market(69.2, BALCONY_TOP, 64.4);
  teleportPlayer(sim, at, SOUTH);
  run(sim, 2);
  teleportPlayer(sim, at, SOUTH);
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  sim.step(input({ interact: true }));
  return sim;
};

describe("the way out over a ladder's top (ADR-0127 stage 1)", () => {
  it("lasts LADDER_TOP_TIME along the clip's hips, ends on the exit and then sends no ladderOut", () => {
    const sim = onSecondLadder();
    const player = sim.player()!;
    expect(player.climb?.ladder).toBe("targ-escape-2");
    const ladder = [...sim.world.with("ladder")].find((e) => e.ladder.key === "targ-escape-2")!.ladder;
    const { p, transforms } = port();
    const sync = new RenderSync(p);
    const up = input({ moveZ: 1 });
    for (let i = 0; i < 400 && !player.mantle; i++) sim.step(up);
    expect(player.mantle?.ladderTop).toBe(true);
    const from = { ...player.mantle!.from };
    const times: number[] = [];
    let highest = -Infinity;
    let longest = 0;
    let steps = 0;
    while (player.mantle && steps < 200) {
      const before = { ...player.position };
      sim.step(up);
      steps++;
      longest = Math.max(longest, Math.hypot(player.position.x - before.x, player.position.y - before.y, player.position.z - before.z));
      highest = Math.max(highest, player.position.y);
      sync.sync(sim.world, 1);
      const out = transforms.get(player.id)?.ladderOut;
      if (player.mantle) {
        expect(out?.kind).toBe("top");
        times.push(out!.t);
      } else expect(out).toBeUndefined();
    }
    // 1.2 s at the simulation's rate (the pull-over was 0.6 s), the step that began it moving it
    // on already (movement runs after the ladder).
    expect((steps + 1) * SIM_DT).toBeCloseTo(LADDER_TOP_TIME, 5);
    expect(times.every((t, i) => i === 0 || t > times[i - 1]!)).toBe(true);
    // On the exit, within a centimetre.
    expect(Math.hypot(player.position.x - ladder.exit.x, player.position.y - ladder.exit.y, player.position.z - ladder.exit.z)).toBeLessThan(0.01);
    // The hips of the clip go over the roof as she pulls herself up (13% of the 0.6 m rise).
    expect(highest - ladder.exit.y).toBeGreaterThan(0.05);
    expect(highest - ladder.exit.y).toBeLessThan(0.1);
    // No jump in a step: a step's move is well under a run's 0.2 m.
    expect(longest).toBeLessThan(0.1);
    expect(from.y).toBeGreaterThanOrEqual(ladder.top - 0.6);
    run(sim, 10);
    sync.sync(sim.world, 1);
    expect(transforms.get(player.id)?.ladderOut).toBeUndefined();
    expect(player.position.y).toBeCloseTo(ladder.exit.y, 5);
  });
});
