import { describe, expect, it } from "vitest";
import { band, film, glow } from "./wet-look";
import { type Box, EYE, type P3, RIM, STONE, WATER, type WetScene, light, seenAt, streetAt, traced } from "./wet-scene";
import { PIXELS, STREET } from "./wet-street";

/** What each place of the wet street mirrors (ADR-0143 P1c, `wetTraceFragment`), in a street of boxes: its GLSL run on the CPU. */

const red = (c: readonly number[] | null): number => c?.[0] ?? 0;
const WALLS: readonly Box[] = [{ lo: [5, 0, 0], hi: [9, 9, 40], color: [0.03, 0.03, 0.03] }, { lo: [-9, 0, 0], hi: [-5, 9, 40], color: [0.03, 0.03, 0.03] }];
const PINK: P3 = [1, 0.1, 0.4];
/** The lights of a street: their middle, and themselves. */
const LIGHTS = {
  "a pane on the right": [[5, 1.5, 9], { lo: [4.95, 0.7, 8.2], hi: [5.1, 2.3, 9.8], color: PINK }],
  "a pane on the left": [[-5, 1.5, 12], { lo: [-5.1, 0.7, 11], hi: [-4.95, 2.3, 13], color: PINK }],
  "a sign on the right": [[4.7, 3.6, 14], { lo: [4.6, 3.1, 13], hi: [4.8, 4.1, 15], color: PINK }],
  "a sign on the left": [[-4.7, 3.4, 10], { lo: [-4.8, 3, 9.3], hi: [-4.6, 3.8, 10.7], color: PINK }],
  "a lantern over the street": [[0.5, 4.5, 16], { lo: [0.2, 4.2, 15.7], hi: [0.8, 4.8, 16.3], color: PINK }],
  "a lantern by a house": [[-2.5, 4, 11], { lo: [-2.8, 3.7, 10.7], hi: [-2.2, 4.3, 11.3], color: PINK }],
} satisfies Record<string, readonly [P3, Box]>;

describe("a light in the wet street", () => {
  it.each(Object.entries(LIGHTS))("%s is mirrored within 5 degrees of where a mirror has it, on stone and in water, and nowhere else", (_, [middle, its]) => {
    for (const mark of [STONE, WATER]) {
      const scene: WetScene = { boxes: [...WALLS, its], down: 0.15, mark: () => mark };
      const [u, v] = seenAt(scene, [middle[0], -middle[1], middle[2]]);
      const sum = [0, 0, 0];
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
        const at = [u + i * 0.02, v + j * 0.03] as const;
        const much = red(traced(scene, ...at));
        [at[0], at[1], 1].forEach((x, k) => (sum[k]! += x * much));
      }
      expect(sum[2]).toBeGreaterThan(0.5);
      // The middle of what the street shows of it, and the way a mirror sends the eye's look on from there.
      const p = streetAt(scene, sum[0]! / sum[2]!, sum[1]! / sum[2]!);
      const [look, to] = [[p[0] - EYE[0], EYE[1], p[2] - EYE[2]], middle.map((x, k) => x - p[k]!)];
      const cos = look.reduce((s, x, k) => s + x * to[k]!, 0) / Math.hypot(...look) / Math.hypot(...to);
      expect((Math.acos(Math.min(1, cos)) * 180) / Math.PI).toBeLessThan(5);
      // Not on the other side of the street, nor 2 m beside it.
      const [w, t] = seenAt(scene, [middle[0] > 0 ? middle[0] - 5 : middle[0] + 5, -middle[1], middle[2]]);
      expect(red(traced(scene, w, t))).toBeLessThan(0.05);
    }
  });

  it("is there from a wetness of 0.02 on, and on the wet ground alone", () => {
    const scene: WetScene = { boxes: [...WALLS, LIGHTS["a pane on the right"][1]], mark: () => WATER };
    const at = seenAt(scene, [5, -1.5, 9]);
    expect([0, 0.02, 0.021, 1].map((wetness) => traced({ ...scene, wetness }, ...at) !== null)).toEqual([false, false, true, true]);
    for (const other of [1, 253 / 255, 0.925, 0.875, 0]) expect(traced({ ...scene, mark: () => other }, ...at)).toBeNull();
    // Nor on what is no ground, and on the sky.
    expect(traced(scene, 0.99, 0.6)).toBeNull();
    expect(traced(scene, 0.5, 0.9)).toBeNull();
  });
});

