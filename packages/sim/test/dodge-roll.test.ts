import { describe, expect, it } from "vitest";
import type { DomainState, ItemInstance, RenderPort, Transform } from "@seki/core";
import { ROLL_COOLDOWN, ROLL_DISTANCE, ROLL_DOWN_TIME, ROLL_IFRAMES, ROLL_TIME, RenderSync, SIM_DT, Simulation, gangerEntity, type Entity } from "../src";
import { collect, input, run, streetSim } from "./helpers";

/*
 * ADR-0126: crouch pressed on the run rolls her about 3 m along the run, low as a full crouch,
 * out of reach of shots and blows for its start, then waits a cooldown; crouch pressed standing
 * or walking is the plain crouch.
 */

const ticks = (seconds: number) => Math.ceil(seconds / SIM_DT - 1e-9);
type Hit = { sourceId: number; targetId: number; amount: number };

/** A new game with `patch` applied to the domain, loaded through a snapshot; the street's AI removed. */
const simWith = (patch: (d: DomainState) => DomainState = (d) => d, seed = 21): Simulation => {
  const base = streetSim({ seed });
  const snap = base.snapshot(null, "t", "");
  const sim = Simulation.fromSnapshot({ ...snap, domain: patch(snap.domain) });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  return sim;
};

/** She runs forward (+Z) for a second: at the run's pace when the crouch comes. */
const running = (sim: Simulation): Entity => {
  const p = sim.player()!;
  p.yaw = 0;
  run(sim, ticks(1), input({ moveZ: 1 }));
  return p;
};

/** A Hebi `kind` `distance` m north of the player, alerted, facing her. */
const enemy = (sim: Simulation, kind: "hebi_ganger" | "hebi_brawler", distance: number): Entity => {
  const p = sim.player()!;
  const e = gangerEntity(4000, { key: kind, position: { x: p.position.x, y: p.position.y, z: p.position.z + distance }, yaw: Math.PI }, null, 10_000, p.chunk ?? "", undefined, kind);
  e.ai!.alerted = true;
  return sim.world.add(e);
};

/**
 * How many times `kind` hurts her in 4 s with her roll held `t` seconds in before each step (the
 * step moves it on by one more), kept where she stands.
 */
const hurtAt = (kind: "hebi_ganger" | "hebi_brawler", t: number, patch?: (d: DomainState) => DomainState): number => {
  const sim = simWith(patch);
  const p = sim.player()!;
  run(sim, ticks(0.4));
  const e = enemy(sim, kind, kind === "hebi_brawler" ? 1.5 : 7);
  const hits = collect<Hit>(sim, "DamageDealt");
  const at = { ...p.position };
  for (let i = 0; i < ticks(4); i++) {
    p.roll = { t, dir: { x: 1, z: 0 }, cooldown: 1 };
    p.position = { ...at };
    sim.step();
  }
  return hits.filter((h) => h.targetId === p.id && h.sourceId === e.id).length;
};

const withBaton = (d: DomainState): DomainState => {
  const baton: ItemInstance = { uid: "i9", def: "baton", rarity: "common" };
  return { ...d, inventory: { ...d.inventory, items: [...d.inventory.items, baton], nextUid: d.inventory.nextUid + 1 }, equipment: { ...d.equipment, melee: "i9", active: "melee" } };
};

describe("the dodge roll (ADR-0126)", () => {
  it("crouch on the run rolls her about 3 m along the run, low all through, and holding it she ends crouched", () => {
    const sim = simWith();
    const p = running(sim);
    const start = { ...p.position };
    sim.step(input({ moveZ: 1, crouch: true }));
    expect(p.roll?.t).toBe(0);
    run(sim, ticks(ROLL_DOWN_TIME), input({ moveZ: 1, crouch: true }));
    expect(p.posture!.amount).toBe(1);
    // The stick does not steer the roll.
    run(sim, ticks(ROLL_TIME) - ticks(ROLL_DOWN_TIME) - 1, input({ moveX: 1, crouch: true }));
    expect(p.position.z - start.z).toBeCloseTo(ROLL_DISTANCE, 1);
    expect(Math.abs(p.position.x - start.x)).toBeLessThan(0.01);
    sim.step(input({ crouch: true }));
    expect(p.posture).toMatchObject({ crouched: true, amount: 1 });
    expect(p.roll!.t).toBeGreaterThanOrEqual(ROLL_TIME);
  });

  it("let go, she gets up from the roll and runs on", () => {
    const sim = simWith();
    const p = running(sim);
    sim.step(input({ moveZ: 1, crouch: true }));
    run(sim, ticks(ROLL_TIME), input({ moveZ: 1 }));
    expect(p.posture!.crouched).toBe(false);
    run(sim, ticks(0.3), input({ moveZ: 1 }));
    expect(p.posture!.amount).toBe(0);
    expect(Math.hypot(p.velocity!.x, p.velocity!.z)).toBeGreaterThan(3);
  });

  it("crouch standing, walking or on a strafe is the plain crouch", () => {
    for (const move of [{}, { moveZ: 0.4 }, { moveX: 1 }, { moveX: 0.7, moveZ: 0.7 }]) {
      const sim = simWith();
      const p = sim.player()!;
      run(sim, ticks(1), input(move));
      run(sim, ticks(0.5), input({ ...move, crouch: true }));
      expect(p.roll).toBeUndefined();
      expect(p.posture).toMatchObject({ crouched: true, amount: 1 });
    }
  });

  it("waits the cooldown before the next roll", () => {
    const sim = simWith();
    const p = running(sim);
    sim.step(input({ moveZ: 1, crouch: true }));
    run(sim, ticks(ROLL_TIME), input({ moveZ: 1 }));
    // Up and running again inside the cooldown: the crouch is a plain one.
    run(sim, ticks(0.3), input({ moveZ: 1 }));
    sim.step(input({ moveZ: 1, crouch: true }));
    expect(p.roll!.t).toBeGreaterThanOrEqual(ROLL_TIME);
    run(sim, ticks(ROLL_COOLDOWN), input({ moveZ: 1 }));
    expect(p.roll).toBeUndefined();
    sim.step(input({ moveZ: 1, crouch: true }));
    expect(p.roll?.t).toBe(0);
  });

  it("shots pass her by in its start, and hurt her a step after", () => {
    expect(hurtAt("hebi_ganger", ROLL_IFRAMES - 2 * SIM_DT)).toBe(0);
    expect(hurtAt("hebi_ganger", ROLL_IFRAMES)).toBeGreaterThan(0);
  });

  it("blows miss her in its start, and hurt her a step after", () => {
    expect(hurtAt("hebi_brawler", ROLL_IFRAMES - 2 * SIM_DT, withBaton)).toBe(0);
    expect(hurtAt("hebi_brawler", ROLL_IFRAMES, withBaton)).toBeGreaterThan(0);
  });

  it("goes on from a save made in the middle of it, and the picture plays it", () => {
    const sim = simWith();
    const p = running(sim);
    sim.step(input({ moveZ: 1, crouch: true }));
    run(sim, 10, input({ crouch: true }));
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "mid", ""))));
    expect(loaded.player()!.roll).toEqual(p.roll);
    const seen: Transform[] = [];
    const port = new Proxy({}, { get: (_, k) => (k === "spawn" ? (id: number, _v: unknown, t: Transform) => (id === p.id ? seen.push(t) : 0) : () => undefined) }) as RenderPort;
    new RenderSync(port).sync(loaded.world, 1);
    expect(seen.at(-1)?.moves?.roll).toBeCloseTo(p.roll!.t);
  });
});
