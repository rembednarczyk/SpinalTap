import { describe, expect, it } from "vitest";
import { cable } from "../src/renderer/mapcity/canyon-plan";
import { LANTERN_MAST, STREET_CABLES, lanternSpots } from "../src/renderer/mapcity/lantern-lines";
import { LANTERN_GLSL } from "../src/renderer/mapcity/lantern-shader";
import { MAP_SIGNS_FRAGMENT } from "../src/renderer/mapcity/map-signs";
import { LANTERN_SEED } from "../src/renderer/mapcity/sign-plan";
import { planLanternBodies } from "../src/renderer/mapcity/street-lanterns";
import { MeshSink, type Vec } from "../src/renderer/mesh-sink";
import { type Value, glslProgram } from "./glsl-functions";

/** The lantern of the full look (ADR-0143 P3b-3) by its numbers, each from both its sides: its glass by the distance, and the hooks and the mast it hangs from. */

const program = glslProgram(LANTERN_GLSL);
/** A point of a pane `dist` metres from the eye, a lantern 23 cm wide and a pixel 1.4 mm wide a metre away. */
const pane = (hue: readonly number[], uv: readonly number[], dist: number, facing = 1, lamp = 1): number[] =>
  program.call("lanternGlass", [[...hue], [...uv], (dist * 0.0014) / 0.23, facing, lamp]).value as number[];
const HUE = [0.2, 0.6, 1];
const MID = [0.5, 0.45];
const NIGH = 0.01;