describe("a street with nothing on it", () => {
  it("never mirrors its own stone, from the feet to 26 m", () => {
    const scene: WetScene = { boxes: [], stone: [1, 0.2, 0.2], sky: [0, 0, 0, 0] };
    for (const quality of ["high", "medium"] as const) for (let v = 0.02; v < 0.45; v += 0.03) for (const u of [0.2, 0.55, 0.9]) {
      expect(traced({ ...scene, mark: () => WATER }, u, v, quality), `${quality} ${u} ${v}`).toEqual([0, 0, 0]);
      // On the rough stone, whose reflections are drawn out, the skyline's own edge is in them from some 6 m on.
      if (v < 0.3) expect(traced(scene, u, v, quality), `stone ${quality} ${u} ${v}`).toEqual([0, 0, 0]);
    }
  });

  it("has over the picture's top the sky's own light, by night what the street takes of any thing", () => {
    const sky = [0.3, 0.05, 0.1] as const;
    const its = glow(sky);
    for (const night of [0, 0.4, 1]) traced({ boxes: [], down: 0.5, sky: [...sky, night] }, 0.5, 0.06)!.forEach((x, i) => expect(x).toBeCloseTo(sky[i]! + (its[i]! - sky[i]!) * night, 5));
  });
});

describe("at the edge of the picture", () => {
  /** A wall of one light across the whole street, so that a place mirrors what stands straight over it in the picture. */
  const wall: WetScene = { boxes: [{ lo: [-90, 0, 12], hi: [90, 2.4, 13], color: PINK }], mark: () => WATER };
  const all = red(glow(light(PINK)));
  const much = (u: number, v = 0.37): number => {
    const p = streetAt(wall, u, v);
    const roll = band([p[0], p[2]], Math.hypot(p[0], 1.6, p[2]), 1.6);
    return red(traced(wall, u, v)) / all / (roll > 0.42 ? 1.26 : 0.74);
  };

  it("gives way to the sky and the grid over 8% of its width", () => {
    for (const side of [(x: number) => x, (x: number) => 1 - x]) {
      expect(much(side(0.085))).toBeCloseTo(1, 1);
      expect(much(side(0.04))).toBeGreaterThan(0.25);
      expect(much(side(0.04))).toBeLessThan(0.75);
      expect(much(side(0.012))).toBeLessThan(0.15);
    }
  });

  it("comes to it without a step", () => {
    const row = Array.from({ length: 30 }, (_, i) => much(0.003 + i * 0.004));
    row.slice(1).forEach((x, i) => expect(Math.abs(x - row[i]!)).toBeLessThan(0.12));
  });
});

/** Red of what a place of the street `z` metres on mirrors, 0.5 m to the right. */
const mirrors = (scene: WetScene, z: number, small?: number): number => red(traced({ ...scene, ...(small === undefined ? {} : { small }) }, ...seenAt(scene, [0.5, 0, z])));

describe("the march", () => {
  it("begins over the street by the depth of a pixel, 80 cm at the most", () => {
    // A lit strip along the street behind the place: a ray that began sooner would meet the low one, and one that began later would miss the high one.
    const strip = (z: number, dz: number, high: number): number => mirrors({ boxes: [{ lo: [-20, 0, z + dz], hi: [20, high, z + dz + 0.1], color: PINK }], mark: () => WATER }, z);
    expect([strip(18, 0.3, 0.15), strip(22, 0.6, 0.15), strip(26, 0.6, 0.15)]).toEqual([0, 0, 0]);
    for (const [z, dz, high] of [[26, 0.3, 0.2], [26, 0.6, 0.2], [30, 0.6, 0.15]] as const) expect(strip(z, dz, high)).toBeGreaterThan(1);
  });

  it("meets a thing as deep as 1.1 m behind its front, and more far off", () => {
    // A lit board over the street on this side of the place: the ray goes up behind it.
    const board = (z: number, dz: number, y: number): number => mirrors({ boxes: [{ lo: [-9, y, z - dz], hi: [9, y + 0.4, z - dz + 0.05], color: PINK }], mark: () => WATER, down: 0.2 }, z);
    for (const [z, dz, y] of [[2, 0.2, 0.8], [2, 0.8, 0.8], [5, 0.8, 0.4], [8, 0.5, 0.4]] as const) expect(board(z, dz, y), `${z} ${dz}`).toBeGreaterThan(1);
  });

  it("still goes on from an eye as low as 60 cm to what stands far down the street", () => {
    const low: WetScene = { eye: [0, 0.6, 0], boxes: [{ lo: [-90, 0, 60], hi: [90, 1.5, 61], color: PINK }] };
    for (const mark of [STONE, WATER]) expect(mirrors({ ...low, mark: () => mark }, 25)).toBeGreaterThan(1);
    // Lower still the lean of the stone would send some rays into it: they go flat over it.
    const lying: WetScene = { eye: [0, 0.15, 0], boxes: [{ lo: [-90, 0, 45], hi: [90, 3, 46], color: PINK }] };
    expect(red(traced(lying, ...seenAt(lying, [7.38, 0, 15])))).toBeGreaterThan(0.05);
  });
});

