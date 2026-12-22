import { describe, expect, it } from "vitest";
import { CAPSULE_SITE, capsuleFloorOfGround } from "../src/content/capsule-room";

/*
 * The capsule room's floor taken off the map's heights, kept as a number of the plan (ADR-0115 B3b3b2c, as Alchemia's
 * levels in `alchemia-levels.test.ts`): read at the import of the room's walls, door and interior, it would read the map's
 * heights under the cut. The plan's number is the map's: a change of the heights under it fails here, and the number is
 * changed with it.
 */
describe("the capsule room's floor as a number of the plan, equal to the map's heights (ADR-0115 B3b3b2c)", () => {
  it("keeps the floor 2 cm over the highest ground of the cut, to the bit", () => {
    expect(CAPSULE_SITE.floor).toBe(capsuleFloorOfGround());
  });
});