describe("a lantern's glass by the distance (ADR-0143 P3b-3)", () => {
  it("has its frame from 4.5 to 7.5% of the pane close by, a pixel softer to either side farther off", () => {
    // By day, when the frame is dark and the heart hardly tells.
    const at = (x: number, dist: number) => pane(HUE, [x, 0.5], dist, 1, 0)[1]! / pane(HUE, [0.11, 0.5], dist, 1, 0)[1]!;
    expect(pane(HUE, [0.043, 0.5], NIGH)).toEqual([0.024, 0.072, 0.12, 1].map((v) => expect.closeTo(v, 6)));
    expect(at(0.05, NIGH)).toBeGreaterThan(at(0.043, NIGH) + 0.05);
    expect(at(0.06, NIGH)).toBeCloseTo(0.49, 2);
    expect(at(0.07, NIGH)).toBeLessThan(at(0.077, NIGH) - 0.05);
    expect(at(0.077, NIGH)).toBeGreaterThan(0.97);
    // At 5 m a pixel is 3% of it: the frame begins at 1.5% and is gone at 10.5%.
    expect(pane(HUE, [0.013, 0.5], 5)[1]).toBeCloseTo(0.072, 6);
    expect(pane(HUE, [0.025, 0.5], 5)[1]).toBeGreaterThan(0.09);
    expect(at(0.09, 5)).toBeLessThan(at(0.107, 5) - 0.02);
  });

  it("goes over from its frame to 92% of its light between 11 and 22 m", () => {
    const edge = (dist: number) => pane(HUE, [0.001, 0.5], dist)[1]!;
    // To 11 m the frame's own light; from there more and more, and from 22 m as light by the edge as anywhere.
    expect(pane(HUE, [0.001, 0.5], 4)[1]).toBeCloseTo(0.072, 6);
    const flat = (dist: number) => Math.abs(pane(HUE, [0.001, 0.94], dist, 1, 0)[1]! / pane(HUE, [0.5, 0.94], dist, 1, 0)[1]! - 1);
    expect(flat(20.5)).toBeGreaterThan(0.005);
    expect(flat(22.1)).toBeLessThan(0.004);
    expect(edge(16)).toBeGreaterThan(edge(10.9) * 1.5);
    // 92%: by day, at 40 m, of half the colour with 55% by half its heart, and a cold one 62% more.
    expect(pane(HUE, MID, 40, 1, 0)).toEqual([0.190026, 0.570078, 0.95013, 0.8].map((v) => expect.closeTo(v, 4)));
  });

  it("is dimmer on the panes seen aslant, from 72% at a fifth to whole at nine tenths, only where it has no frame", () => {
    const aslant = (facing: number, dist = 23) => pane(HUE, MID, dist, facing, 0)[1]! / pane(HUE, MID, dist, 1, 0)[1]!;
    expect([0, 0.2, 0.55, 0.9, 1].map((k) => aslant(k))).toEqual([0.72, 0.72, 0.86, 1, 1].map((v) => expect.closeTo(v, 5)));
    expect(aslant(0.25)).toBeGreaterThan(0.722);
    expect(aslant(0.85)).toBeLessThan(0.998);
    expect(aslant(0, 10.9)).toBe(1);
    expect(aslant(0, 11.9)).toBeLessThan(0.999);
    expect(aslant(0, 20.5)).toBeGreaterThan(0.7203);
  });

  it("has a heart a little under the middle close by, paler from 18 m and one light from 35", () => {
    /** The heart's share, told by day by the 55% it is brighter by. */
    const heart = (uv: readonly number[], dist: number) => (pane([1, 1, 1], uv, dist, 1, 0)[0]! / (0.5 * (1 - 0.08 * past(dist))) - 1) / 0.55;
    // How far it has gone over from its frame to one even light.
    const past = (dist: number) => { const t = Math.min(1, Math.max(0, (dist - 11) / 11)); return t * t * (3 - 2 * t); };
    const [near, high, low, aside] = [[0.5, 0.47], [0.5, 0.8], [0.5, 0.12], [0.85, 0.47]];
    expect([near, high, low, aside].map((uv) => heart(uv!, NIGH))).toEqual([1, 0.3446, 0.2763, 0.7216].map((v) => expect.closeTo(v, 3)));
    for (const uv of [near!, high!]) {
      expect(heart(uv, 17.9)).toBeCloseTo(heart(uv, NIGH), 4);
      expect(Math.abs(heart(uv, 19.5) - heart(uv, NIGH))).toBeGreaterThan(0.002);
      expect(Math.abs(heart(uv, 33) - 0.5)).toBeGreaterThan(0.002);
      expect(heart(uv, 35.1)).toBeCloseTo(0.5, 6);
    }
  });

  it("burns at night in its colour with 38% of cream, a fifth over its strength, on half of it", () => {
    // The heart whole: 1.2 of the colour gone 38% of the way to cream.
    expect(pane(HUE, [0.5, 0.47], NIGH)).toEqual([0.6048, 0.8791, 1.1375, 1].map((v) => expect.closeTo(v, 3)));
    // A white one by its foot: half its colour, and 28% of the way to the heart's.
    const [r, , b] = pane([1, 1, 1], [0.5, 0.12], NIGH) as [number, number, number];
    expect(r).toBeCloseTo(0.5 + 0.2763 * 0.7, 3);
    expect(b).toBeCloseTo(0.5 + 0.2763 * (1.2 * (1 - 0.38 * 0.137) - 0.5), 3);
  });

  it("keeps vermilion alone from going coral: two thirds of the cream and a brighter edge for a hue with green to 0.4 and blue to 0.2", () => {
    const foot = (g: number, b: number) => pane([1, g, b], [0.5, 0.12], NIGH, 1, 0)[0]!;
    expect([[0.39, 0.1], [0.41, 0.1], [0.3, 0.19], [0.3, 0.21]].map(([g, b]) => foot(g!, b!) / (1 + 0.55 * 0.2763))).toEqual([0.72, 0.5, 0.72, 0.5].map((v) => expect.closeTo(v, 3)));
    // Its heart takes 25% of cream.
    expect(pane([1, 0.3, 0.1], [0.5, 0.47], NIGH)[2]).toBeCloseTo(1.2 * (0.1 + 0.247 * 0.763), 3);
  });

  it("is by day 62% brighter in turquoise and violet, with more blue than red, and by night as bright as any", () => {
    const foot = (r: number, blue: number, lamp: number) => pane([r, 0.5, blue], [0.5, 0.12], NIGH, 1, lamp)[1]!;
    expect([[0.5, 0.51], [0.5, 0.5], [0.51, 0.5]].map(([r, blue]) => foot(r!, blue!, 0) / foot(1, 0.3, 0))).toEqual([1.62, 1, 1].map((v) => expect.closeTo(v, 4)));
    expect(foot(0.5, 0.51, 0.5) / foot(1, 0.3, 0.5)).toBeGreaterThan(1.1);
    expect(foot(0.2, 0.9, 1)).toBeCloseTo(foot(0.9, 0.9, 1), 6);
  });

  it("is lit by the lamps' own hour, and a phone's quad has no side to it", () => {
    const { pane: side, flat } = LANTERN_SEED;
    const light = (over: Record<string, Value>): number[] => glslProgram(MAP_SIGNS_FRAGMENT, [], { texture2D: () => [0, 0, 0, 0] }).call("main", [], {
      vUV: [...MID], vColor: [...HUE, 0.5], vMeta: [side, 3], vWorld: [0, 5, 0], vFacing: 1, vRod: 0, vAcross: 0, vPane: 0.2, vSwell: 1, vWater: [0, 0], cameraPosition: [0, 1.6, 3], time: 0, intensity: 1, fogDensity: 0, reduce: 1, atlas: 0, names: 0, ads: 0, glyphs: 0, gl_FragColor: [0, 0, 0, 0], ...over,
    }).out["gl_FragColor"] as number[];
    // No cream in it up to half the lamps' strength, and more and more from there.
    const cream = (intensity: number): number => { const c = light({ intensity }); return c[0]! / c[2]!; };
    expect([0.3, 0.5].map(cream)).toEqual([0.2, 0.2].map((v) => expect.closeTo(v, 6)));
    expect(cream(0.55)).toBeGreaterThan(0.21);
    expect(cream(0.95)).toBeLessThan(cream(1) - 0.005);
    const aslant = (seed: number): number => light({ vMeta: [seed, 3], vFacing: 0, intensity: 0.5 })[2]! / light({ vMeta: [seed, 3], intensity: 0.5 })[2]!;
    expect([flat, side].map(aslant)).toEqual([1, 0.72].map((v) => expect.closeTo(v, 5)));
  });
});

