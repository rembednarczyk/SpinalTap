import { describe, expect, it } from "vitest";
import { band, ease, film, glow, noise, strip } from "./wet-look";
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
    return red(traced(wall, u, v)) / all / strip(roll);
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
    const board = (z: number, dz: number, y: number): number => mirrors({ boxes: [{ lo: [-9, y, z - dz], hi: [9, y + 0.4, z - dz + 0.05], color: PINK }], mark: () => WATER, down: 0.2 }, z) / strip(band([0.5, z], Math.hypot(0.5, 1.6, z), 1.6));
    for (const [z, dz, y] of [[2, 0.2, 0.8], [2, 0.8, 0.8], [5, 0.8, 0.4], [8, 0.5, 0.4]] as const) expect(board(z, dz, y), `${z} ${dz}`).toBeGreaterThan(1);
  });

  it("still goes on from an eye as low as 60 cm to what stands far down the street", () => {
    const low: WetScene = { eye: [0, 0.6, 0], boxes: [{ lo: [-90, 0, 60], hi: [90, 1.5, 61], color: PINK }] };
    for (const mark of [STONE, WATER]) expect(mirrors({ ...low, mark: () => mark }, 25)).toBeGreaterThan(1);
    // Lower still the lean of the stone would send some rays into it: they go flat over it.
    const lying: WetScene = { eye: [0, 0.15, 0], boxes: [{ lo: [-90, 0, 45], hi: [90, 3, 46], color: PINK }] };
    expect(red(traced(lying, ...seenAt(lying, [7.38, 0, 15]))) / strip(band([7.38, 15], Math.hypot(7.38, 0.15, 15), 0.15))).toBeGreaterThan(0.05);
  });
});

