import { describe, expect, it } from "vitest";
import { groundY } from "../src/content/lublin/terrain";

/**
 * 3 Maja by the zebra w300663418 (G-1465, T-402): the NMT's trench under the carriageways, up to
 * 5 m deep where the NMPT has the street's level, filled at import (`tools/osm-import/src/corrections-nmt.ts`).
 * The game's ground there is nowhere a pit: at each point no more than `MOST` under the lower of
 * its two neighbours `NEAR` metres off, across the street (x) and along it (z).
 */
const NEAR = 5;
const MOST = 0.5;

describe("G-1465: 3 Maja's ground over the NMT's trench", () => {
  it("has no pit under the carriageways", () => {
    const pits: string[] = [];
    for (let z = 238; z <= 272; z++) {
      for (let x = -96; x <= -88; x++) {
        const y = groundY(x, z);
        const across = Math.min(groundY(x - NEAR, z), groundY(x + NEAR, z));
        const along = Math.min(groundY(x, z - NEAR), groundY(x, z + NEAR));
        const depth = Math.max(across, along) - y;
        if (depth > MOST) pits.push(`(${x}; ${z}) ${depth.toFixed(2)} m`);
      }
    }
    expect(pits).toEqual([]);
  });
});
