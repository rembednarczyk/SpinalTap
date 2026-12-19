import { describe, expect, it } from "vitest";
import { STEP, streamHidden, waterUnderGrass } from "./water-under-grass";

/** Water of the map under the import's grass (T-295), on a small world. */
const rect = (x0: number, z0: number, x1: number, z1: number) => [
  { x: x0, z: z0 },
  { x: x1, z: z0 },
  { x: x1, z: z1 },
  { x: x0, z: z1 },
];
const chunks = [{ minX: 0, maxX: 100, minZ: 0, maxZ: 100 }];

describe("water-under-grass (T-295)", () => {
  it("counts the water a lawn covers, a sample a quarter of a square metre, on the chunks only", () => {
    // A river 10 x 40 m; a lawn over 10 x 4 m of it, another over 10 x 2 m past the chunk's edge.
    const found = waterUnderGrass({ water: [rect(10, -10, 20, 30)], grass: [rect(5, 10, 25, 14), rect(5, -6, 25, -4)], chunks });
    expect(found.length * STEP * STEP).toBe(40);
    expect(found[0]!.what).toMatch(/^water under grass /);
  });

  it("finds nothing where the water is drawn as water or the lawn lies on the bank", () => {
    expect(waterUnderGrass({ water: [rect(10, 10, 20, 30)], grass: [rect(20, 10, 30, 30)], chunks })).toEqual([]);
    expect(waterUnderGrass({ water: [rect(10, 10, 20, 30)], grass: [], chunks })).toEqual([]);
  });
});

describe("stream-hidden (G-1506)", () => {
  it("counts a metre of a stream's line under a lawn, on the chunks only, and nothing where it runs as water", () => {
    // A stream 60 m along z = 20 (on the chunk 0..100): a lawn over 10 m of it; another lawn past the chunk's edge, over 5 m.
    const streams = [{ id: 7, line: [{ x: -20, z: 20 }, { x: 60, z: 20 }] }];
    const found = streamHidden({ streams, grass: [rect(30, 10, 40, 30), rect(-15, 10, -10, 30)], chunks });
    expect(found).toHaveLength(10);
    expect(found[0]!.what).toMatch(/^stream w7 under grass 30\.50,20\.00/);
    expect(streamHidden({ streams, grass: [rect(30, 21, 40, 30)], chunks })).toEqual([]);
  });
});
