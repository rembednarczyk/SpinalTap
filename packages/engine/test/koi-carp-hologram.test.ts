import { describe, expect, it } from "vitest";
import { NODES, NODE_STEP, spineAt } from "../src/renderer/koi-carp/carp-flight";
import { HOLO_VERTEX, holoFragment, planHologram } from "../src/renderer/koi-carp/carp-hologram";
import { LONG, type P3, SNOUT, TIP, cross, dot, half, skin, sub, unit } from "../src/renderer/koi-carp/carp-shape";
import { type Value, glslProgram } from "./glsl-functions";

/** The skin of light of Neon Koi's hologram (ADR-0143 P4): its shape, and what its shader paints near, far, turned to the eye and going apart. */

const plan = planHologram();
const COUNT = plan.position.length / 3;
const at = (i: number): P3 => plan.position.slice(3 * i, 3 * i + 3) as unknown as P3;
const normal = (i: number): P3 => plan.normal.slice(3 * i, 3 * i + 3) as unknown as P3;
const kind = (i: number): number => plan.color[4 * i + 3]!;
const near = (v: number, digits = 2) => expect.closeTo(v, digits) as number;

describe("the hologram's shape", () => {
  it("is the sculpture's: as long, as thick, with an end to its snout, for under 1400 triangles", () => {
    expect(plan.index.length / 3).toBeLessThan(1400);
    expect([plan.normal.length, plan.color.length, plan.mid.length]).toEqual([3 * COUNT, 4 * COUNT, 4 * COUNT]);
    const body = Array.from({ length: COUNT }, (_, i) => i).filter((i) => kind(i) === 0 && at(i)[0] < LONG + 1e-6 && Math.abs(at(i)[1]) < half(0.3) + 1e-6);
    const xs = body.map((i) => at(i)[0]);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([near(-TIP, 6), near(LONG, 6)]);
    expect(Math.max(...body.map((i) => at(i)[1]))).toBeCloseTo(half(0.3), 1);
  });

  it("is closed from its snout to the root of its tail: every edge of the head has a face on its both sides", () => {
    const key = (p: P3): string => p.map((v) => Math.round(v * 1e4)).join();
    const edges = new Map<string, number>();
    for (let t = 0; t < plan.index.length; t += 3) {
      const own = [0, 1, 2].map((k) => plan.index[t + k]!);
      if (own.some((i) => kind(i) !== 0) || own.some((i) => at(i)[0] > 0.2 * LONG)) continue;
      const k = own.map((i) => key(at(i)));
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) if (k[a] !== k[b]) edges.set([k[a], k[b]].sort().join(" "), (edges.get([k[a], k[b]].sort().join(" ")) ?? 0) + 1);
    }
    const open = [...edges].filter(([, n]) => n === 1).flatMap(([e]) => e.split(" ").map((p) => Number(p.split(",")[0]) / 1e4));
    expect(edges.size).toBeGreaterThan(200);
    // Open only behind, where the part looked at ends.
    expect(Math.min(...open)).toBeGreaterThan(0.1 * LONG);
  });

  it("has red patches and fins on its ice, and knows the middle of each of its scales", () => {
    const color = (i: number): string => plan.color.slice(4 * i, 4 * i + 3).map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
    const skins = Array.from({ length: COUNT }, (_, i) => i).filter((i) => kind(i) === 0);
    expect(new Set(skins.map(color))).toEqual(new Set(["ff5a2a", "8fe8ff", "ff9a4a"]));
    // The four corners of a scale of its body lie round its middle.
    for (const i of skins.filter((k) => k % 4 === 0).slice(0, 22 * 14)) {
      const mean = [0, 1, 2].map((c) => [0, 1, 2, 3].reduce((s, k) => s + at(i + k)[c]! / 4, 0));
      expect(plan.mid.slice(4 * i, 4 * i + 3)).toEqual(mean.map((v) => near(v, 6)));
    }
  });

  it("lights a fin's plate as it lies at its first corner, bent as it is", () => {
    const plates = Array.from({ length: COUNT }, (_, i) => i).filter((i) => i >= 4 * 22 * 14 && kind(i) === 0 && plan.color[4 * i + 2]! < 0.5);
    expect([plates.length > 100, plates.length % 4]).toEqual([true, 0]);
    for (let k = 0; k < plates.length; k += 4) {
      const [a, b, , d] = plates.slice(k, k + 4).map(at) as [P3, P3, P3, P3];
      const n = cross(sub(b, a), sub(d, a));
      if (Math.hypot(...n) > 1e-7) expect(Math.abs(dot(unit(n), normal(plates[k]!)))).toBeCloseTo(1, 6);
    }
  });

  it("faces outwards once the shader has laid it out: its winding goes with its normal", () => {
    for (let t = 0; t < plan.index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => plan.index[t + k]!) as [number, number, number];
      const n = cross(sub(at(b), at(a)), sub(at(c), at(a)));
      if (Math.hypot(...n) > 1e-6) expect(dot(unit(n), normal(a))).toBeGreaterThan(0);
    }
    // The spine's three ways are of the other hand: in the world a face seen from outside goes round as Babylon wants it.
    for (const f of spineAt(LONG + 10, 5)) expect(dot(cross(f.t, f.up), f.out)).toBeCloseTo(-1, 6);
  });

  it("has an eye, a gill and two whiskers on each side alike, the eye of a kind of its own", () => {
    for (const k of [1, 2]) {
      const zs = Array.from({ length: COUNT }, (_, i) => i).filter((i) => kind(i) === k).map((i) => at(i)[2]);
      expect(Math.max(...zs)).toBeCloseTo(-Math.min(...zs), 3);
    }
    const eye = Array.from({ length: COUNT }, (_, i) => i).filter((i) => kind(i) === 2 && at(i)[2] > 0).map(at);
    const o = skin(0.105, 14, 0.06);
    const far = eye.map((p) => Math.hypot(...sub(p, o)));
    expect(Math.max(...far)).toBeCloseTo(0.25, 2);
    // The disc of the pupil is dark, the rings on it are light.
    const dark = Array.from({ length: COUNT }, (_, i) => i).filter((i) => kind(i) === 2 && plan.color[4 * i]! < 0.1);
    expect(dark).toHaveLength(20);
  });

  it("has its mouth drawn across the snout, from the one side to the other", () => {
    const mouth = Array.from({ length: COUNT }, (_, i) => i).filter((i) => kind(i) === 1 && plan.color[4 * i + 1] === 0.75);
    const zs = mouth.map((i) => at(i)[2]);
    expect([Math.min(...zs) < -0.2, Math.max(...zs) > 0.2]).toEqual([true, true]);
    expect(Math.min(...mouth.map((i) => at(i)[0]))).toBeCloseTo(-TIP - 0.02 - 0.015, 2);
    expect(SNOUT.map(([, wide]) => wide)).toEqual([1, 0.7, 0.19]);
  });
});

