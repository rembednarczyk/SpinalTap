import { describe, expect, it } from "vitest";
import type { SaveSnapshot } from "@seki/core";
import { SIM_DT, Simulation, dodgeEvades, dodging, gangerEntity, stateHash, type Entity } from "../src";
import { collect, input, run, streetSim, teleportPlayer } from "./helpers";

/*
 * ADR-0125 4b1: the jump at a raised fist guard with the stick to a side steps her 1.2 m that way
 * instead of a jump, out of reach of blows for its start, never through a wall; the step and a
 * kick under way go on from a save as in the saved game.
 */

const ticks = (seconds: number) => Math.ceil(seconds / SIM_DT - 1e-9);
/** The numbers of ADR-0125 4b1, written out so a change to them shows. */
const DODGE_TIME = 0.35;
const DODGE_DISTANCE = 1.2;
const DODGE_IFRAMES = 0.25;
const DODGE_COOLDOWN = 0.8;
const DODGE_STICK = 0.5;
const DODGE_SIDE = 0.7;
type Hit = { sourceId: number; targetId: number };

/** The street with nobody armed on it, her fists up and the guard raised, facing +Z. */
const guarding = (seed = 5): Simulation => {
  const sim = streetSim({ seed });
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  sim.step(input({ weaponSlot: 3 }));
  run(sim, ticks(0.8));
  const p = sim.player()!;
  teleportPlayer(sim, p.position, 0);
  p.health = { current: 10_000, max: 10_000 };
  run(sim, ticks(0.3), input({ aim: true }));
  expect(p.melee!.guard).toBe(true);
  return sim;
};

/** Jump at the guard with the stick at (x, z): did she dodge, and did she jump? */
const press = (sim: Simulation, moveX: number, moveZ = 0) => {
  const jumps = collect(sim, "Jumped");
  sim.step(input({ aim: true, jump: true, moveX, moveZ }));
  return { dodged: dodging(sim.player()!), jumped: jumps.length > 0 };
};