describe("a front whose top the picture cuts off", () => {
  // The eye looks down at the street, and only the front's lowest 1.7 m are in the picture.
  const front = (z: number, mark: number): number => mirrors({ boxes: [{ lo: [-90, 0, 6], hi: [90, 9, 7], color: PINK }], mark: () => mark, down: 0.5 }, z) / red(glow(light(PINK)));

  it("is mirrored as it is at the edge up to 2.5 m, and no more from 3.3 m on", () => {
    // The ray from 2.4 m on meets it 2.4 m up, from 2.8 m on 1.8 m up, from 1.8 m on 3.7 m up.
    for (const mark of [STONE, WATER]) {
      expect(front(2.4, mark)).toBeGreaterThan(0.5);
      expect(front(2.8, mark)).toBeGreaterThan(0.7);
      expect(front(1.8, mark)).toBeLessThan(0.05);
    }
  });
});

describe("the picture a reflection is read from", () => {
  it("is in standing water 70% the sharp one, on stone the small one alone", () => {
    const wall: WetScene = { boxes: [{ lo: [-90, 0, 12], hi: [90, 4, 13], color: PINK }], sky: [0, 0, 0, 0] };
    const of = (mark: number, z: number): number => mirrors({ ...wall, mark: () => mark }, z, 0) / mirrors({ ...wall, mark: () => mark }, z);
    expect(of(WATER, 4)).toBeCloseTo(0.7, 4);
    // Half standing: half of that.
    const places = Array.from({ length: 30 }, (_, i) => 4 + 0.1 * i).filter((z) => film([0.5, z], 0) === 0);
    expect(places.length).toBeGreaterThan(0);
    for (const z of places) expect([of(STONE, z), of(RIM, z)], String(z)).toEqual([0, expect.closeTo(0.35, 4)]);
  });
});

