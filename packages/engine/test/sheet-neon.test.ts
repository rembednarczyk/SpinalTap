import { describe, expect, it } from "vitest";
import { CrowdNeon, FIGURE_NEON_LOOK, FigureNeon, sideLightAt } from "../src/npr/figure-neon";
import type { NeonField, NeonSource } from "../src/npr/neon-field";
import { otherLightAt } from "../src/npr/neon-other";

/** The second light on a figure in the sheet shading (ADR-0142 C2): of another hue than the strongest sign's, and on the side of the figure the eye has it on. */

type Rgb = readonly [number, number, number];
const ORIGIN = { x: 0, y: 0, z: 0 };
const [PINK, TEAL, GREY]: readonly [Rgb, Rgb, Rgb] = [[1, 0.1, 0.5], [0.1, 1, 0.9], [0.5, 0.5, 0.4]];
/** Signs round the figure: a colour, where it is from it and how strong there. */
const signs = (...list: readonly (readonly [Rgb, number, number, number])[]): Pick<NeonField, "around"> => ({ around: (_x, _y, _z, each) => list.forEach(([color, dx, dz, light]) => each({ color } as unknown as NeonSource, light, dx, dz)) });

describe("the other light at a place", () => {
  it("is of the signs unlike the first light's hue, the strongest telling the colour", () => {
    const o = otherLightAt(signs([PINK, 0, 3, 0.9], [TEAL, 4, 0, 0.5], [GREY, 0, -3, 0.8]), 0, 0, 0, PINK);
    expect([o.x, o.z, o.s]).toEqual([0.5, 0, 0.5]);
    expect(o.color.map((v) => v / 0.125)).toEqual(TEAL);
    expect(otherLightAt(signs([PINK, 0, 3, 0.9]), 0, 0, 0, PINK).s).toBe(0);
  });
  it("is any clear one where the first has no hue, and a colour has one from half of its brightest channel on", () => {
    expect(otherLightAt(signs([PINK, 0, 3, 0.9]), 0, 0, 0, GREY).s).toBe(0.9);
    const clear = (low: number) => otherLightAt(signs([[low, 1, 1], 0, 3, 1] as const), 0, 0, 0, PINK).s;
    expect([clear(0.48), clear(0.52)]).toEqual([1, 0]);
    // A sign that is out has no hue either.
    expect(otherLightAt(signs([[0, 0, 0], 0, 3, 1] as const), 0, 0, 0, PINK).s).toBe(0);
  });
  it("is unlike from 0.7 apart on", () => {
    // From pure red a green of so much is as far.
    const unlike = (g: number) => otherLightAt(signs([[1, g, 0], 0, 3, 1] as const), 0, 0, 0, [1, 0, 0]).s;
    expect([unlike(0.68), unlike(0.72)]).toEqual([0, 1]);
  });
});

