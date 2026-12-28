import { type P3, RIM, STONE, WATER, type WetScene } from "./wet-scene";

/** A street with something of everything the wet ground mirrors, and the pixels it is looked at in: the picture that was accepted, in numbers. */

const stripes = (c: P3, by: 0 | 1 | 2) => (at: P3): P3 => {
  const k = 0.55 + 0.4 * Math.sin(at[by] * 1.9 + at[1] * 0.8);
  return [c[0] * k, c[1] * k, c[2] * k];
};
export const STREET: WetScene = {
  down: 0.12,
  wetness: 0.8,
  haze: 0.004,
  sky: [0.03, 0.02, 0.05, 0.9],
  grid: ([x, y, z]) => [0.08 + 0.04 * Math.sin(9 * x), 0.05 + 0.03 * Math.cos(5 * z), 0.06 + 0.04 * y, 0.1],
  mark: (x, z) => [STONE, STONE, RIM, WATER][Math.abs(Math.floor(x / 1.7) + Math.floor(z / 2.3)) % 4]!,
  stone: (at) => [0.12 + 0.04 * Math.sin(3 * at[0]), 0.1, 0.16 + 0.04 * Math.cos(2 * at[2])],
  boxes: [
    // The houses on both sides and the one at the end, whose top the picture cuts off.
    { lo: [6, 0, -5], hi: [16, 14, 60], color: [0.16, 0.12, 0.2] },
    { lo: [-17, 0, -5], hi: [-7, 9, 24], color: [0.12, 0.14, 0.22] },
    { lo: [-30, 0, 44], hi: [30, 5, 50], color: stripes([0.5, 0.35, 0.6], 0) },
    // Their panes: pink, cyan and pale.
    { lo: [5.9, 0.5, 4], hi: [6.1, 2.6, 9], color: stripes([1, 0.3, 0.7], 2) },
    { lo: [5.9, 0.5, 12], hi: [6.1, 2.6, 18], color: stripes([0.4, 0.95, 1], 2) },
    { lo: [-7.1, 0.5, 7], hi: [-6.9, 2.7, 15], color: stripes([1, 0.95, 0.9], 2) },
    // A sign, a lantern, the trunk of a tree and a man.
    { lo: [5.2, 3.2, 10], hi: [5.4, 4.4, 13], color: stripes([1, 0.6, 0.1], 2) },
    { lo: [-1.3, 4.6, 14], hi: [-0.7, 5.4, 14.6], color: [1, 0.75, 0.3] },
    { lo: [-3.1, 0, 9], hi: [-2.8, 3, 9.3], color: stripes([0.2, 0.7, 0.3], 1) },
    { lo: [1.6, 0, 6], hi: [2, 1.75, 6.3], color: [0.5, 0.25, 0.2] },
  ],
};
/** Rows of the picture from near the feet to the far end of the street. */
export const PIXELS = [0.06, 0.14, 0.22, 0.29, 0.34, 0.38].flatMap((v, row) => Array.from({ length: 9 }, (_, i) => [0.04 + 0.115 * i + 0.011 * row, v] as const));