type Uniforms = Readonly<Record<string, Value>>;
/** A fish that swims along -x at 16 m over (0, 0), its back up and its side to +z, seen from `eye`. */
const straight = (eye: P3): Uniforms => ({
  viewProjection: 0,
  spineAt: Array.from({ length: NODES }, (_, i) => [i * NODE_STEP, 16, 0]) as unknown as number[],
  spineUp: Array.from({ length: NODES }, () => [0, 1, 0]) as unknown as number[],
  spineOut: Array.from({ length: NODES }, () => [0, 0, 1]) as unknown as number[],
  cameraPosition: [...eye],
});
interface Laid {
  readonly vPos: number[];
  readonly vNormal: number[];
  readonly vColor: number[];
  readonly vShare: number;
  readonly vSpark: number;
  readonly vAlong: number;
  readonly vTurn: number;
  readonly vHigh: number;
}
const own = (i: number): Uniforms => ({ position: [...at(i)], normal: [...normal(i)], color: plan.color.slice(4 * i, 4 * i + 4), mid: plan.mid.slice(4 * i, 4 * i + 4) });
const lay = (i: number, eye: P3, stage: readonly [number, number] = [1, 0], more: Uniforms = {}): Laid => {
  const blank = { vPos: [0, 0, 0], vNormal: [0, 0, 0], vColor: [0, 0, 0, 0], vShare: 0, vSpark: 0, vAlong: 0, vTurn: 0, vHigh: 0, gl_Position: [0, 0, 0, 0] };
  return LAY.call("main", [], { ...blank, ...straight(eye), ...own(i), stage: [...stage], ...more }).out as unknown as Laid;
};
/** The card's own matrix is left out: the tests read where in the world a vertex is. */
const LAY = glslProgram(HOLO_VERTEX.replace("viewProjection * vec4(at, 1.0)", "vec4(at, 1.0)"));

