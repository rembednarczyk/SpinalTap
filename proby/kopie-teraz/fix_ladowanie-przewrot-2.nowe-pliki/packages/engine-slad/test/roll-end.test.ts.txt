import type { EntityId, Transform } from "@seki/core";
import { expect, it } from "vitest";
import { STAND, fingerStage } from "./finger-measure";

/* The views hand the simulation's dodge roll (`Transform.moves.roll`, ADR-0126) to the rig, and take it off once she is up (a note of #2028's review). */
it("a figure rolls as long as its transform does, and no longer", () => {
  const { views, scene } = fingerStage(() => 1 as EntityId, {});
  const id = 1 as EntityId;
  views.spawn(id, { kind: "heroine" }, STAND);
  const at = (moves: Pick<Transform, "moves">): number | null => {
    views.move(id, { ...STAND, ...moves });
    views.update(1 / 30);
    return views.rigOf(id)!.roll;
  };
  expect(at({})).toBeNull();
  expect(at({ moves: { roll: 0.2 } })).toBe(0.2);
  expect(at({ moves: { roll: 0.5 } })).toBe(0.5);
  expect(at({})).toBeNull();
  scene.getEngine().dispose();
});
