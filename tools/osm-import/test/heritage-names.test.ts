import { describe, expect, it } from "vitest";
import { LUBLIN_CHUNKS } from "../../../packages/sim/src/content/lublin";

/** A listed building (`heritage`) keeps its OSM name though its use is a plain one (T-390): the Capuchins' friary, the State Archive. */
describe("listed buildings' names (T-390)", () => {
  it("keeps the names of the Capuchins' friary and the State Archive", () => {
    const by = new Map(LUBLIN_CHUNKS.flatMap((c) => c.buildings).map((b) => [b.id, b.name]));
    expect(by.get("r5420680")).toBe("Klasztor zakonu Kapucynów");
    expect(by.get("r5420359")).toBe("Archiwum Państwowe w Lublinie");
  });
});
