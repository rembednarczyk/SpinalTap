import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { standingNear } from "../src/systems/ai/flee-pursuit";
import type { Entity } from "../src/world/components";

/*
 * A runner goes round the people standing in its way (`standingNear`), but not round background
 * passers-by (ADR-0040): they are not saved, a loaded game puts them a few centimetres elsewhere, and a
 * runner going round one went another way than in the game it was saved from (save-load-crowd-panic,
 * seed 9, step 412, with the player's eyes at 1.50 m).
 */
describe("a runner's people in the way", () => {
  const body = { radius: 0.3, height: 1.8 };
  const at = (x: number, z: number) => ({ x, y: 0, z });

  it("counts a keyed figure standing near, and not a background passer-by standing there", () => {
    const world = new World<Entity>();
    world.add({ id: 1, position: at(2, 0), body } as Entity);
    world.add({
      id: 2,
      position: at(0, 2),
      body,
      passerby: { chunk: "c", index: 0, goal: at(0, 2), yaw: 0, activity: "idle", waypoint: null, repath: 0 },
    } as Entity);
    const people = standingNear(world, at(0, 0), at(-10, 0));
    expect(people.map((p) => [p.x, p.z])).toEqual([[2, 0]]);
  });
});