describe("the picture that was accepted", () => {
  // Each number of the look has a part in some of these; one that is meant to change changes them.
  const PINNED: Readonly<Record<"high" | "medium", readonly (readonly number[] | null)[]>> = {
    high: [
      [0.01867, 0.01968, 0.02407], [0.01766, 0.0177, 0.02229], [0.02067, 0.01963, 0.02467], [0.02104, 0.01864, 0.02373], [0.02135, 0.01752, 0.02265], [0.0253, 0.01942, 0.02451], [0.02331, 0.01671, 0.02175], [0.01149, 0.007406, 0.01225], [0.0292, 0.01938, 0.02428],
      [0.02288, 0.02286, 0.02788], [0.008662, 0.008524, 0.01224], [0.02065, 0.01958, 0.02448], [0.01507, 0.01278, 0.01764], [0.01576, 0.01247, 0.01739], [0.02512, 0.01907, 0.02407], [0.01951, 0.01255, 0.01729], [0.004335, 0.001982, 0.006772], [0.02965, 0.01932, 0.02397],
      [0.1, 0.07976, 0.1043], [0.1567, 0.1346, 0.119], [0.008265, 0.007582, 0.01272], [0.009535, 0.007459, 0.01226], [0.01154, 0.008047, 0.01542], [0.1251, 0.021, 0.02311], [0.004006, 0.002016, 0.006761], [0.1606, 0.003231, 0.07046], [0.03011, 0.01926, 0.02381],
      [0.1115, 0.08104, 0.1315], [0.3116, 0.2532, 0.2716], [0.001849, 0.001532, 0.004705], [0.008444, 0.005365, 0.01333], [0.006508, 0.004339, 0.009174], [0.1251, 0.021, 0.02311], [0.004006, 0.002016, 0.006761], [1.991, 0.01096, 0.8072], [0.0307, 0.01919, 0.02359],
      [0.1021, 0.0722, 0.1228], [0.04537, 0.03136, 0.05661], [0.003149, 0.002608, 0.008011], [0.007197, 0.004119, 0.01229], [0.007522, 0.004391, 0.0126], [0.004006, 0.002016, 0.006761], [0.004006, 0.002016, 0.006761], [1.791, 0.01073, 0.7284], [0.03129, 0.01911, 0.02339],
      [0.0209, 0.01439, 0.02755], [0.01656, 0.01132, 0.02108], [0.003149, 0.002608, 0.008011], [0.004195, 0.002405, 0.007169], [0.005541, 0.003638, 0.007415], [0.004006, 0.002016, 0.006761], [0.004006, 0.002016, 0.006761], [0.6155, 0.004942, 0.2536], null,
    ],
    medium: [
      [0.01867, 0.01968, 0.02407], [0.01777, 0.01782, 0.02242], [0.02067, 0.01963, 0.02467], [0.02104, 0.01864, 0.02373], [0.02135, 0.01752, 0.02265], [0.0253, 0.01942, 0.02451], [0.02346, 0.01682, 0.02186], [0.01178, 0.007617, 0.01246], [0.0292, 0.01938, 0.02428],
      [0.02244, 0.0225, 0.02753], [0.008859, 0.008726, 0.01246], [0.02065, 0.01958, 0.02448], [0.01507, 0.01278, 0.01764], [0.01576, 0.01247, 0.01739], [0.02512, 0.01907, 0.02408], [0.01953, 0.01262, 0.01738], [0.004324, 0.00198, 0.006764], [0.02965, 0.01932, 0.02397],
      [0.1007, 0.08036, 0.1048], [0.1566, 0.1344, 0.1188], [0.008314, 0.007629, 0.01276], [0.009535, 0.007459, 0.01226], [0.01154, 0.008047, 0.01542], [0.1251, 0.021, 0.02311], [0.004006, 0.002016, 0.006761], [0.1559, 0.003233, 0.06862], [0.03011, 0.01926, 0.02381],
      [0.1092, 0.0792, 0.1293], [0.3095, 0.2514, 0.2702], [0.001849, 0.001532, 0.004705], [0.008444, 0.005365, 0.01333], [0.006508, 0.004339, 0.009174], [0.1251, 0.021, 0.02311], [0.004006, 0.002016, 0.006761], [1.916, 0.01055, 0.7769], [0.0307, 0.01919, 0.02359],
      [0.1014, 0.07162, 0.122], [0.04539, 0.03137, 0.05663], [0.003149, 0.002608, 0.008011], [0.007197, 0.004119, 0.01229], [0.007522, 0.004391, 0.0126], [0.004006, 0.002016, 0.006761], [0.004006, 0.002016, 0.006761], [1.791, 0.01073, 0.7285], [0.03129, 0.01911, 0.02339],
      [0.02099, 0.01445, 0.02767], [0.01653, 0.0113, 0.02104], [0.003149, 0.002608, 0.008011], [0.004195, 0.002405, 0.007169], [0.005574, 0.003665, 0.007443], [0.004006, 0.002016, 0.006761], [0.004006, 0.002016, 0.006761], [0.3724, 0.003771, 0.1554], null,
    ],
  };

  it.each(["high", "medium"] as const)("is mirrored pixel by pixel on %s", (quality) => {
    PIXELS.forEach(([u, v], i) => {
      const [is, was] = [traced(STREET, u, v, quality), PINNED[quality][i]!];
      if (!is || !was) return expect(is, `${u} ${v}`).toBe(was);
      is.forEach((x, k) => expect(Math.abs(x - was[k]!) / was[k]!, `${u} ${v}: ${x}, ${was[k]}`).toBeLessThan(0.01));
    });
  });
});
