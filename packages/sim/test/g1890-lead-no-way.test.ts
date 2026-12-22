import { describe, expect, it } from "vitest";
import type { Vec3 } from "@seki/core";
import { GIVE_UP, SIM_HZ, W3_ROOF, type Entity, type Simulation, gangerEntity, w3 } from "../src";
import { giveLead } from "../src/systems/ai/ganger-perception";
import { hash, reload, taken } from "./contract-save-helpers";
import { byKey, teleportPlayer } from "./helpers";
import { offset, quietStreet } from "./takedown-scenes";

/*
 * G-1890: an unalerted guard with a lead it has no way to does not keep it for good: after `GIVE_UP`
 * seconds of getting nowhere it looks around where it stands and goes back to its post. The time on
 * a way there does not count, however long it is.
 */

/** A wall of the floor's height between two corners. */
const wall = (sim: Simulation, id: number, x0: number, z0: number, x1: number, z1: number): void => {
  const { y } = sim.player()!.position;
  const at = { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2 };
  sim.world.add({ id, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, solid: { min: { x: x0, y: y - 3, z: z0 }, max: { x: x1, y: y + 4, z: z1 } } });
};

/** `at` walled in on all sides, 3 m off. */
const wallIn = (sim: Simulation, { x, z }: Vec3): void => {
  wall(sim, 9001, x - 3.2, z - 3.2, x + 3.2, z - 3);
  wall(sim, 9002, x - 3.2, z + 3, x + 3.2, z + 3.2);
  wall(sim, 9003, x - 3.2, z - 3, x - 3, z + 3);
  wall(sim, 9004, x + 3, z - 3, x + 3.2, z + 3);
};

const guard = (sim: Simulation, at: Vec3): Entity => sim.world.add(gangerEntity(4000, { key: "guard", position: at, yaw: 0 }, null, 80, sim.player()!.chunk ?? "", undefined, "hebi_ganger"));
const flat = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Steps until `done`, at most `seconds`: the seconds it took, or Infinity. */
const until = (sim: Simulation, seconds: number, done: () => boolean): number => {
  for (let i = 1; i <= seconds * SIM_HZ; i++) {
    sim.step();
    if (done()) return i / SIM_HZ;
  }
  return Infinity;
};