describe("the sidestep dodge at a fist guard (ADR-0125 4b1)", () => {
  it(`steps her ${DODGE_DISTANCE} m to the side of the stick in ${DODGE_TIME} s, no jump`, () => {
    const sim = guarding();
    const p = sim.player()!;
    const from = { ...p.position };
    expect(press(sim, 1)).toEqual({ dodged: true, jumped: false });
    run(sim, ticks(DODGE_TIME - 0.05) - 1, input({ aim: true }));
    expect(dodging(p)).toBe(true);
    run(sim, ticks(0.1), input({ aim: true }));
    expect(dodging(p)).toBe(false);
    run(sim, ticks(0.3), input({ aim: true }));
    expect(p.fall).toBeUndefined();
    // Facing +Z, her right is +X.
    expect(p.position.x - from.x).toBeCloseTo(DODGE_DISTANCE, 1);
    expect(Math.abs(p.position.z - from.z)).toBeLessThan(0.05);
  });

  it(`needs the stick past ${DODGE_STICK} and at least ${DODGE_SIDE} of it to a side; forward or the guard down is the jump`, () => {
    expect(press(guarding(), -(DODGE_STICK - 0.05))).toEqual({ dodged: false, jumped: true });
    expect(press(guarding(), -(DODGE_STICK + 0.05))).toEqual({ dodged: true, jumped: false });
    const off = (share: number) => [share, Math.sqrt(1 - share * share)] as const;
    expect(press(guarding(), ...off(DODGE_SIDE - 0.02))).toEqual({ dodged: false, jumped: true });
    expect(press(guarding(), ...off(DODGE_SIDE + 0.02))).toEqual({ dodged: true, jumped: false });
    const sim = guarding();
    run(sim, ticks(0.2));
    const jumps = collect(sim, "Jumped");
    sim.step(input({ jump: true, moveX: 1 }));
    expect([dodging(sim.player()!), jumps.length]).toEqual([false, 1]);
  });

  it(`waits ${DODGE_COOLDOWN} s from one dodge's start to the next`, () => {
    const again = (after: number): boolean => {
      const sim = guarding();
      press(sim, 1);
      run(sim, ticks(after) - 1, input({ aim: true }));
      return press(sim, -1).dodged;
    };
    expect(again(DODGE_COOLDOWN - 0.05)).toBe(false);
    expect(again(DODGE_COOLDOWN + 0.05)).toBe(true);
  });

  it(`blows miss her for ${DODGE_IFRAMES} s from its start, and hurt her after`, () => {
    const dodgeAt = (t: number) => ({ dodge: { t, dir: { x: 1, z: 0 }, cooldown: 1 } }) as unknown as Entity;
    expect(dodgeEvades(dodgeAt(DODGE_IFRAMES - 0.01))).toBe(true);
    expect(dodgeEvades(dodgeAt(DODGE_IFRAMES + 0.01))).toBe(false);
    const hurtAt = (t: number): number => {
      const sim = guarding();
      const p = sim.player()!;
      const e = gangerEntity(4000, { key: "b", position: { ...p.position, z: p.position.z + 1.1 }, yaw: Math.PI }, null, 10_000, p.chunk ?? "", undefined, "hebi_thug");
      e.ai!.alerted = true;
      sim.world.add(e);
      const hits = collect<Hit>(sim, "DamageDealt");
      const at = { ...p.position };
      for (let i = 0; i < ticks(3); i++) {
        p.dodge = { t, dir: { x: 1, z: 0 }, cooldown: 1 };
        p.position = { ...at };
        sim.step();
      }
      return hits.filter((h) => h.targetId === p.id && h.sourceId === e.id).length;
    };
    expect(hurtAt(DODGE_IFRAMES - 2 * SIM_DT)).toBe(0);
    expect(hurtAt(DODGE_IFRAMES)).toBeGreaterThan(0);
  });

  it("stops at a wall on its side", () => {
    const sim = guarding();
    const p = sim.player()!;
    const x = p.position.x + 0.6;
    const y = p.position.y;
    const c = { x: x + 0.1, y, z: p.position.z };
    sim.world.add({ id: 7001, position: c, prevPosition: { ...c }, yaw: 0, prevYaw: 0, pitch: 0, chunk: p.chunk ?? "", view: { kind: "block", size: { x: 0.2, y: 2.6, z: 4 }, material: "metal" }, solid: { min: { x, y, z: c.z - 2 }, max: { x: x + 0.2, y: y + 2.6, z: c.z + 2 } } });
    expect(press(sim, 1).dodged).toBe(true);
    run(sim, ticks(0.6), input({ aim: true }));
    expect(p.position.x + p.body!.radius).toBeLessThanOrEqual(x + 0.01);
  });
});

const roundTrip = (s: SaveSnapshot): SaveSnapshot => JSON.parse(JSON.stringify(s)) as SaveSnapshot;
const hash = (sim: Simulation) => stateHash(sim.snapshot(null, "t", ""));
/** Both games step `frame` for `steps`; the first step on which they differ, or null. */
const diverges = (a: Simulation, b: Simulation, steps: number, frame = input()): number | null => {
  for (let i = 1; i <= steps; i++) {
    a.step(frame);
    b.step(frame);
    if (hash(a) !== hash(b)) return i;
  }
  return null;
};
const loadOf = (sim: Simulation) => Simulation.fromSnapshot(roundTrip(sim.snapshot(null, "t", "")));

describe("saved mid-move (ADR-0125 4b1, v69)", () => {
  it("a load mid-dodge goes on as the saved game", () => {
    const sim = guarding();
    press(sim, 1);
    run(sim, 5, input({ aim: true }));
    const loaded = loadOf(sim);
    expect(loaded.player()!.dodge).toEqual(sim.player()!.dodge);
    expect(diverges(sim, loaded, ticks(1), input({ aim: true }))).toBeNull();
  });

  it("a load mid-kick, and in the hold before the heavy blow, goes on as the saved game", () => {
    const sim = guarding();
    run(sim, ticks(1), input({ moveZ: 1, sprint: true }));
    sim.step(input({ moveZ: 1, sprint: true, fire: true }));
    expect(sim.player()!.melee!.move).toBe("kick");
    const kick = loadOf(sim);
    expect(kick.player()!.melee!.move).toBe("kick");
    expect(diverges(sim, kick, ticks(1))).toBeNull();
    run(sim, ticks(0.2), input({ fire: true }));
    const hold = loadOf(sim);
    expect(hold.player()!.melee!.hold).toBeGreaterThan(0);
    expect(diverges(sim, hold, ticks(1.5), input({ fire: true }))).toBeNull();
  });
});