describe("a front whose top the picture cuts off", () => {
  // The eye looks down at the street, and only the front's lowest 1.7 m are in the picture.
  const front = (z: number, mark: number): number => mirrors({ boxes: [{ lo: [-90, 0, 6], hi: [90, 9, 7], color: PINK }], mark: () => mark, down: 0.5 }, z) / red(glow(light(PINK))) / strip(band([0.5, z], Math.hypot(0.5, 1.6, z), 1.6));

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

describe("the middle of the street, which mirrors but dark walls", () => {
  const GRID = [0.3, 0.2, 0.4, 0.35] as const;
  const wall = (color: P3, night = 1, grid = true, z = 50): WetScene => ({ boxes: [{ lo: [-90, 0, z], hi: [90, 40, z + 1], color }], sky: [0, 0, 0, night], stone: [0, 0, 0], ...(grid ? { grid: () => GRID } : {}) });
  /** The grid's light along any ray here: the same at each of its six readings. */
  const [, , , strong] = GRID.map((c) => c * c * 12) as [number, number, number, number];
  const air = GRID.slice(0, 3).map((c) => (0.075 * 23.2 * c * c * 12 * strong) / (0.4 + strong));
  const held = air.map((c) => c / (1 + Math.max(...air) / 0.38));
  const PLACES = Array.from({ length: 90 }, (_, i) => [0.2 + 0.0068 * i, 0.27 + 0.0021 * ((i * 17) % 90)] as const);
  /** How much of that light a place has: thin streaks towards the eye, stronger in the brush's bright bands. */
  const streak = ([u, v]: readonly [number, number]): number => {
    const [x, , z] = streetAt(wall([0, 0, 0]), (Math.floor(u * 640) + 0.5) / 640, (Math.floor(v * 360) + 0.5) / 360);
    const away = Math.hypot(x, 1.6, z);
    return 3.5 * (1 - ease(10, 26, away)) * ease(0.45, 0.8, noise(Math.atan2(z, x) * 24, away * 0.16) * (0.7 + 0.6 * band([x, z], away, 1.6)));
  };

  it("has the light over the street in faint streaks towards the eye, 3.5 times the grid's in the brightest, most of it none", () => {
    const much = PLACES.map(streak);
    PLACES.forEach((at, i) => expect(traced(wall([0, 0, 0]), ...at), at.join()).toEqual(held.map((c) => expect.closeTo(c * much[i]!, 3))));
    expect(much.filter((k) => k > 1).length).toBeGreaterThan(3);
    expect(much.filter((k) => k === 0).length).toBeGreaterThan(30);
  });

  it("has none of them before a front within 6 m and all of them from 12 m on", () => {
    // A place in a streak, with the wall so far behind it.
    const at = PLACES.find((p) => Math.abs(p[0] - 0.5) < 0.1 && streak(p) > 1)!;
    const z = streetAt(wall([0, 0, 0]), ...at)[2];
    const of = (off: number): number => traced(wall([0, 0, 0], 1, true, z + off), ...at)![0]! / (held[0]! * streak(at));
    expect(of(5)).toBe(0);
    expect(of(7.5)).toBeGreaterThan(0.05);
    expect(of(7.5)).toBeLessThan(0.3);
    expect(of(10.5)).toBeGreaterThan(0.7);
    expect(of(10.5)).toBeLessThan(0.95);
    expect(of(13)).toBeCloseTo(1, 1);
  });

  it("has them only where they outshine what is mirrored, at night and with the grid", () => {
    const pink = PLACES.map((at) => traced(wall(PINK), ...at)!);
    expect(pink.map((c) => c[0])).toEqual(PLACES.map((at) => expect.closeTo(traced(wall(PINK, 1, false), ...at)![0]!, 6)));
    for (const at of PLACES) {
      expect(traced(wall([0, 0, 0], 0), ...at)).toEqual([0, 0, 0]);
      expect(traced(wall([0, 0, 0], 1, false), ...at)).toEqual([0, 0, 0]);
    }
  });
});

describe("the picture that was accepted", () => {
  // Each number of the look has a part in some of these; one that is meant to change changes them.
  const PINNED: Readonly<Record<"high" | "medium", readonly (readonly number[] | null)[]>> = {
    high: [
      [0.02717, 0.03031, 0.03357], [0.04419, 0.05834, 0.04074], [0.03036, 0.0302, 0.03436], [0.03102, 0.02859, 0.03291], [0.03171, 0.0294, 0.03133], [0.03785, 0.02982, 0.0338], [0.1056, 0.08471, 0.05892], [0.0174, 0.01137, 0.01738], [0.04396, 0.02957, 0.03301],
      [0.03019, 0.03215, 0.03699], [0.04095, 0.05438, 0.03735], [0.03034, 0.03012, 0.03408], [0.02192, 0.01929, 0.02415], [0.05776, 0.05547, 0.03872], [0.03759, 0.02927, 0.03316], [0.1048, 0.08279, 0.05728], [0.006388, 0.002793, 0.01003], [0.04467, 0.02946, 0.03248],
      [0.1181, 0.08751, 0.1455], [0.182, 0.157, 0.1412], [0.01257, 0.01124, 0.01786], [0.01345, 0.01082, 0.01642], [0.09205, 0.08661, 0.05909], [0.1022, 0.02301, 0.04356], [0.06389, 0.0489, 0.03265], [0.09245, 0.004136, 0.0472], [0.0454, 0.02935, 0.03219],
      [0.1542, 0.09843, 0.2156], [0.2977, 0.2278, 0.3026], [0.002641, 0.00173, 0.005725], [0.08179, 0.08668, 0.05811], [0.08899, 0.08218, 0.05554], [0.1022, 0.02301, 0.04356], [0.02361, 0.01759, 0.01152], [1.16, 0.009304, 0.4818], [0.04632, 0.0292, 0.0318],
      [0.1279, 0.07756, 0.1849], [0.07252, 0.04404, 0.1043], [0.01973, 0.02383, 0.0155], [0.08243, 0.08622, 0.05643], [0.01114, 0.006758, 0.01884], [0.005761, 0.002817, 0.009886], [0.005761, 0.002817, 0.009886], [1.297, 0.01127, 0.5408], [0.04725, 0.02905, 0.03144],
      [0.02688, 0.01596, 0.0405], [0.02331, 0.01379, 0.03445], [0.03893, 0.0467, 0.03029], [0.07409, 0.07644, 0.05002], [0.007587, 0.005036, 0.009664], [0.005761, 0.002817, 0.009886], [0.005761, 0.002817, 0.009886], [0.3732, 0.00515, 0.1608], null,
    ],
    medium: [
      [0.02717, 0.03031, 0.03357], [0.04459, 0.05886, 0.0411], [0.03036, 0.0302, 0.03436], [0.03102, 0.02859, 0.03291], [0.03171, 0.0294, 0.03133], [0.03785, 0.02982, 0.0338], [0.1056, 0.08471, 0.05892], [0.01753, 0.01146, 0.01746], [0.04396, 0.02957, 0.03301],
      [0.03007, 0.03207, 0.03689], [0.04131, 0.05486, 0.03768], [0.03034, 0.03012, 0.03408], [0.02192, 0.01929, 0.02415], [0.05776, 0.05547, 0.03872], [0.0376, 0.02927, 0.03317], [0.1054, 0.08326, 0.05761], [0.006371, 0.002789, 0.01001], [0.04467, 0.02946, 0.03248],
      [0.1181, 0.08748, 0.1455], [0.1825, 0.1575, 0.1416], [0.01257, 0.01123, 0.01785], [0.01345, 0.01082, 0.01642], [0.09205, 0.08661, 0.05909], [0.1022, 0.02301, 0.04356], [0.06541, 0.05006, 0.03342], [0.08808, 0.004175, 0.04557], [0.0454, 0.02935, 0.03219],
      [0.1529, 0.09748, 0.2141], [0.2968, 0.227, 0.302], [0.002641, 0.00173, 0.005725], [0.08179, 0.08668, 0.05811], [0.08899, 0.08218, 0.05554], [0.1022, 0.02301, 0.04356], [0.0245, 0.01825, 0.01196], [1.19, 0.009546, 0.4944], [0.04632, 0.0292, 0.0318],
      [0.1274, 0.07719, 0.1842], [0.07148, 0.04337, 0.1029], [0.01973, 0.02383, 0.0155], [0.08243, 0.08622, 0.05643], [0.01114, 0.006758, 0.01884], [0.005761, 0.002817, 0.009886], [0.005761, 0.002817, 0.009886], [1.069, 0.009785, 0.4473], [0.04725, 0.02905, 0.03144],
      [0.02701, 0.01604, 0.0407], [0.02342, 0.01386, 0.03462], [0.03893, 0.0467, 0.03029], [0.07409, 0.07644, 0.05002], [0.007581, 0.005031, 0.009659], [0.005761, 0.002817, 0.009886], [0.005761, 0.002817, 0.009886], [0.2277, 0.00417, 0.1009], null,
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
