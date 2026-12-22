import { describe, expect, it } from "vitest";
import type { Vec3 } from "@seki/core";
import { type Entity, SIM_HZ, Simulation, W3_CORE_BLIND_SPOT, ground, makePrism, w3 } from "../src";
import { FAR, FLEE_FAR_WINDOW, FLEE_MAP_WINDOW, FLEE_WINDOW, distOf, memoOf, passable } from "../src/systems/ai/nav-field";
import { STEPS, cellCentre } from "../src/systems/ai/nav-raster";
import { detourStep, fleeDetourStep, planDetour, startOf, straightWalk } from "../src/systems/ai/steering";
import { teleportPlayer } from "./helpers";

/**
 * Round 2 of G-928: runners whose way round leaves the flee window (40 m) keep the near window's
 * way. With the flee window alone a runner by the Bystrzyca's fence stood 4.5 s or swung on the
 * spot instead of running 16 m round it, and one by the west wall of W-3's hall stood 3.7 s
 * instead of running 13 m along it (the hunter's grid of 17.11, against main). A civilian alone,
 * set running from a danger 5 m behind it along one of eight headings, for 5 s: each run here is
 * the run of main (41e715f), which by the hall's wall swings on the spot at (2519, 396) but does
 * not stand there.
 *
 * Since the escape down the safety map is the game's (ADR-0113, variant C), a runner by the
 * hall's wall whose only way out leads past the danger runs along the wall to the end of the road
 * and cowers there (the user's decision of 1.12 and 2.12), never a step towards the danger.
 */

interface Run {
  readonly gone: number;
  /** The longest it stood (s), under 0.3 m/s. */
  readonly stood: number;
  /** Turns of its heading by more than 0.4 rad from one step to the next while it moved. */
  readonly swings: number;
  /** Steps it ran towards the danger (its velocity against the way away). */
  readonly towards: number;
  /** Where it stood half a second and more. */
  readonly stands: readonly Vec3[];
  readonly danger: Vec3;
}

const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

const runFrom = (sim: Simulation, c: Entity, from: Vec3, k: number): Run => {
  const h = (k * Math.PI) / 4;
  c.position = { ...from };
  c.prevPosition = { ...from };
  c.velocity = { x: 0, y: 0, z: 0 };
  c.yaw = h;
  const danger = { x: from.x - Math.sin(h) * 5, y: from.y, z: from.z - Math.cos(h) * 5 };
  c.civilian!.crowd = { state: "fleeing", timer: 8, from: danger, call: null, scared: 0 };
  let [still, stood, swings, towards] = [0, 0, 0, 0];
  let last: number | null = null;
  const stands: Vec3[] = [];
  for (let i = 0; i < 5 * SIM_HZ; i++) {
    const prev = c.position;
    sim.step();
    const d = Math.hypot(c.position.x - prev.x, c.position.z - prev.z) * SIM_HZ;
    still = d < 0.3 ? still + 1 : 0;
    stood = Math.max(stood, still);
    if (still === SIM_HZ / 2) stands.push({ ...c.position });
    const v = c.velocity!;
    if (Math.hypot(v.x, v.z) >= 0.05 && v.x * (c.position.x - danger.x) + v.z * (c.position.z - danger.z) < 0) towards++;
    if (d >= 0.05) {
      if (last !== null && turn(c.yaw, last) > 0.4) swings++;
      last = c.yaw;
    }
  }
  return { gone: Math.hypot(c.position.x - from.x, c.position.z - from.z), stood: stood / SIM_HZ, swings, towards, stands, danger };
};

/**
 * How much farther from `danger` by the walk (m) a body at `at` gets on its side of it: over the
 * cells open to it from there, no more than a quarter metre behind the line through its cell square
 * to the way away (ADR-0113's half-plane, as `flee-descent.ts` draws it). Little at the end of the
 * road, where the only way on leads back past the danger; from where the runners of W-3's hall set
 * off, 4.25-7 m.
 */
