import { describe, expect, it } from "vitest";
import type { Vec3 } from "@seki/core";
import { GIVE_UP, HANA_SPOT, LEAD_ARRIVE, SEARCH_SECONDS, SIM_HZ, STALL_KEEPERS, Simulation, type Entity, gangerEntity, ground } from "../src";
import { giveLead } from "../src/systems/ai/ganger-perception";
import { run, teleportPlayer } from "./helpers";
import { CROUCH, patrol, quietStreet, takeDown, ticks, victim, walkAway } from "./takedown-scenes";

/*
 * G-1895: a body is come to on its own floor: nobody wakes it through a ceiling, and a finder with
 * no way to it leaves it to the next one after `GIVE_UP` seconds instead of keeping it for good.
 */

/** A solid from the ground under the square up to `top` m over it. */
const block = (sim: Simulation, id: number, x0: number, z0: number, x1: number, z1: number, bottom: number, top: number): void => {
  const { y } = sim.player()!.position;
  const at = { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2 };
  sim.world.add({ id, position: at, prevPosition: at, yaw: 0, prevYaw: 0, pitch: 0, solid: { min: { x: x0, y: y + bottom, z: z0 }, max: { x: x1, y: y + top, z: z1 } } });
};
/** Low enough to look over, too high to step on: a pen 3 m round `at`. */
const pen = (sim: Simulation, { x, z }: Vec3): void => {
  block(sim, 9001, x - 3.2, z - 3.2, x + 3.2, z - 3, -3, 0.7);
  block(sim, 9002, x - 3.2, z + 3, x + 3.2, z + 3.2, -3, 0.7);
  block(sim, 9003, x - 3.2, z - 3, x - 3, z + 3, -3, 0.7);
  block(sim, 9004, x + 3, z - 3, x + 3.2, z + 3, -3, 0.7);
};

/** A guard knocked out on the square, she gone, nobody about but whom the test puts there. */
const lying = (): { sim: Simulation; body: Entity } => {
  const sim = quietStreet();
  sim.streamer.passerbyIds.clear();
  const body = victim(sim);
  takeDown(sim);
  for (const c of [...sim.world.with("civilian")]) sim.world.remove(c);
  return { sim, body };
};

/** Whether a finder standing `up` m over the body's floor, 1 m aside of it, wakes it. */
const wokenFrom = (up: number): boolean => {
  const { sim, body } = lying();
  const { x, z } = body.position;
  // The platform beside the body, its edge over it: nothing on it but the finder.
  block(sim, 9001, x + 0.6, z - 1, x + 2.6, z + 1, up - 0.2, up);
  const finder = patrol(sim, 4100, { x: x + 1.2, y: body.position.y + up, z }, -Math.PI / 2);
  walkAway(sim);
  body.downed!.finder = finder.id;
  giveLead(finder, body.position);
  run(sim, ticks(5.8), CROUCH);
  expect(body.unconscious).toBe(true);
  run(sim, ticks(1), CROUCH);
  expect(finder.position.y - body.position.y).toBeCloseTo(up, 1);
  return !body.unconscious;
};

describe("G-1895: a body on another floor, or with no way to it", () => {
  it("is woken from its own floor, a step up included, not from the floor above", () => {
    expect(wokenFrom(1.4)).toBe(true);
    expect(wokenFrom(1.6)).toBe(false);
    expect(wokenFrom(4)).toBe(false);
  }, 10_000);

  it("in sight with no way to it: each guard tries once for GIVE_UP seconds, then the next one, and none starts over", () => {
    const { sim, body } = lying();
    pen(sim, body.position);
    const guards = [4100, 4101].map((id, i) => patrol(sim, id, { ...body.position, x: body.position.x + 6 + i }, -Math.PI / 2));
    walkAway(sim);
    const finders: number[] = [];
    let last: number | null = null;
    const step = (seconds: number): void => {
      for (let i = 0; i < seconds * SIM_HZ; i++) {
        sim.step(CROUCH);
        const now = body.downed!.finder;
        if (now !== null && now !== last) finders.push(now);
        last = now;
      }
    };
    step(18);
    expect(finders).toHaveLength(1);
    step(4);
    expect(finders).toHaveLength(2);
    // The second's time, then a look for her where she stood, in the pen too.
    step(2 * GIVE_UP + SEARCH_SECONDS + 2);
    expect(finders).toEqual([...new Set(finders)]);
    expect(guards.map((g) => g.ai!.lastKnown ?? null)).toEqual([null, null]);
    expect(body.downed!.finder).toBeNull();
    expect(body.unconscious).toBe(true);
  }, 10_000);

  it("a lead is come to from its own floor, a step up included, not from under it", () => {
    const comesTo = (up: number): boolean => {
      const sim = quietStreet();
      const g = patrol(sim, 4100, { ...sim.player()!.position }, 0);
      teleportPlayer(sim, { ...g.position, z: g.position.z - 90 });
      run(sim, 5);
      giveLead(g, { ...g.position, y: g.position.y + up });
      run(sim, 5);
      return (g.ai!.search ?? 0) > 0;
    };
    expect(comesTo(1.4)).toBe(true);
    expect(comesTo(1.6)).toBe(false);
    expect(comesTo(3)).toBe(false);
  }, 10_000);

  it("under a lead two floors up (Alchemia, Oyaji's on P3) a guard goes up to it, not taking the spot below for it", () => {
    const lead = STALL_KEEPERS.oyaji;
    const sim = Simulation.create({ seed: 5 });
    teleportPlayer(sim, ground(HANA_SPOT.x - 60, HANA_SPOT.z), Math.PI / 2);
    run(sim, 2);
    const at = ground(lead.x, lead.z);
    const g = sim.world.add(gangerEntity(9301, { key: "under", position: at, yaw: 0 }, null, 80, sim.streamer.chunkIdAt(at), undefined, "hebi_brawler"));
    giveLead(g, lead);
    let steps = 0;
    for (; steps < GIVE_UP * SIM_HZ && (g.ai!.search ?? 0) <= 0; steps++) sim.step();
    expect(steps).toBeGreaterThan(5 * SIM_HZ);
    expect(Math.hypot(g.position.x - lead.x, g.position.z - lead.z)).toBeLessThan(LEAD_ARRIVE);
    expect(Math.abs(g.position.y - lead.y)).toBeLessThan(0.5);
  }, 10_000);

  it("a load, which forgets the finder but keeps its lead, gives it no new time: it goes on where it was", () => {
    const { sim, body } = lying();
    pen(sim, body.position);
    const g = patrol(sim, 4100, { ...body.position, x: body.position.x + 6 }, -Math.PI / 2);
    walkAway(sim);
    run(sim, ticks(GIVE_UP - 5), CROUCH);
    expect(body.downed!.finder).toBe(g.id);
    // As `restoreDowned` puts a body back; the guard at its post, with an eye on it.
    Object.assign(body.downed!, { finder: null, wake: 0, lookedBy: [] });
    g.yaw = -Math.PI / 2;
    run(sim, ticks(3), CROUCH);
    expect(body.downed!.finder).toBe(g.id);
    run(sim, ticks(4), CROUCH);
    expect(body.downed!.finder).toBeNull();
    expect(body.downed!.lookedBy).toEqual([g.id]);
  }, 10_000);
});
