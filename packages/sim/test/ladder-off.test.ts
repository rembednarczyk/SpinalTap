import { describe, expect, it } from "vitest";
import type { EntityId, RenderPort, Transform } from "@seki/core";
import { LADDER_DROP_MIN, LADDER_OFF_TIME, RenderSync, SIM_DT, Simulation } from "../src";
import { input, run, teleportPlayer } from "./helpers";
import { MARKET_PLACE, OLD_MARKET_CHUNK, market } from "./fixtures/old-market";

/*
 * ADR-0127 stage 2: letting go of a ladder (the jump button) higher than `LADDER_DROP_MIN` over the
 * floor below shows the drop (`Transform.ladderOut` "off") for `LADDER_OFF_TIME`, or until she
 * lands; lower it shows nothing new. Only the picture: the push-off and the fall are the same.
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

/** On the market's first ladder (street to balcony, 4.5 m), climbed to `height` over the street. */
const onFirstLadder = (height: number): Simulation => {
  const sim = Simulation.create({ seed: 1, chunks: [OLD_MARKET_CHUNK] });
  const at = market(73.2, 0, 65.6);
  teleportPlayer(sim, at, SOUTH);
  run(sim, 2);
  teleportPlayer(sim, at, SOUTH);
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  const up = input({ moveZ: 1 });
  const player = sim.player()!;
  for (let i = 0; i < 400 && (!player.climb || player.climb.settle || player.position.y - MARKET_PLACE.y < height); i++) sim.step(up);
  expect(player.climb?.ladder).toBe("targ-escape-1");
  return sim;
};

/** Lets go and follows the drop to the street: what the picture got each step, and where she was. */
const letGo = (sim: Simulation) => {
  const player = sim.player()!;
  const { p, transforms } = port();
  const sync = new RenderSync(p);
  const sent: (Transform["ladderOut"] | undefined)[] = [];
  const fall: (number | undefined)[] = [];
  let next = input({ jump: true });
  for (let i = 0; i < 120 && (i === 0 || player.fall !== undefined); i++) {
    sim.step(next);
    next = input();
    sync.sync(sim.world, 1);
    sent.push(transforms.get(player.id)?.ladderOut);
    fall.push(player.fall);
  }
  run(sim, 5);
  sync.sync(sim.world, 1);
  return { sent, fall, after: transforms.get(player.id)?.ladderOut, player };
};

describe("the drop from a ladder (ADR-0127 stage 2)", () => {
  it("let go of 3 m over the street, shows the drop for LADDER_OFF_TIME, then the plain fall", () => {
    const sim = onFirstLadder(3);
    const { sent, fall, after, player } = letGo(sim);
    const off = sent.filter((o) => o !== undefined);
    expect(off.every((o) => o.kind === "off")).toBe(true);
    // From the step she lets go, for the clip's 0.5 s (ADR-0127), every step seconds on, and only in the air.
    expect(LADDER_OFF_TIME).toBe(0.5);
    expect(off.length * SIM_DT).toBeCloseTo(0.5, 5);
    expect(sent.slice(0, off.length)).toEqual(off);
    off.forEach((o, i) => expect(o.t).toBeCloseTo(i * SIM_DT, 9));
    // The fall goes on after it (3 m take 0.55 s), and the landing is the usual one.
    expect(fall.slice(0, off.length + 1).every((f) => f !== undefined)).toBe(true);
    expect(after).toBeUndefined();
    expect(player.ladderOff).toBeUndefined();
    expect(player.position.y - MARKET_PLACE.y).toBeCloseTo(0, 5);
  });

  it("let go just over the 1.5 m of LADDER_DROP_MIN, the landing ends it sooner", () => {
    expect(LADDER_DROP_MIN).toBe(1.5);
    const sim = onFirstLadder(1.6);
    const { sent, fall } = letGo(sim);
    const off = sent.filter((o) => o !== undefined);
    expect(off.length).toBeGreaterThan(10);
    expect(off.length * SIM_DT).toBeLessThan(LADDER_OFF_TIME);
    // Sent while she is in the air, not on the step she lands.
    sent.forEach((o, i) => {
      if (o) expect(fall[i]).toBeDefined();
    });
  });

  it.each([1, 1.4])("let go of %s m over the street, shows nothing new", (height) => {
    const sim = onFirstLadder(height);
    const { sent, fall, player } = letGo(sim);
    expect(fall[0]).toBeDefined();
    expect(sent.every((o) => o === undefined)).toBe(true);
    expect(player.ladderOff).toBeUndefined();
  });
});
