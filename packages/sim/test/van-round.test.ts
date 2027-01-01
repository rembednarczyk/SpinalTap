import { describe, expect, it } from "vitest";
import { type Block, blockOf, clearWay, offBlock, placeBy, shorterWay, stepRound } from "../src/systems/ai/van-round";

/* The way round a delivery van and the player it stands for (G-2306): one block, in the van's own frame. */

const at = (fwd: number, lat: number) => ({ fwd, lat });
/** Front, right, rear, left. */
const B: Block = [3, 1, 2, 1.5];

describe("the block of a van and the player before it", () => {
  const yaw = 0.7;
  const van = { position: { x: 10, y: 0, z: -4 }, yaw, vehicle: { half: { w: 1, l: 2.5 } } } as unknown as Parameters<typeof blockOf>[0];
  const spot = (fwd: number, lat: number) => ({ x: 10 + Math.sin(yaw) * fwd + Math.cos(yaw) * lat, y: 0, z: -4 + Math.cos(yaw) * fwd - Math.sin(yaw) * lat });
  const block = (fwd: number, lat: number) => blockOf(van, spot(fwd, lat), 2, 0.4).map((d) => Number(d.toFixed(6)));
  const ALONE = [2.5, 1, 2.5, 1];

  it("reads a place along the van and to its right", () => {
    const p = placeBy(van, spot(3, -0.5));
    expect(p.fwd).toBeCloseTo(3, 6);
    expect(p.lat).toBeCloseTo(-0.5, 6);
  });

  it("is the van alone without her, and with her anywhere but near before its nose", () => {
    expect(blockOf(van, undefined, 2, 0.4)).toEqual(ALONE);
    for (const [fwd, lat] of [[2.49, 0], [4.51, 0], [3, 3.01], [3, -3.01], [-3, 0]] as const) expect(block(fwd, lat)).toEqual(ALONE);
  });

  it("reaches past her where she is near before it, and aside only where she stands out", () => {
    expect(block(2.51, 0)).toEqual([2.91, 1, 2.5, 1]);
    expect(block(4.49, 0.5)).toEqual([4.89, 1, 2.5, 1]);
    expect(block(3, 2.99)).toEqual([3.4, 3.39, 2.5, 1]);
    expect(block(3, -2.99)).toEqual([3.4, 1, 2.5, 3.39]);
  });
});

describe("the way round the block", () => {
  it("is measured off the side a place is furthest off", () => {
    expect([at(3.5, 0), at(0, 1.5), at(-2.5, 0), at(0, -2), at(3.2, 1.5)].map((p) => offBlock(B, p))).toEqual([0.5, 0.5, 0.5, 0.5, 0.5]);
    expect(offBlock(B, at(0, 0))).toBe(-1);
  });

  it("is clear where the straight line keeps its room off every side", () => {
    // Along each side, a hand in and a hand out of the room.
    for (const [p, q] of [[at(-5, 1), at(6, 1)], [at(-5, -1.5), at(6, -1.5)]] as const)
      for (const [by, clear] of [[0.49, false], [0.51, true]] as const) {
        const out = Math.sign(p.lat) * by;
        expect(clearWay(B, at(p.fwd, p.lat + out), at(q.fwd, q.lat + out), 0.5)).toBe(clear);
        expect(clearWay(B, at(q.fwd, q.lat + out), at(p.fwd, p.lat + out), 0.5)).toBe(clear);
      }
    for (const [fwd, clear] of [[3.49, false], [3.51, true], [-2.49, false], [-2.51, true]] as const) {
      expect(clearWay(B, at(fwd, -4), at(fwd, 4), 0.5)).toBe(clear);
      expect(clearWay(B, at(fwd, 4), at(fwd, -4), 0.5)).toBe(clear);
    }
  });

  it("is clear past a corner it does not cut, and along a line that ends before the block", () => {
    // The corner with its room is at 3.5 on, 1.5 to the right.
    expect(clearWay(B, at(1.5, 3.6), at(5.6, -0.5), 0.5)).toBe(true);
    expect(clearWay(B, at(1.5, 3.4), at(5.4, -0.5), 0.5)).toBe(false);
    expect(clearWay(B, at(-1, -4), at(4.4, -1.8), 0.5)).toBe(true);
    expect(clearWay(B, at(-1, -4), at(4.8, -1.2), 0.5)).toBe(false);
    expect(clearWay(B, at(8, 0), at(4, 0), 0.5)).toBe(true);
    expect(clearWay(B, at(8, 0), at(3.4, 0), 0.5)).toBe(false);
    // Within its room already, on its way out of it too.
    expect(clearWay(B, at(0, 1.3), at(0, 5), 0.5)).toBe(false);
  });

  it("is the shorter one of the two, past the corners between", () => {
    // From the right side to the left one: round the nearer end.
    expect(shorterWay(B, at(2, 2), at(2, -2.5), 0.8)).toBe(-1);
    expect(shorterWay(B, at(-1, 2), at(-1, -2.5), 0.8)).toBe(1);
    expect(shorterWay(B, at(2, -2.5), at(2, 2), 0.8)).toBe(1);
    expect(shorterWay(B, at(-1, -2.5), at(-1, 2), 0.8)).toBe(-1);
    // Right at the middle of its length (its front at 3, its rear at -2) the two are as long.
    expect(shorterWay(B, at(0.55, 2), at(0.55, -2.5), 0.8)).toBe(-1);
    expect(shorterWay(B, at(0.45, 2), at(0.45, -2.5), 0.8)).toBe(1);
    // From before it to behind it: on the nearer side.
    expect(shorterWay(B, at(4, 0.5), at(-3, 0.5), 0.8)).toBe(1);
    expect(shorterWay(B, at(4, -1), at(-3, -1), 0.8)).toBe(-1);
    expect(shorterWay(B, at(-3, 0.5), at(4, 0.5), 0.8)).toBe(-1);
    // To the next side: past the corner between.
    expect(shorterWay(B, at(4, 0), at(0, 2), 0.8)).toBe(1);
    expect(shorterWay(B, at(4, 0), at(0, -2.5), 0.8)).toBe(-1);
  });

  it("steps along the side it is on, and off it as asked, the other way round the other way", () => {
    const step = (p: ReturnType<typeof at>, way: 1 | -1, out: number) => {
      const { fwd, lat } = stepRound(B, p, way, out);
      return [fwd + 0, lat + 0];
    };
    expect([at(4, 0), at(0, 2), at(-3, 0), at(0, -2.5)].map((p) => step(p, 1, 0.6))).toEqual([[0.6, 1], [-1, 0.6], [-0.6, -1], [1, -0.6]]);
    expect([at(4, 0), at(0, 2), at(-3, 0), at(0, -2.5)].map((p) => step(p, -1, 0))).toEqual([[0, -1], [1, 0], [0, 1], [-1, 0]]);
  });
});