describe("what the lanterns' cables are tied to (ADR-0143 P3b-3)", () => {
  const ground = (): number => 0;
  const around = (x: number, z: number) => ({ minX: x - 0.01, maxX: x + 0.01, minZ: z - 0.01, maxZ: z + 0.01 });
  const plan = (box: ReturnType<typeof around>, lite: boolean): Vec[] => {
    const s = new MeshSink();
    planLanternBodies(s, [], box, lite, ground);
    return Array.from({ length: s.vertexCount }, (_, v) => ({ x: s.positions[v * 3]!, y: s.positions[v * 3 + 1]!, z: s.positions[v * 3 + 2]! }));
  };
  const range = (vs: readonly number[]) => [Math.min(...vs), Math.max(...vs)];

  it("are a plate of 12 by 12 cm, 3 cm thick, flat on the wall and an ear of 7 cm out of it, whose end holds the cable; none on a phone", () => {
    const c = STREET_CABLES[0]!;
    const box = around((c.a.x + c.b.x) / 2, (c.a.z + c.b.z) / 2);
    const [all, lite] = [plan(box, false), plan(box, true)];
    expect(lite).toHaveLength(5 * 16);
    expect(all).toHaveLength(12 * 16 + 2 * 48 + lanternSpots(c).length * 52);
    c.hooks.forEach(({ at, n }, k) => {
      const own = all.slice(12 * 16 + k * 48, 12 * 16 + (k + 1) * 48).map((p) => ({ out: (p.x - at.x) * n.x + (p.z - at.z) * n.z, across: (p.z - at.z) * n.x - (p.x - at.x) * n.z, up: p.y - at.y }));
      const spans = (vs: typeof own) => [range(vs.map((v) => v.out)), range(vs.map((v) => v.across)), range(vs.map((v) => v.up))];
      const near = (vs: readonly (readonly number[])[]) => vs.map((r) => r.map((v) => expect.closeTo(v, 6)));
      expect(spans(own.slice(0, 24))).toEqual(near([[0, 0.03], [-0.06, 0.06], [-0.06, 0.06]]));
      expect(spans(own.slice(24))).toEqual(near([[0.03, 0.1], [-0.0225, 0.0225], [-0.036, 0.036]]));
      const end = k === 0 ? c.a : c.b;
      expect((end.x - at.x) * n.x + (end.z - at.z) * n.z).toBeCloseTo(0.1, 6);
    });
  });

  it("is before the church a mast 18 cm thick and 9.55 m high in a shoe and a collar, in its own cell, on a phone too", () => {
    const { x, z } = LANTERN_MAST;
    for (const lite of [false, true]) {
      const vs = plan(around(x, z), lite);
      expect(vs).toHaveLength(3 * 24);
      const parts = [0, 24, 48].map((i) => { const p = vs.slice(i, i + 24); const [w, d, h] = [range(p.map((v) => v.x)), range(p.map((v) => v.z)), range(p.map((v) => v.y))]; return [w[1]! - w[0]!, d[1]! - d[0]!, h[0]!, h[1]!]; });
      expect(parts).toEqual([[0.18, 0.18, -0.1, 9.45], [0.468, 0.468, -0.1, 0.04], [0.288, 0.288, -0.1, 1]].map((r) => r.map((v) => expect.closeTo(v, 6))));
    }
    const drawn = (minX: number, minZ: number) => plan({ minX, maxX: minX + 0.02, minZ, maxZ: minZ + 0.02 }, true).length > 0;
    expect([drawn(x, z), drawn(x - 0.019, z - 0.019), drawn(x + 0.001, z), drawn(x, z + 0.001), drawn(x - 0.02, z), drawn(x, z - 0.02)]).toEqual([true, true, false, false, false, false]);
  });

  it("leaves chance's cables their six pieces", () => {
    const s = new MeshSink();
    cable(s, { x: 0, y: 6, z: 0 }, { x: 12, y: 6, z: 0 }, 0.5, [0, 0, 0, 1]);
    expect(s.vertexCount).toBe(6 * 16);
  });
});