const first = (of: (i: number) => boolean): number => Array.from({ length: COUNT }, (_, i) => i).find(of)!;
const SIDE = first((i) => kind(i) === 0 && plan.color[4 * i + 2]! > 0.9 && at(i)[0] > 4 && normal(i)[2] > 0.9);
const HEAD = first((i) => kind(i) === 0 && at(i)[0] < 0.05 && at(i)[0] >= 0);
const EYES = Array.from({ length: COUNT }, (_, i) => i).filter((i) => kind(i) === 2 && plan.color[4 * i]! < 0.1);
/** An eye `far` metres off the middle of the fish's head, square to its side. */
const beside = (far: number): P3 => [1.2, 16, far];

describe("where its shader lays it", () => {
  it("is along the spine of the moment, its back up and its side out", () => {
    const v = lay(SIDE, beside(20));
    const [x, y, z] = at(SIDE);
    expect(v.vPos).toEqual([near(x, 5), near(16 + y, 5), near(z, 5)]);
    // The normal's share along the fish is on the way to its tail.
    expect(v.vNormal).toEqual(normal(SIDE).map((c) => near(c, 5)));
    expect([v.vAlong, v.vHigh, v.vSpark, v.vShare]).toEqual([near(x, 5), near(normal(SIDE)[1], 5), 0, 1]);
  });

  it("knows how far it lies along the way one looks", () => {
    expect(lay(HEAD, beside(400)).vTurn).toBeLessThan(0.01);
    expect(lay(HEAD, [-400, 16, 0]).vTurn).toBeCloseTo(1, 3);
  });

  it("has eyes larger by 0.4 from 68 m on, as they are to 46 m, and both of them round their own middle", () => {
    const size = (far: number, side: 1 | -1): number => {
      const l = EYES.filter((i) => Math.sign(at(i)[2]) === side).map((i) => lay(i, beside(far)).vPos);
      const mid = [0, 1, 2].map((c) => l.reduce((s, p) => s + p[c]!, 0) / l.length);
      const o = skin(0.105, 14, 0.06);
      [o[0], 16 + o[1], side * o[2]].forEach((v, c) => expect(mid[c]).toBeCloseTo(v, 4));
      return Math.max(...l.map((p) => Math.hypot(...mid.map((m, c) => p[c]! - m))));
    };
    for (const side of [1, -1] as const) expect([45, 58, 70].map((far) => size(far, side) / 0.25)).toEqual([near(1, 3), near(1.2, 1), near(1.4, 3)]);
    // The colour's fourth is a line's again for the paint.
    expect(lay(EYES[0]!, beside(20)).vColor[3]).toBe(1);
    expect(lay(SIDE, beside(80)).vPos[1]).toBeCloseTo(16 + at(SIDE)[1], 5);
  });

  it("comes out of the neon from its tail to its nose", () => {
    const share = (along: number, out: number): number => lay(SIDE, beside(20), [out, 0], { mid: [along * 1.28 * LONG, 0, 0, 0] }).vShare;
    // Half of the end of its tail is there at 0.13 of the way, all of it at 0.26; its nose from 0.74 on.
    expect([share(1, 0), share(1, 0.13), share(1, 0.26)]).toEqual([0, near(0.5), 1]);
    expect([share(0, 0.73), share(0, 0.87), share(0, 1)]).toEqual([0, near(0.5), 1]);
  });

  it("goes apart from its tail on: each scale shrinks by a half to a spark, rises and goes out", () => {
    const [m0, m1] = [[LONG, 0, 0.5, 0], [0.2, 0, 0.5, 0]];
    const go = (mid: number[], apart: number) => lay(SIDE, beside(20), [1, apart], { mid, position: [mid[0]! + 0.3, 0, 0.5], normal: [0, 0, 1] });
    // The tail's scale has begun when the head's has not.
    expect([go(m0, 0.12).vSpark > 0, go(m1, 0.12).vSpark, go(m1, 0.33).vSpark, go(m1, 0.4).vSpark > 0]).toEqual([true, 0, 0, true]);
    // A scale of chance 1 begins 0.16 later than one of 0.
    expect([go([LONG, 0, 0.5, 1], 0.22).vSpark, go([LONG, 0, 0.5, 1], 0.26).vSpark > 0]).toEqual([0, true]);
    const begun = 0.36 * (1 - 1 / 1.28);
    const later = (share: number) => go(m0, begun + 0.48 * share);
    // Its corner, 0.3 m from its middle, comes nearer to it by 0.52.
    const end = later(0.4);
    const drift = 0.4 ** 2;
    expect(end.vPos[0]! - LONG - drift * (1.1 + 0.8)).toBeCloseTo(0.3 * 0.48, 2);
    expect(end.vPos[1]! - 16).toBeCloseTo(drift * 0.6, 3);
    expect([later(0.15).vSpark, later(0.3).vSpark]).toEqual([near(0.5), 1]);
    expect([later(0.44).vShare, later(0.725).vShare, later(1).vShare]).toEqual([1.5, near(0.75), 0]);
    expect(lay(SIDE, beside(20), [1, 0.5], { mid: [LONG, 0, 0.5, 0.5], position: [LONG, 0, 0.5], normal: [0, 0, 1] }).vPos[1]! - 16).toBeGreaterThan(0.2);
  });
});

