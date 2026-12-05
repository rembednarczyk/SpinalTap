import { describe, expect, it } from "vitest";
import { type BarrierKind, type StreetPropItem, barrierVariant } from "../../../packages/core/src";
import { type ScanModel, baseHeight, lampBaseFaults, overhang } from "./lamp-piers";

/**
 * The glitch scan's check `lamp-plinth-overhang` (G-1122, the curator's review of #1408) on a wall
 * 1 m high along x, a lamp on its crown at the origin: a box laid on the wall wider than it (the
 * plinth of #1408), a pier a few centimetres out of the faces with a post straight out of it, a
 * pedestal on a plinth; and the lamps it leaves alone: one on the ground, one on a fence.
 */

/** Boxes of half side `h` from y0 to y1 (m), as one model. */
const boxes = (...parts: readonly (readonly [number, number, number])[]): ScanModel => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const [h, y0, y1] of parts) {
    const base = positions.length / 3;
    for (const y of [y0, y1]) for (const [x, z] of [[-h, -h], [h, -h], [h, h], [-h, h]] as const) positions.push(x, y, z);
    for (let k = 0; k < 4; k++) {
      const [a, b] = [base + k, base + ((k + 1) % 4)];
      indices.push(a, b, b + 4, a, b + 4, a + 4);
    }
    indices.push(base + 4, base + 5, base + 6, base + 4, base + 6, base + 7);
  }
  return { positions, indices };
};

const piece = (kind: BarrierKind, height = 1): StreetPropItem => ({
  prop: "barrier",
  x: 0,
  y: 0,
  z: 0,
  yaw: Math.PI / 2,
  variant: barrierVariant({ kind, length: 4, height, rise: 0, material: "plain" }),
});
const lamp = (y: number, yaw = 0): StreetPropItem => ({ prop: "lamp-pastoral", x: 0, y, z: 0.004, yaw, variant: 0 });

const SHAFT: readonly [number, number, number] = [0.06, 0.2, 3];
const PLINTH = boxes([0.36, -0.12, 0.3], [0.3, 0.3, 0.9], SHAFT);
const PIER = boxes([0.19, -1.3, 0.15], [0.2, 0.15, 0.2], SHAFT);

describe("lamp-plinth-overhang (G-1122)", () => {
  it("finds a plinth wider than the wall and a pedestal stood on it, not a balustrade's pier", () => {
    const wall = piece("wall");
    expect(overhang(PLINTH, lamp(1), wall)).toBeCloseTo(0.214, 3);
    expect(overhang(PIER, lamp(1, Math.PI / 2), wall)).toBeCloseTo(0.054, 3);
    expect(baseHeight(PLINTH)).toBeCloseTo(0.9, 1);
    expect(baseHeight(PIER)).toBeCloseTo(0.2, 1);
    const found = lampBaseFaults([lamp(1)], [wall], () => PLINTH);
    expect(found.map((f) => f.at)).toEqual(["0.0,0.0"]);
    expect(found[0]!.what).toContain("past the wall's face");
    expect(found[0]!.what).toContain("a pedestal on a plinth");
    expect(lampBaseFaults([lamp(1)], [wall], () => PIER)).toEqual([]);
    // A pedestal as narrow as the wall on a pier: no overhang, but two bases.
    expect(lampBaseFaults([lamp(1)], [wall], () => boxes([0.19, -1.3, 0.2], [0.14, 0.2, 0.8], SHAFT)).map((f) => f.what)).toEqual([
      "lamp-pastoral: its base 0.80 m tall over the crown, a pedestal on a plinth",
    ]);
  });

  it("leaves a lamp on the ground, on a fence, a wall lantern and a retaining wall's wider pier alone", () => {
    expect(lampBaseFaults([lamp(0)], [piece("wall")], () => PLINTH)).toEqual([]);
    expect(lampBaseFaults([lamp(1.6)], [piece("fence", 1.6)], () => PLINTH)).toEqual([]);
    expect(lampBaseFaults([{ ...lamp(1), prop: "lamp-wall-lantern" }], [piece("wall")], () => PLINTH)).toEqual([]);
    expect(lampBaseFaults([lamp(1)], [piece("retaining-wall")], () => boxes([0.24, -1.3, 0.15], [0.25, 0.15, 0.2], SHAFT))).toEqual([]);
  });
});
