import type { DomainEvents, EntityId, RenderPort, Transform } from "@seki/core";
import { describe, expect, it } from "vitest";
import { RenderSync, SIM_DT, type Simulation } from "../src";
import { dodgeSide } from "../src/world/sidestep";
import { collect, input, run, streetSim, teleportPlayer } from "./helpers";

/*
 * What the picture gets of the moves (ADR-0125 4b2a): the blow's event names a kick or a heavy blow, and her
 * transform carries the sidestep dodge, its time and its side of her facing, as long as the step lasts.
 */

const ticks = (seconds: number) => Math.ceil(seconds / SIM_DT - 1e-9);

const fistsUp = (): Simulation => {
  const sim = streetSim({ seed: 5 });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  sim.step(input({ weaponSlot: 3 }));
  run(sim, ticks(0.8));
  teleportPlayer(sim, sim.player()!.position, 0);
  return sim;
};

describe("MeleeSwing names the move", () => {
  it("a kick at a sprint and a held heavy blow; a jab names none", () => {
    const movesOf = (play: (sim: Simulation) => void) => {
      const sim = fistsUp();
      const swings = collect<DomainEvents["MeleeSwing"]>(sim, "MeleeSwing");
      play(sim);
      return swings.map((s) => ("move" in s ? s.move : "none"));
    };
    expect(movesOf((sim) => { run(sim, ticks(0.4), input({ sprint: true, moveZ: 1 })); sim.step(input({ sprint: true, moveZ: 1, fire: true })); })).toEqual(["kick"]);
    expect(movesOf((sim) => { sim.step(input({ fire: true })); run(sim, ticks(0.4)); })).toEqual(["none"]);
    expect(movesOf((sim) => run(sim, ticks(0.9), input({ fire: true })))).toContain("heavy");
  });
});

describe("the dodge in her transform", () => {
  /** Her transforms sent over a dodge to `side`, facing `yaw`, one a step. */
  const sent = (side: 1 | -1, yaw: number): (NonNullable<Transform["moves"]>["dodge"] | undefined)[] => {
    const sim = fistsUp();
    const p = sim.player()!;
    teleportPlayer(sim, p.position, yaw);
    run(sim, ticks(0.3), input({ aim: true }));
    const out: Transform[] = [];
    const port = new Proxy({}, { get: (_, k) => (k === "updateTransform" ? (id: EntityId, t: Transform) => void (id === p.id && out.push(t)) : () => {}) }) as RenderPort;
    const sync = new RenderSync(port);
    const step = (frame: Parameters<typeof input>[0]) => {
      sim.step(input(frame));
      sync.sync(sim.world, 1, undefined, sim.domain);
    };
    // The first frame only brings her in, the second is of the guard.
    step({ aim: true });
    step({ aim: true });
    step({ aim: true, jump: true, moveX: side });
    for (let i = 0; i < ticks(0.5); i++) step({ aim: true });
    return out.map((t) => t.moves?.dodge);
  };

  it.each([
    [1, 0],
    [-1, 0],
    [1, 2],
    [-1, -2.5],
  ] as const)("to the side %i facing %f: its time runs to the step's end, its side is hers, nothing before and after", (side, yaw) => {
    const dodges = sent(side, yaw);
    expect(dodges[0]).toBeUndefined();
    const during = dodges.filter((d) => d !== undefined);
    // 0.35 s of the step, its first and last frame a step's rounding.
    expect(Math.abs(during.length - 0.35 / SIM_DT)).toBeLessThanOrEqual(1);
    expect(during.every((d) => d.side === side)).toBe(true);
    for (let i = 1; i < during.length; i++) expect(during[i]!.t - during[i - 1]!.t).toBeCloseTo(SIM_DT, 6);
    expect(during.every((d) => d.t < 0.35)).toBe(true);
    expect(dodges.at(-1)).toBeUndefined();
  });

  it("its side is told of her facing as it is, the way of the step staying in the world", () => {
    const east = { t: 0, dir: { x: 1, z: 0 }, cooldown: 0 } as Parameters<typeof dodgeSide>[0];
    expect([0, 1.5, 1.7, Math.PI, -1.5, -1.7].map((yaw) => dodgeSide(east, yaw))).toEqual([1, 1, -1, -1, 1, -1]);
  });
});
