import { describe, expect, it } from "vitest";
import { LUBLIN_CHUNKS } from "../../../packages/sim/src/content/lublin";

/**
 * A mural's or a plaque's name on the building it is painted on or fixed to (G-065, T-027): the
 * point (`tourism=artwork`, `historic=memorial`) marks the work, not the house, so the house keeps
 * no name from it.
 */
const NAMED_BY_ARTWORK = ["w73833875", "w1306000299", "w73833890", "w444375213"];

describe("buildings named by a mural or a plaque (G-065)", () => {
  it("keep no name from the work on their walls", () => {
    const buildings = LUBLIN_CHUNKS.flatMap((c) => c.buildings).filter((b) => NAMED_BY_ARTWORK.includes(b.id));
    expect(buildings.map((b) => b.id).sort()).toEqual([...NAMED_BY_ARTWORK].sort());
    for (const b of buildings) expect(b.name, b.id).toBeUndefined();
  });
});
