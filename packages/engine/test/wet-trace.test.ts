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
      [0.02717, 0.03031, 0.03357], [0.02598, 0.02733, 0.03128], [0.03036, 0.0302, 0.03436], [0.03112, 0.02865, 0.03309], [0.03192, 0.02699, 0.0317], [0.03785, 0.02982, 0.0338], [0.03509, 0.02564, 0.03015], [0.01797, 0.01165, 0.01836], [0.04396, 0.02957, 0.03301],
      [0.03201, 0.0335, 0.03896], [0.0132, 0.01312, 0.01778], [0.03034, 0.03012, 0.03408], [0.02265, 0.01968, 0.02542], [0.02386, 0.01922, 0.02508], [0.03761, 0.02928, 0.03319], [0.03204, 0.02012, 0.02636], [0.007317, 0.003199, 0.01149], [0.04467, 0.02946, 0.03248],
      [0.1379, 0.1019, 0.1675], [0.2331, 0.201, 0.1796], [0.01311, 0.01159, 0.01904], [0.01476, 0.01152, 0.01869], [0.01833, 0.01247, 0.0244], [0.1267, 0.02761, 0.05025], [0.006599, 0.003227, 0.01132], [0.1391, 0.005565, 0.06954], [0.0454, 0.02935, 0.03219],
      [0.1779, 0.1136, 0.2475], [0.3669, 0.2832, 0.3655], [0.003554, 0.002327, 0.007703], [0.01395, 0.008361, 0.02227], [0.01049, 0.006736, 0.01484], [0.1267, 0.02761, 0.05025], [0.006599, 0.003227, 0.01132], [1.515, 0.01066, 0.6282], [0.04632, 0.0292, 0.0318],
      [0.1473, 0.08951, 0.2123], [0.08364, 0.05094, 0.1199], [0.006051, 0.003963, 0.01312], [0.0125, 0.006558, 0.02155], [0.01269, 0.006869, 0.02151], [0.006599, 0.003227, 0.01132], [0.006599, 0.003227, 0.01132], [1.693, 0.01291, 0.7045], [0.04725, 0.02905, 0.03144],
      [0.03616, 0.02148, 0.05449], [0.03136, 0.01856, 0.04636], [0.006051, 0.003963, 0.01312], [0.00686, 0.00363, 0.01186], [0.00881, 0.005664, 0.01177], [0.006599, 0.003227, 0.01132], [0.006599, 0.003227, 0.01132], [0.4866, 0.005899, 0.2084], null,
    ],
    medium: [
      [0.02717, 0.03031, 0.03357], [0.02606, 0.02742, 0.03136], [0.03036, 0.0302, 0.03436], [0.03112, 0.02865, 0.03309], [0.03192, 0.02699, 0.0317], [0.03785, 0.02982, 0.0338], [0.03518, 0.02571, 0.03022], [0.01809, 0.01174, 0.01843], [0.04396, 0.02957, 0.03301],
      [0.03183, 0.03336, 0.0388], [0.01328, 0.01322, 0.01787], [0.03034, 0.03012, 0.03408], [0.02265, 0.01968, 0.02542], [0.02386, 0.01922, 0.02508], [0.03761, 0.02928, 0.03319], [0.03197, 0.0202, 0.02643], [0.007298, 0.003194, 0.01147], [0.04467, 0.02946, 0.03248],
      [0.1379, 0.1018, 0.1674], [0.2337, 0.2015, 0.1801], [0.01311, 0.01159, 0.01903], [0.01476, 0.01152, 0.01869], [0.01833, 0.01247, 0.0244], [0.1267, 0.02761, 0.05025], [0.006599, 0.003227, 0.01132], [0.1323, 0.005618, 0.06699], [0.0454, 0.02935, 0.03219],
      [0.1763, 0.1124, 0.2457], [0.3657, 0.2822, 0.3647], [0.003554, 0.002327, 0.007703], [0.01395, 0.008361, 0.02227], [0.01049, 0.006736, 0.01484], [0.1267, 0.02761, 0.05025], [0.006599, 0.003227, 0.01132], [1.555, 0.01094, 0.6445], [0.04632, 0.0292, 0.0318],
      [0.1467, 0.08907, 0.2115], [0.08242, 0.05014, 0.1183], [0.006051, 0.003963, 0.01312], [0.0125, 0.006558, 0.02155], [0.01269, 0.006869, 0.02151], [0.006599, 0.003227, 0.01132], [0.006599, 0.003227, 0.01132], [1.396, 0.01121, 0.5825], [0.04725, 0.02905, 0.03144],
      [0.03634, 0.02158, 0.05476], [0.03152, 0.01866, 0.04658], [0.006051, 0.003963, 0.01312], [0.00686, 0.00363, 0.01186], [0.008804, 0.005659, 0.01177], [0.006599, 0.003227, 0.01132], [0.006599, 0.003227, 0.01132], [0.2965, 0.004776, 0.1302], null,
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
