import { describe, expect, it } from "vitest";
import { LUBLIN_CHUNKS } from "../../../packages/sim/src/content/lublin/index.ts";
import { chainSegments } from "../../../packages/sim/src/content/lublin/furniture.ts";
import { WORLD_STREET_PROPS } from "../../../packages/sim/src/content/street-props.ts";
import { type WalkLeg, crossesWalk } from "../src/props-rows.ts";

/**
 * No bollard chain hangs across a footway (G-1034): since #1227's chains have solids, a chain across
 * the map's walk stopped a body where the map leads it on (the footbridge's east end by the metro,
 * the deptak's paths, where a fleeing passer-by dithered at a new chain, G-326).
 */
describe("bollard chains and the footways (G-1034)", () => {
  it("tells a footway across a chain from one along it", () => {
    const chain = { from: { x: 0, z: 0 }, to: { x: 3, z: 0 } };
    const leg = (a: [number, number], b: [number, number]): WalkLeg => ({ a: { x: a[0], z: a[1] }, b: { x: b[0], z: b[1] } });
    expect(crossesWalk(chain.from, chain.to, leg([1.5, -2], [1.5, 2]))).toBe(true);
    expect(crossesWalk(chain.from, chain.to, leg([0, -2], [3, 2]))).toBe(true);
    // Along the row (under 30°) or past its end: none.
    expect(crossesWalk(chain.from, chain.to, leg([-1, -0.5], [4, 0.5]))).toBe(false);
    expect(crossesWalk(chain.from, chain.to, leg([4, -2], [4, 2]))).toBe(false);
  });

  it("hangs no chain of the city's rows across a footway", () => {
    const legs: WalkLeg[] = LUBLIN_CHUNKS.flatMap((c) =>
      (c.footWays ?? []).flatMap((w) => w.line.slice(0, -2).flatMap((_, i) => (i % 2 === 0 ? [{ a: { x: w.line[i]!, z: w.line[i + 1]! }, b: { x: w.line[i + 2]!, z: w.line[i + 3]! } }] : []))),
    );
    expect(legs.length).toBeGreaterThan(1000);
    const chains = Object.values(WORLD_STREET_PROPS)
      .flat()
      .flatMap((i) => (i.prop === "bollard" ? chainSegments(i) : []));
    expect(chains.length).toBeGreaterThan(1000);
    const across = chains.filter(({ from, to }) => legs.some((w) => crossesWalk(from, to, w))).map(({ from }) => `${from.x.toFixed(1)},${from.z.toFixed(1)}`);
    expect(across).toEqual([]);
  });
});