const PAINT = { full: glslProgram(holoFragment(false)), lite: glslProgram(holoFragment(true)) };
const ICE = [0.56, 0.91, 1];
const RED = [1, 0.35, 0.16];
interface Spot {
  readonly far?: number;
  /** dot(normal, to the eye): 1 where it faces it. */
  readonly facing?: number;
  /** How much higher than the eye the fish is, as a share of the distance. */
  readonly over?: number;
  readonly color?: readonly number[];
  readonly line?: 0 | 1;
  readonly high?: number;
  readonly turn?: number;
  readonly spark?: number;
  readonly share?: number;
  readonly along?: number;
  readonly power?: readonly [number, number, number];
  readonly lite?: boolean;
}
/** The light it adds and how much it covers, linear. */
const paint = ({ far = 20, facing = 1, over = 0.5, color = ICE, line = 0, high = 0, turn = 0, spark = 0, share = 1, along = 4.25, power = [1, 0, 0], lite = false }: Spot): number[] => {
  const v = [0, -over, Math.sqrt(1 - over * over)];
  const across = [1, 0, 0];
  const n = across.map((b, c) => b * Math.sqrt(1 - facing * facing) + v[c]! * facing);
  const out = PAINT[lite ? "lite" : "full"].call("main", [], {
    cameraPosition: v.map((c) => c * far), vPos: [0, 0, 0], vNormal: n, vColor: [...color, line], vShare: share, vSpark: spark, vAlong: along, vTurn: turn, vHigh: high, power: [...power], gl_FragColor: [0, 0, 0, 0],
  }).out;
  return out["gl_FragColor"] as number[];
};
const covers = (s: Spot): number => paint({ line: 1, ...s })[3]!;
/** Its strength where its colour is told: the light of a grey of one half is 0.3725 times it. */
const strength = (s: Spot): number => paint({ color: [0.5, 0.5, 0.15], ...s })[0]! / 0.3725;