describe("G-1890: a lead with no way to it", () => {
  it("walled in: given up after GIVE_UP seconds, a look around, and back to its post for good", () => {
    const sim = quietStreet(7);
    const lead = { ...sim.player()!.position };
    wallIn(sim, lead);
    const post = offset(sim, 0, 6);
    const g = guard(sim, post);
    teleportPlayer(sim, offset(sim, 0, -90), 0);
    giveLead(g, lead);
    const searching = until(sim, 25, () => (g.ai!.search ?? 0) > 0);
    expect(searching).toBeGreaterThan(19.9);
    expect(searching).toBeLessThan(22);
    const over = until(sim, 8, () => !g.ai!.lastKnown);
    expect(over).toBeCloseTo(6, 1);
    expect(until(sim, 5, () => !!g.ai!.lastKnown)).toBe(Infinity);
    expect(flat(g.position, post)).toBeLessThan(0.5);
    // A fresh lead there starts its time anew.
    giveLead(g, lead);
    expect(until(sim, 5, () => (g.ai!.search ?? 0) > 0)).toBe(Infinity);
  }, 10_000);

  it("the way back to its post for want of a way counts, 30 m of it", () => {
    const sim = quietStreet(7);
    const lead = { ...sim.player()!.position };
    wallIn(sim, lead);
    const g = guard(sim, offset(sim, 0, 36));
    g.position = offset(sim, 0, 6);
    teleportPlayer(sim, offset(sim, 0, -90), 0);
    giveLead(g, lead);
    expect(until(sim, 25, () => (g.ai!.search ?? 0) > 0)).toBeLessThan(22);
  }, 10_000);

  it("legs that carry it nowhere (paralysed by a hack, the way free) count, once it notices it is stuck", () => {
    const sim = quietStreet(7);
    const g = guard(sim, offset(sim, 0, 6));
    g.hackFx = { pinged: 0, blind: 0, crippled: 100 };
    teleportPlayer(sim, offset(sim, 0, -90), 0);
    giveLead(g, offset(sim, 0, 120));
    until(sim, 1, () => false);
    g.ai!.search = 2 - GIVE_UP;
    expect(until(sim, 10, () => (g.ai!.search ?? 0) > 0)).toBeLessThan(10);
  }, 10_000);

  it("a gunner after a lead on W-3's roof, standing where it could shoot at it, stands there no longer than GIVE_UP seconds", () => {
    const { sim } = taken(77, 2, w3(2530, 0, 394), "infiltrate");
    for (const e of [...sim.world.with("ai")]) sim.world.remove(e);
    const at = w3(2492, 0, 428);
    const g = sim.world.add(gangerEntity(9301, { key: "gunner", position: at, yaw: 0 }, null, 80, sim.streamer.chunkIdAt(at), undefined, "tessen_guard"));
    giveLead(g, w3(2515, W3_ROOF, 440));
    const still = (): boolean => Math.hypot(g.velocity!.x, g.velocity!.z) < 1e-6;
    expect(until(sim, 10, still)).toBeGreaterThan(2);
    const stood = { ...g.position };
    expect(until(sim, 25, () => (g.ai!.search ?? 0) > 0)).toBeLessThan(22);
    expect(flat(g.position, stood)).toBeLessThan(0.1);
  }, 10_000);

  it("a long way round: it walks it for more than GIVE_UP seconds, and looks around there", () => {
    const sim = quietStreet(7);
    const g = guard(sim, offset(sim, 0, 6));
    // Across the straight way, 70 m wide.
    const w = offset(sim, 0, 28);
    wall(sim, 9001, w.x - 35, w.z, w.x + 35, w.z + 0.2);
    const lead = offset(sim, 0, 50);
    teleportPlayer(sim, offset(sim, 0, -90), 0);
    giveLead(g, lead);
    const took = until(sim, 60, () => (g.ai!.search ?? 0) > 0);
    expect(took).toBeGreaterThan(GIVE_UP + 5);
    expect(took).toBeLessThan(60);
    expect(flat(g.position, lead)).toBeLessThan(1.5);
    expect(flat(g.position, lead)).toBeGreaterThan(1.3);
  }, 10_000);

  it("alerted while it waits: it goes after her as a guard that has just lost her, not one about to give up", () => {
    const sim = quietStreet(7);
    const lead = { ...sim.player()!.position };
    wallIn(sim, lead);
    const g = guard(sim, offset(sim, 0, 6));
    teleportPlayer(sim, offset(sim, 0, -90), 0);
    giveLead(g, lead);
    until(sim, GIVE_UP - 5, () => false);
    // A hit, a shot: the alarm, with her out of its sight.
    g.ai!.alerted = true;
    sim.step();
    expect(g.ai!.search).toBe(0);
    expect(g.ai!.lost ?? 0).toBeLessThan(0.1);
    expect(flat(g.ai!.lastKnown!, sim.player()!.position)).toBeLessThan(0.1);
  }, 10_000);

  it("W-3's guard after a noise on a roof no stairs lead to: a save made meanwhile gives it up on the same step", () => {
    const { sim, c } = taken(77, 2, w3(2530, 0, 394), "infiltrate");
    const guardOf = (s: Simulation): Entity => byKey(s, `${c.id}-g0`)!;
    const { position } = guardOf(sim);
    giveLead(guardOf(sim), { ...position, x: position.x + 6, y: position.y + 40 });
    // At its post with no way there, all but 2 s of its time gone.
    until(sim, 1, () => false);
    guardOf(sim).ai!.search = 2 - GIVE_UP;
    until(sim, 0.5, () => false);
    const loaded = reload(sim);
    const [a, b] = [sim, loaded].map((s) => until(s, 10, () => (guardOf(s).ai!.search ?? 0) > 0));
    expect(a).toBeLessThan(10);
    expect(b).toBe(a);
    expect(hash(loaded)).toBe(hash(sim));
  }, 10_000);
});