const gainOnward = (sim: Simulation, at: Vec3, danger: Vec3): number => {
  const detour = planDetour(sim.world, at, danger, [], FLEE_MAP_WINDOW);
  if (!detour) throw new Error("no field round the danger");
  const { field } = detour;
  const r = field.raster;
  const start = startOf(field, at);
  const d = Math.hypot(at.x - danger.x, at.z - danger.z);
  const [ux, uz] = [(at.x - danger.x) / d, (at.z - danger.z) / d];
  const o = cellCentre(r, start, 0);
  const side = (n: number): boolean => {
    const p = cellCentre(r, n, 0);
    return (p.x - o.x) * ux + (p.z - o.z) * uz >= -0.25;
  };
  const seen = new Set([start]);
  const open = [start];
  let most = distOf(field, start);
  while (open.length > 0) {
    const cell = open.pop()!;
    for (const [dx, dz] of STEPS) {
      const n = passable(r, cell, dx, dz, true);
      if (n < 0 || seen.has(n) || !side(n) || distOf(field, n) >= FAR) continue;
      seen.add(n);
      open.push(n);
      most = Math.max(most, distOf(field, n));
    }
  }
  // The field's units: a straight step of a half-metre cell is 2.
  return (most - distOf(field, start)) / 4;
};

/** A world with one civilian left in it, the rest of them taken out. */
const alone = (sim: Simulation, pick: (e: Entity) => boolean): Entity => {
  const c = [...sim.world].find((e) => e.civilian && pick(e));
  if (!c) throw new Error("no civilian");
  for (const e of [...sim.world]) if (e.civilian && e !== c) sim.world.remove(e);
  return c;
};