describe("what it paints", () => {
  it("is a skin one sees through, brighter at its edge, and lines of light", () => {
    expect([strength({ facing: 1 }), strength({ facing: 0.62 }), strength({ facing: 0.37 }), strength({ facing: 0.12 }), strength({ line: 1 })]).toEqual([near(0.36), near(0.36), near(0.36 + 0.475), near(1.31), near(1)]);
  });

  it("has lines across it every 0.17 m, three quarters darker, gone in the distance, and none on a phone", () => {
    const along = Array.from({ length: 171 }, (_, i) => 4 + i / 1000);
    const l = along.map((s) => strength({ along: s, far: 10 }));
    expect([Math.max(...l), Math.min(...l)]).toEqual([near(0.36), near(0.36 * 0.25)]);
    expect(strength({ along: 4.17, far: 10 })).toBeCloseTo(strength({ along: 4, far: 10 }), 6);
    // Light over 70 of a hundred of the way or so.
    const wide = l.filter((v) => v > 0.2).length / l.length;
    expect(wide).toBeGreaterThan(0.66);
    expect(wide).toBeLessThan(0.78);
    const dark = along[l.indexOf(Math.min(...l))]!;
    // One dark line in a step, not two: half a step on it is light.
    expect([strength({ along: 4, far: 10 }), strength({ along: 4.085, far: 10 })]).toEqual([near(0.09), near(0.36)]);
    // From 25 m on they give way to their mean, 0.7 of the way light.
    expect([strength({ along: dark, far: 24 }), strength({ along: dark, far: 40 })]).toEqual([near(0.09), near(0.179, 3)]);
    expect(strength({ along: 4.25, far: 58 })).toBeCloseTo(strength({ along: dark, far: 58 }), 6);
    // Not on its snout, whole 0.6 m from its nose.
    expect(strength({ along: 0.1, far: 10 })).toBeCloseTo(0.36, 6);
    expect(Math.min(...along.map((s) => strength({ along: s - 3.4, far: 10 })))).toBeCloseTo(0.09, 2);
    for (const s of [dark, 4.25]) expect(strength({ along: s, far: 10, lite: true })).toBeCloseTo(0.36 * 0.78, 3);
    expect(strength({ line: 1, far: 10, lite: true })).toBeCloseTo(1, 3);
  });

  it("is thinned by the haze near by, not where it is made for the distance", () => {
    expect(strength({ power: [1, 0.05, 0], far: 20 })).toBeCloseTo(0.36 * Math.exp(-0.5), 2);
    expect(strength({ power: [1, 0.05, 0], far: 80, line: 1 })).toBeCloseTo(1.9, 2);
    expect(strength({ power: [0.5, 0, 0] })).toBeCloseTo(0.18, 2);
    expect(strength({ share: 0.5 })).toBeCloseTo(0.18, 2);
  });

  it("turns coral from its back down between 46 and 68 m and keeps its throat and belly of ice", () => {
    const hue = (s: Spot): number => {
      const c = paint({ over: 0, ...s });
      return c[0]! / c[2]!;
    };
    const [ice, coral] = [hue({ far: 20 }), hue({ far: 90, high: 1 })];
    expect(ice).toBeLessThan(0.45);
    expect(coral).toBeGreaterThan(1.7);
    for (const high of [-1, 0, 1]) expect(hue({ far: 45, high })).toBeLessThan(0.55);
    // Halfway its back has gone over and its flanks have not.
    expect([hue({ far: 57, high: 0.75 }) > 1.5, hue({ far: 57, high: 0 }) < 0.55]).toEqual([true, true]);
    expect([hue({ far: 70, high: 0 }) > 1.5, hue({ far: 70, high: -0.15 }) > 1.5, hue({ far: 70, high: -0.65 }) < 0.55, hue({ far: 70, high: -1 }) < 0.55]).toEqual([true, true, true, true]);
    // Its coral ends over 0.4 of how far up the skin looks, 0.4 below its flanks: a sixth of it there halfway to the end.
    const ends = [-0.6, -0.5, -0.4, -0.3, -0.2].map((high) => paint({ far: 90, high, over: 0, power: [0.1, 0, 0] })[2]!);
    const share = ends.map((v) => (ends[0]! - v) / (ends[0]! - ends[4]!));
    const blue = (k: number): number => {
      const [c, a] = [1 + (0.42 - 1) * k, 0.1 * 1.9 * 0.61 * 0.775];
      return c * c * a * 1.25 + c * a * 0.12;
    };
    expect(share).toEqual([0, 0.15625, 0.5, 0.84375, 1].map((k) => near((blue(0) - blue(k)) / (blue(0) - blue(1)), 3)));
    // The red of its patches and fins is red everywhere.
    for (const far of [20, 57, 90]) expect(hue({ far, color: RED, high: 1 })).toBeGreaterThan(3);
  });

  it("has a weaker edge far away than close by: half as much again as its skin, not nearly thrice", () => {
    const edge = (far: number): number => strength({ far, facing: 0.12, along: 0.1, power: [0.1, 0, 0] }) - strength({ far, facing: 1, along: 0.1, power: [0.1, 0, 0] });
    expect([edge(20), edge(90)]).toEqual([near(0.095, 4), near(0.1 * 1.9 * 0.5, 4)]);
  });

  it("is never pale from 50 m on: no layer of its skin lights all three colours", () => {
    for (const far of [50, 53, 57, 63, 68, 80]) for (const high of [-1, -0.6, -0.4, -0.2, 0, 0.3, 0.6, 1]) for (const facing of [1, 0.6, 0.3, 0.1]) {
      const [r, g, b] = paint({ far, high, facing, over: 0, along: 4.02 }) as [number, number, number];
      expect(Math.min(r, g, b), `${far} ${high} ${facing}`).toBeLessThan(0.72);
      expect([r <= 1.0001, g <= 0.8001, b <= 0.9501], `${far} ${high} ${facing}`).toEqual([true, true, true]);
    }
    // Close by its edge is as light as its lines.
    expect(paint({ far: 30, facing: 0.1, along: 0.1 })[2]!).toBeGreaterThan(1.5);
    expect(paint({ far: 37, facing: 0.1, along: 0.1 })[2]!).toBeGreaterThan(1.5);
    expect(paint({ far: 44, facing: 0.1, along: 0.1 })[2]!).toBeCloseTo((paint({ far: 37, facing: 0.1, along: 0.1 })[2]! + 0.95) / 2, 1);
    // Its lines and its sparks are not held.
    for (const s of [{ line: 1 }, { spark: 1 }] as const) expect(paint({ far: 60, ...s })[2]!).toBeGreaterThan(1.1);
  });

  it("has a head that comes at one lit evenly: a bright edge round a dark middle was the mouth of a pipe", () => {
    const ratio = (turn: number, color = ICE): number => paint({ facing: 0.12, turn, color, far: 10 })[2]! / paint({ facing: 1, turn, color, far: 10 })[2]!;
    expect(ratio(0.45)).toBeCloseTo(1.31 / 0.36, 1);
    expect(ratio(0.95)).toBeCloseTo((0.62 + 0.95 * 0.25) / 0.62, 1);
    expect(ratio(0.7)).toBeGreaterThan(1.5);
    expect(ratio(0.7)).toBeLessThan(3);
    expect(ratio(0.95, RED)).toBeCloseTo(1.31 / 0.36, 1);
  });

  it("covers a quarter of the sky behind it, half of a wall, 0.62 and more of it at its edge far away; the most while it leaves", () => {
    expect([covers({ over: 0.5 }), covers({ over: 0.21 }), covers({ over: 0.1 }), covers({ over: 0 }), covers({ over: -0.5 })]).toEqual([near(0.25), near(0.25), near(0.375), near(0.5), near(0.5)]);
    expect(covers({ over: 0.5, power: [1, 0, 0.55] })).toBeCloseTo(0.55, 6);
    expect([covers({ far: 45 }), covers({ far: 57 }), covers({ far: 69 }), covers({ far: 69, facing: 0.1 })]).toEqual([near(0.25), near(0.435), near(0.62), near(0.87)]);
    // A spark covers little of it, and half as strong it covers half.
    expect(covers({ spark: 1 })).toBeCloseTo(0.1, 3);
    expect(covers({ share: 0.5 })).toBeCloseTo(0.125, 3);
  });
});
