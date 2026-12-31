import { type StreetPropItem, lampPierHalf } from "@seki/core";
import { describe, expect, it } from "vitest";
import { chunkReach } from "../src/content/lublin/chunk-reach";
import { lampHostIn } from "../src/content/lamp-hosts";
import type { LublinBarrierData, LublinChunkData } from "../src/content/lublin/types";

const wall = (id: string, ...line: number[]) => ({ id, kind: "wall", height: 1, line }) as unknown as LublinBarrierData;
const chunk = (...barriers: LublinBarrierData[]) => ({ id: "c", bounds: { minX: 0, maxX: 20, minZ: 0, maxZ: 20 }, barriers }) as unknown as LublinChunkData;
const lampAt = (x: number, z: number, ...walls: LublinBarrierData[]) => lampHostIn(chunkReach([chunk(...walls)]))({ prop: "lamp-candelabra", x, y: 0, z, yaw: 0, variant: 0 } as StreetPropItem);
const half = lampPierHalf("wall");

describe("a lamp on a low wall by the wall's end (G-2279)", () => {
  it("stands its pier's half in from the end, at the wall's start and at its finish, and where it is nearest farther in", () => {
    const w = wall("w", 5, 10, 12, 10);
    expect(lampAt(12.2, 10.2, w)).toEqual({ x: expect.closeTo(12 - half, 9), z: 10 });
    expect(lampAt(4.8, 10.2, w)).toEqual({ x: expect.closeTo(5 + half, 9), z: 10 });
    expect(lampAt(12 - half - 0.05, 10.2, w)).toEqual({ x: expect.closeTo(12 - half - 0.05, 9), z: 10 });
    expect(lampAt(12 - half + 0.05, 10.2, w)).toEqual({ x: expect.closeTo(12 - half, 9), z: 10 });
  });

  it("stands at the very end where the wall runs on: at a bend, at another wall and at the chunk's edge", () => {
    expect(lampAt(12.2, 9.8, wall("w", 5, 10, 12, 10, 12, 16))).toEqual({ x: 12, z: 10 });
    expect(lampAt(12.2, 9.8, wall("w", 5, 10, 12, 10), wall("v", 12, 10, 12, 16))).toEqual({ x: 12, z: 10 });
    expect(lampAt(20.2, 10, wall("w", 5, 10, 20, 10))).toEqual({ x: 20, z: 10 });
    expect(lampAt(19.8, 10.2, wall("w", 5, 10, 19.992, 10))).toEqual({ x: expect.closeTo(19.8, 9), z: 10 });
    expect(lampAt(19.99, 10.2, wall("w", 5, 10, 19.992, 10))).toEqual({ x: expect.closeTo(19.99, 9), z: 10 });
    expect(lampAt(19.98, 10.2, wall("w", 5, 10, 19.98, 10))!.x).toBeCloseTo(19.98 - half, 9);
    // The other stretches of a bent wall have no end of their own.
    expect(lampAt(12.2, 10.05, wall("w", 5, 10, 12, 10, 12, 16))).toEqual({ x: 12, z: expect.closeTo(10.05, 9) });
    // A fence carries no lamp: the wall ends at it.
    expect(lampAt(12.2, 9.8, wall("w", 5, 10, 12, 10), { ...wall("f", 12, 10, 12, 16), kind: "fence" } as LublinBarrierData)!.x).toBeCloseTo(12 - half, 9);
    // Another wall's point half a wall off is another end.
    expect(lampAt(12.2, 9.8, wall("w", 5, 10, 12, 10), wall("v", 12.16, 10, 18, 10))!.x).not.toBe(12);
  });

  it("stands in the middle of a wall too short for its pier", () => {
    expect(lampAt(12, 10.1, wall("w", 11.8, 10, 12.1, 10))).toEqual({ x: expect.closeTo(11.95, 9), z: 10 });
  });
});