describe("runners round a way out of the flee window (G-928, round 2)", () => {
  it("by the Bystrzyca's fence they run 10 m and more round it, as in the near window, not stand or swing", () => {
    const sim = Simulation.create({ seed: 3, crowd: "low" });
    teleportPlayer(sim, ground(2382, 485), 0);
    for (let i = 0; i < 3 * SIM_HZ; i++) sim.step();
    const c = alone(sim, (e) => !e.vehicle);
    for (const [x, z, k] of [
      [2322, 437, 0],
      [2362, 449, 2],
      [2346, 445, 4],
      [2334, 437, 0],
    ] as const) {
      const run = runFrom(sim, c, ground(x, z), k);
      expect.soft({ at: [x, z, k], far: run.gone >= 10, stood: run.stood <= 2, swings: run.swings < 5 }, JSON.stringify(run)).toEqual({ at: [x, z, k], far: true, stood: true, swings: true });
    }
  });

  it("by the Bystrzyca's fence with a tree 2.5 m off it, the runner pressed to the fence runs on, not swing (G-928 round 3)", () => {
    // The tree of the crowns' rule (T-354) at (2366.5, 459.5), a trunk 0.7 m round as the plan's:
    // the runner closes on the fence at 0.24 rad past it and grazed its posts 8 times in 5 s.
    const sim = Simulation.create({ seed: 3, crowd: "low" });
    teleportPlayer(sim, ground(2382, 485), 0);
    for (let i = 0; i < 3 * SIM_HZ; i++) sim.step();
    // The crowns' rule moved the tree at (2368.5, 464.5) away: its place is clear on the branch.
    for (const e of [...sim.world.with("solid")]) if (Math.hypot(e.position!.x - 2368.5, e.position!.z - 464.5) < 0.3) sim.world.remove(e);
    const at = ground(2366.5, 459.5);
    const ring = Array.from({ length: 8 }, (_, i) => ({ x: at.x + 0.7 * Math.cos(((i + 0.5) * Math.PI) / 4), z: at.z + 0.7 * Math.sin(((i + 0.5) * Math.PI) / 4) }));
    const trunk = makePrism(ring, at.y - 0.3, at.y + 3);
    sim.world.add({ id: 9300, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, chunk: sim.player()!.chunk ?? "", seeThrough: true, solid: trunk.box, prisms: [trunk] });
    const c = alone(sim, (e) => !e.vehicle);
    const run = runFrom(sim, c, ground(2362, 449), 2);
    expect({ far: run.gone >= 10, stood: run.stood <= 2, swings: run.swings < 5 }, JSON.stringify(run)).toEqual({ far: true, stood: true, swings: true });
  });

  it("by the west wall of W-3's hall they run on, or along the wall to the end of the road and stand only there (ADR-0113)", () => {
    const sim = Simulation.create({ seed: 3 });
    teleportPlayer(sim, W3_CORE_BLIND_SPOT, 0);
    sim.step();
    sim.enqueue({ type: "accept-contract", kind: "sabotage" });
    sim.step();
    for (let i = 0; i < 2 * SIM_HZ; i++) sim.step();
    const c = alone(sim, (e) => !!e.staff);
    // Without the sabotage's Tessen (the guards, the manager and the observer, 10-35 m off): the runner is the subject, its
    // pose at every step the same with them and without, and their minds and steps were an eighth of this test's time.
    for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
    // Out of the hall's corner the way on is open: 10 m and more, no stand.
    const out = runFrom(sim, c, w3(2519, 0, 396), 5);
    expect({ far: out.gone >= 10, stood: out.stood <= 2 }, JSON.stringify(out)).toEqual({ far: true, stood: true });
    // The only way out past the danger (the end of a corridor, a room's corner): 4 m and more along
    // the wall, never towards the danger, and a stand only where its side has no way on (the stage 2
    // verifier's count: 2-3 cells, at most 0.5 m farther). With the probes it swung on the spot, 204
    // and 246 times, 146-183 steps towards the danger; with stage 1's map it stood at once.
    for (const [x, z, k] of [
      [2519, 396, 6],
      [2519, 396, 7],
      [2519, 436, 0],
    ] as const) {
      const run = runFrom(sim, c, w3(x, 0, z), k);
      const ends = run.stands.map((p) => gainOnward(sim, p, run.danger) <= 0.5);
      expect
        .soft({ at: [x, z, k], along: run.gone >= 4, towards: run.towards, swings: run.swings < 5, ends }, JSON.stringify({ ...run, gains: run.stands.map((p) => gainOnward(sim, p, run.danger)) }))
        .toEqual({ at: [x, z, k], along: true, towards: 0, swings: true, ends: ends.map(() => true) });
    }
  });

  // The near window's way, from its cells with the fields grown as far as asked (`flee-lazy-field`): a whole field for each goal took 20 s.
  it("take the near window's way round wherever their way is blocked by the fence", () => {
    const sim = Simulation.create({ seed: 3 });
    teleportPlayer(sim, ground(2342, 443), 0);
    for (let i = 0; i < 10; i++) sim.step();
    const flee = memoOf(sim.world, FLEE_WINDOW).built;
    let [blocked, round, own] = [0, 0, 0];
    for (let x = 2322; x <= 2362; x += 4) {
      for (let z = 437; z <= 449; z += 4) {
        for (let k = 0; k < 8; k++) {
          const from = ground(x, z);
          const h = (k * Math.PI) / 4;
          const goal = { x: from.x + 6 * Math.sin(h), y: from.y, z: from.z + 6 * Math.cos(h) };
          if (straightWalk(sim.world, from, goal)) continue;
          blocked++;
          const near = detourStep(sim.world, from, goal, FLEE_FAR_WINDOW);
          if (near && near.x !== goal.x) round++;
          const fields = flee.fields;
          expect(fleeDetourStep(sim.world, from, goal), `${x}, ${z}, ${k}`).toEqual(near);
          if (flee.fields > fields) own++;
        }
      }
    }
    expect(blocked).toBeGreaterThan(100);
    // Most of them round something, most of them from the flee window's own field.
    expect(round).toBeGreaterThan(blocked / 2);
    expect(own).toBeGreaterThan(blocked / 2);
  });
});
