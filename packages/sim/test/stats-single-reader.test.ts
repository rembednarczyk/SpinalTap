import { describe, expect, it } from "vitest";
import * as sim from "../src";

/*
 * One reader of the player's stats (G-380): `playerStatsOf`, with the worn garments, the buffs, the
 * progression and the cyberware pool (stage 3c). The old `statsFor` derived them from the whole
 * loadout, implants over the pool included, and nothing read it: a trap for the next caller.
 */
describe("the player's stats have one reader (G-380)", () => {
  it("exports playerStatsOf and no statsFor", () => {
    expect(typeof sim.playerStatsOf).toBe("function");
    expect(Object.keys(sim)).not.toContain("statsFor");
  });
});