describe("the second light on a figure", () => {
  const field = (light: number): Pick<NeonField, "signAt" | "around"> => ({ signAt: () => [...PINK], ...signs([PINK, 3, 0, 1], [TEAL, -3, 0, light]) });
  const top = (s: { r: number; g: number; b: number }) => Math.max(s.r, s.g, s.b);
  it("is as strong as the first is in such a light: none up to 0.1, whole from 0.36", () => {
    const [from, to] = FIGURE_NEON_LOOK.strength;
    expect([top(sideLightAt(field(from - 0.01), ORIGIN)), top(sideLightAt(field(to + 0.01), ORIGIN))]).toEqual([0, expect.closeTo(1, 5)]);
    expect(top(sideLightAt(field((from + to) / 2), ORIGIN))).toBeCloseTo(0.5, 5);
  });

  it("is read where the figure stands, at its chest", () => {
    const asked: number[][] = [];
    const f = { signAt: (...at: number[]) => (asked.push(at), [...PINK]), around: (...at: unknown[]) => void asked.push(at.slice(0, 3) as number[]) } as unknown as Pick<NeonField, "signAt" | "around">;
    sideLightAt(f, { x: 7, y: 2, z: -3 });
    expect(asked).toEqual([[7, 2 + FIGURE_NEON_LOOK.read.up, -3], [7, 2 + FIGURE_NEON_LOOK.read.up, -3]]);
  });

  const scene = (eye: { x: number; z: number }, sides = true) => {
    const f = { ...field(1), lightAt: () => [0, 0, 0, 1] } as unknown as NeonField;
    return new FigureNeon(f, () => 1, () => false, sides, () => eye);
  };
  it("is there only in the sheet shading, and lies on the side the eye has it on", () => {
    const who = {}, plain = scene({ x: 0, z: 5 }, false);
    plain.follow(who, ORIGIN, 0);
    expect(plain.sideOf(who)).toBeNull();
    const lean = (z: number) => { const f = scene({ x: 0, z }); f.follow(who, ORIGIN, 0); return f.sideOf(who)!.lean; };
    expect(lean(5)).toBe(-lean(-5));
    expect(Math.abs(lean(5))).toBe(1);
  });

  it("keeps its side until the eye is a good way past the middle, and then goes over at 1.6 a second; at once when the camera cuts", () => {
    const eye = { x: 0, z: 5 }, f = scene(eye), who = {};
    const see = (deg: number, dt = 1 / 60) => { eye.x = 5 * Math.sin((deg * Math.PI) / 180); eye.z = 5 * Math.cos((deg * Math.PI) / 180); f.follow(who, ORIGIN, dt); return f.sideOf(who)!.lean; };
    const first = see(0, 0);
    // The light and the sign on a line across: over the middle at 90 degrees, kept to 20 past it.
    for (let d = 1; d <= 108; d++) expect(see(d)).toBe(first);
    for (let d = 109; d <= 114; d++) see(d);
    const going = f.sideOf(who)!.lean;
    expect(going).not.toBe(first);
    expect(Math.abs(see(114) - going)).toBeCloseTo(1.6 / 60, 6);
    for (let i = 0; i < 90; i++) see(114);
    expect(f.sideOf(who)!.lean).toBe(-first);
    expect(see(0)).toBe(first);
  });

  it("is given to the program of the figure, and turns back with the eye by 0.17 rad at most", () => {
    const eye = { x: 0, z: 5 }, f = scene(eye), who = { parent: null };
    const set: Record<string, number[]> = {};
    const note = (name: string, ...v: number[]) => void (set[name] = v);
    const effect = { setFloat: note, setFloat2: note, setFloat3: note, setFloat4: note } as unknown as Parameters<FigureNeon["bind"]>[0];
    f.follow(who, ORIGIN, 0);
    f.bind(effect, who as never);
    expect(set.figureNeonTurn![0]).toBeCloseTo(0, 9);
    const s = f.sideOf(who)!;
    expect(set.figureNeonSide).toEqual([s.lean, s.r, s.g, s.b]);
    for (const [a, turn] of [[0.1, 0.1], [0.3, 0.17]] as const) {
      [eye.x, eye.z] = [5 * Math.sin(a), 5 * Math.cos(a)];
      f.follow(who, ORIGIN, 1 / 60);
      f.bind(effect, who as never);
      expect(Math.abs(set.figureNeonTurn![0]!)).toBeCloseTo(turn, 6);
    }
    f.bind(effect, { parent: null } as never);
    expect(set.figureNeonSide).toEqual([0, 0, 0, 0]);
  });

  it("is the crowd's too, each resident's with its first light", () => {
    const crowd = new CrowdNeon(), light = { x: 1, y: 0, z: 0, s: 1, r: 1, g: 0, b: 0 }, side = { x: 0, z: 1, lean: -1, r: 0.1, g: 0.2, b: 0.3 };
    const bound = (own: typeof side | null) => { const set: Record<string, unknown> = {}; crowd.begin(); crowd.add(1, ORIGIN, light, own); crowd.end(); crowd.bind({ setArray4: (n: string, v: unknown) => void (set[n] = v) } as never); return set; };
    expect((bound(side).crowdNeonSide as number[]).slice(0, 8)).toEqual([-1, 0.1, 0.2, 0.3, 0, 0, 0, 0]);
    expect(Object.keys(bound(null))).not.toContain("crowdNeonSide");
  });
});
