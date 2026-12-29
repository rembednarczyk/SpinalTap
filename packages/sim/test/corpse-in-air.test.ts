import { describe, expect, it } from "vitest";
import type { SaveSnapshot, Vec3 } from "@seki/core";
import { Simulation, type Entity } from "../src";
import { besideHer, corpse, gangerAt, plac } from "./corpse-scenes";
import { alleySim, byKey, run, teleportPlayer } from "./helpers";

/*
 * G-2195: one killed in the air. Its body falls to the first floor under it and lies there, after a load too; what goes by
 * the place of its death goes with it: the loot in it, and the weapon that falls from its hand beside it.
 */

const ID = 4600;
const KEY = `corpse-${ID}`;
/** The scene's bench, roof or footbridge, 4 m across: its underside and its top over her level. */
type Slab = readonly [under: number, top: number];

/** A ganger killed `high` over her level, `slabs` under him; one step after the death. */
const killedAt = (high: number, slabs: readonly Slab[] = []): { sim: Simulation; at: Vec3 } => {
  const sim = plac();
  sim.step();
  const at = besideHer(sim, 3, 3);
  slabs.forEach(([under, top], i) =>
    sim.world.add({ id: ID + 1 + i, position: { ...at }, solid: { min: { x: at.x - 2, y: at.y + under, z: at.z - 2 }, max: { x: at.x + 2, y: at.y + top, z: at.z + 2 } } } as Entity),
  );
  const g = gangerAt(sim, ID, { ...at, y: at.y + high });
  g.lastHitBy = sim.player()!.id;
  g.lastHitCause = "shot";
  g.health = { current: 0, max: 50 };
  sim.step();
  expect(corpse(sim, ID)!.downed.dead).toBe(true);
  return { sim, at };
};
const heightOf = (sim: Simulation): number => corpse(sim, ID)!.position.y;
const container = (sim: Simulation, key: string) => sim.domain.loot.containers.find((c) => c.key === `${key}:${KEY}`)!;
/** The street under him, by one who stands there. */
const street = ((): number => {
  const { sim } = killedAt(0);
  run(sim, 5);
  return heightOf(sim) - besideHer(sim, 3, 3).y;
})();

describe("killed in the air (G-2195)", () => {
  it.each([
    ["the street", 3, [], null],
    ["a roof", 5, [[0, 2]], 2],
    ["a footbridge, not the street under it", 6, [[2.6, 3]], 3],
    ["the floor under him, not the one over him", 2, [[0, 0.8], [5, 5.2]], 0.8],
  ] as const)("the body comes down on %s and stays there, its loot in it and its weapon beside it", (_, high, slabs, floor) => {
    const { sim, at } = killedAt(high, slabs);
    const rests = at.y + (floor ?? street);
    expect(heightOf(sim)).toBeGreaterThan(rests + 1);
    run(sim, 90);
    expect(heightOf(sim)).toBeCloseTo(rests, 6);
    // Its loot is where it lies, for the bag it leaves when it is cleared away.
    expect(Math.abs(container(sim, "loot").position.y - rests)).toBeLessThan(0.1);
    // The ground slopes a little from the body to the weapon 0.6 m off.
    expect(Math.abs(container(sim, "weapon").position.y - rests)).toBeLessThan(0.1);
    run(sim, 30);
    expect(heightOf(sim)).toBeCloseTo(rests, 6);
  });

  it("saved as it falls, it falls on after the load, to the same floor", () => {
    const sim = alleySim({ seed: 21 });
    sim.step();
    const guard = byKey(sim, "guard")!;
    const floor = guard.position.y;
    teleportPlayer(sim, { ...guard.position, z: guard.position.z - 5 }, 0);
    guard.position = { ...guard.position, y: floor + 5 };
    guard.health = { current: 0, max: guard.health!.max };
    run(sim, 10);
    const loaded = Simulation.fromSnapshot(JSON.parse(JSON.stringify(sim.snapshot(null, "t", ""))) as SaveSnapshot);
    const height = (): number => byKey(loaded, "guard")!.position.y;
    expect(height()).toBeGreaterThan(floor + 3);
    run(loaded, 90);
    expect(height()).toBeCloseTo(floor, 6);
    expect(Math.abs(loaded.domain.loot.containers.find((c) => c.key === "loot:guard")!.position.y - floor)).toBeLessThan(0.1);
  });

  it("cleared away it leaves its bag on the ground, not in the air", () => {
    const { sim, at } = killedAt(4);
    run(sim, 90);
    sim.world.remove(corpse(sim, ID)!);
    run(sim, 2);
    const bag = sim.world.with("lootBag").entities.find((e) => e.lootBag.key === `loot:${KEY}`)!;
    expect(Math.abs(bag.position.y - (at.y + street))).toBeLessThan(0.1);
  });
});
