import { describe, expect, it } from "vitest";
import { INK_CLEAR, INK_FLAT_FRAGMENT, INK_LEAST, INK_REACH_FRAGMENT, INK_REACH_GLSL, INK_TILE, NO_FLOOR, inkLimits } from "../src/npr/ink-reach";
import { INK, PAINTED_INK_GLSL, PAINTED_LINE_GLSL } from "../src/npr/painted-ink";
import { type Value, glslProgram } from "./glsl-functions";

/**
 * The tiles that tell the painted ink where it has nothing to draw (ADR-0079), run on the CPU over drawn-up pictures: what they
 * leave out has to come out as no ink when it is looked at after all, and at each limit they have to stop.
 */

type V3 = readonly [number, number, number];
interface Spot {
  readonly d: number;
  readonly n: V3;
}
interface Picture {
  readonly w: number;
  readonly h: number;
  readonly at: (x: number, y: number) => Spot;
}
/** A lens of 80 degrees across, 1833 pixels wide: a pixel's ray goes on by so much to the next one. */
const PIXEL = (2 * Math.tan((40 * Math.PI) / 180)) / 1833;
/** The eye's ray through the middle of a pixel, the picture's middle straight ahead. */
const rayOf = ({ w, h }: Pick<Picture, "w" | "h">, x: number, y: number): V3 => [(x + 0.5 - w / 2) * PIXEL, (y + 0.5 - h / 2) * PIXEL, 1];
const dot = (a: readonly number[], b: readonly number[]): number => a.reduce((sum, v, i) => sum + v * b[i]!, 0);
const unit = (v: V3): V3 => v.map((c) => c / Math.hypot(...v)) as unknown as V3;
/** A plane turned as `n`, `away` metres off along the middle ray. */
const plane = (size: Pick<Picture, "w" | "h">, n: V3, away: number) => (x: number, y: number): Spot => ({ d: (n[2] * away) / dot(n, rayOf(size, x, y)), n });

/** Reads texels as the card does, clamped, the nearest or the mean of four. */
const sampler = (w: number, h: number, of: (x: number, y: number) => readonly number[], linear: boolean) => ([u, v]: readonly number[]): number[] => {
  const texel = (x: number, y: number) => of(Math.min(Math.max(x, 0), w - 1), Math.min(Math.max(y, 0), h - 1));
  if (!linear) return [...texel(Math.floor(u! * w), Math.floor(v! * h))];
  const [x, y] = [u! * w - 0.5, v! * h - 0.5];
  const [i, j] = [Math.floor(x + 1e-9), Math.floor(y + 1e-9)];
  const [a, b] = [Math.max(x - i, 0), Math.max(y - j, 0)];
  const [p, q, r, s] = [texel(i, j), texel(i + 1, j), texel(i, j + 1), texel(i + 1, j + 1)];
  return p!.map((c, k) => (c * (1 - a) + q![k]! * a) * (1 - b) + (r![k]! * (1 - a) + s![k]! * a) * b);
};
const NAMES = Object.fromEntries(["depthSampler", "normalSampler", "textureSampler", "reachSampler"].map((n) => [n, n as unknown as Value]));
let textures: Record<string, (uv: readonly number[]) => number[]> = {};
/** The reads behind a branch that did not say their level: the card gives them what their neighbours happen to hold. */
let plain = 0;
const read = (name: Value, uv: Value): Value => textures[name as unknown as string]!(uv as number[]);
const EXTERN = {
  texture2D: (name: Value, uv: Value) => ((name as unknown as string).startsWith("textureS") || plain++, read(name, uv)),
  textureLod: (name: Value, uv: Value, level: Value) => (level === 0 ? read(name, uv) : []),
  textureGrad: (name: Value, uv: Value) => read(name, uv),
};
const flat = glslProgram(INK_FLAT_FRAGMENT, ["WEBGL2", "ENCODED_NORMALS"], EXTERN);
const reach = glslProgram(INK_REACH_FRAGMENT, [], EXTERN);
const asked = glslProgram(INK_REACH_GLSL, [], EXTERN);
const SIDE: V3 = [0, 1, 0];

interface Limits {
  readonly wide?: boolean;
  readonly up?: V3;
  readonly side?: V3;
  readonly half?: boolean;
}
/** Pass 1's tiles of a picture. */
const flats = (p: Picture, { wide = false, up = SIDE, side = SIDE, half = false }: Limits = {}) => {
  const [tw, th] = [Math.floor(p.w / INK_TILE), Math.floor(p.h / INK_TILE)];
  textures = {
    depthSampler: sampler(p.w, p.h, (x, y) => [p.at(x, y).d], true),
    normalSampler: sampler(p.w, p.h, (x, y) => [...p.at(x, y).n.map((c) => c * 0.5 + 0.5), 1], true),
  };
  const globals = { ...NAMES, texel: [1 / p.w, 1 / p.h], tiles: [tw, th], shares: [Math.floor(p.w / 2), Math.floor(p.h / 2)], lens: [2 / (p.w * PIXEL), 2 / (p.h * PIXEL), 0, 0], upView: [...up], inkSide: [...side], limits: [...inkLimits(wide, half)] };
  const at = (x: number, y: number) => flat.call("main", [], { ...globals, vUV: [(x + 0.5) / tw, (y + 0.5) / th], gl_FragColor: [0, 0, 0, 0] }).out["gl_FragColor"] as number[];
  return { tw, th, at };
};
/** Pass 2 over them, and what a pixel of the picture is told: how far it is clear, and whether no floor is near. */
const reachOf = (p: Picture, limits: Limits = {}) => {
  const { tw, th, at } = flats(p, limits);
  const tiles = Array.from({ length: tw * th }, (_, i) => at(i % tw, Math.floor(i / tw)));
  textures = { textureSampler: sampler(tw, th, (x, y) => tiles[y * tw + x]!, true) };
  const told = tiles.map((_, i) => reach.call("main", [], { ...NAMES, tiles: [tw, th], wide: limits.wide ? 1 : 0, vUV: [((i % tw) + 0.5) / tw, (Math.floor(i / tw) + 0.5) / th], gl_FragColor: [0, 0, 0, 0] }).out["gl_FragColor"] as number[]);
  return (x: number, y: number): readonly [number, number] => {
    textures = { reachSampler: sampler(tw, th, (i, j) => told[j * tw + i]!, false) };
    return asked.call("reachHere", [[1 / p.w, 1 / p.h]], { ...NAMES, tiles: [tw, th], vUV: [(x + 0.5) / p.w, (y + 0.5) / p.h] }).value as unknown as readonly [number, number];
  };
};

let shown: Picture;
const spot = (uv: Value): Spot => {
  const [u, v] = uv as number[];
  return shown.at(Math.min(Math.max(Math.floor(u!), 0), shown.w - 1), Math.min(Math.max(Math.floor(v!), 0), shown.h - 1));
};
const ink = glslProgram(PAINTED_INK_GLSL + PAINTED_LINE_GLSL, [], { depthAt: (uv) => spot(uv!).d, normalAt: (uv) => [...spot(uv!).n], markAt: () => 1, sceneAt: () => [0, 0, 0] });
/** The line and the crowd the ink finds at a pixel with the heaviest hand, all five rings. */
const lineAt = (p: Picture, x: number, y: number, step = 1): number[] => {
  shown = p;
  const { d, n } = p.at(x, y);
  const facing = Math.abs(dot(n, unit(rayOf(p, x, y))));
  return ink.call("paintedLine", [[...n], d, facing, 5.3, step], { texel: [1, 1], vUV: [x + 0.5, y + 0.5], lineParams: [step, 0.035, 0.35, 70], inkSide: [...SIDE] }).value as number[];
};

const EYEWARD: V3 = [0, 0, -1];
const SIZE = { w: 49, h: 41 } as const;
const wall = (n: V3 = EYEWARD, away = 10): Picture => ({ ...SIZE, at: plane(SIZE, unit(n), away) });

describe("the tiles that tell the painted ink where there is nothing to draw (ADR-0079)", () => {
  /** Pictures with something in them: each leaves pixels clear, and has ink. */
  const post = (size: number, before: number): Picture => {
    const [back, front] = [plane(SIZE, unit([0.3, 0, -1]), 10), plane(SIZE, unit([0.3, 0, -1]), 10 - before)];
    return { ...SIZE, at: (x, y) => (x >= 22 && x < 22 + size ? front(x, y) : back(x, y)) };
  };
  const corner: Picture = (() => {
    const [left, right] = [plane(SIZE, unit([0.8, 0, -0.6]), 10), plane(SIZE, unit([-0.8, 0, -0.6]), 10)];
    return { ...SIZE, at: (x, y) => (x < 25 ? left(x, y) : right(x, y)) };
  })();
  const foot: Picture = (() => {
    const [ground, front] = [plane(SIZE, unit([0, 1, -0.12]), 12), plane(SIZE, EYEWARD, 12)];
    return { ...SIZE, at: (x, y) => (y < 20 ? ground(x, y) : front(x, y)) };
  })();
  const roof: Picture = { ...SIZE, at: (x, y) => (y > 24 ? { d: 0, n: [-1, -1, -1] } : wall([0.2, 0.1, -1]).at(x, y)) };

  // One picture a test: all six in one took 15 s on CI (ADR-0083).
  it.each(Object.entries({ thin: post(1, 0.3), broad: post(9, 0.3), shallow: post(9, 0.12), corner, foot, roof }))("clears only pixels whose rings, looked at after all, have no line and no crowd, and leaves the lines alone: %s", (name, p) => {
    const told = reachOf(p);
    let [clear, inked] = [0, 0];
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const far = told(x, y)[0];
      if (p.at(x, y).d <= 0) continue;
      const [line, crowd] = lineAt(p, x, y);
      if (line! > 0) inked++;
      if (far === 0) continue;
      expect(far).toBe(INK_CLEAR[0]);
      clear++;
      expect([line, crowd], `${name} ${x}, ${y}`).toEqual([0, 0]);
    }
    expect(inked, name).toBeGreaterThan(20);
    expect(clear, name).toBeGreaterThan(150);
  });

  it("clears all of a bare wall but the two outer tiles, which look past the picture, however it is turned", () => {
    for (const n of [EYEWARD, [0.9, 0, -0.4], [0.2, 0.3, -1], [0, 1, -0.1]] as const) {
      const told = reachOf(wall(n));
      for (let y = 0; y < SIZE.h; y++) for (let x = 0; x < SIZE.w; x++) {
        const inside = x >= 8 && x < 40 && y >= 8 && y < 32;
        expect(told(x, y)[0], `${n.join()} ${x}, ${y}`).toBe(inside ? INK_CLEAR[0] : 0);
      }
    }
  });

  it("clears a second tile only where the rings go that far, one more tile from the picture's edge", () => {
    const told = reachOf(wall(), { wide: true });
    expect([7, 8, 11, 12, 35, 36, 39, 40].map((x) => told(x, 20)[0])).toEqual([0, 5, 5, 9, 9, 5, 5, 0]);
    expect([7, 8, 11, 12, 27, 28, 31, 32].map((y) => told(20, y)[0])).toEqual([0, 5, 5, 9, 9, 5, 5, 0]);
    expect(INK_CLEAR).toEqual([5, 9]);
    // Five rings of a step and a half, each read a mix of two pixels, stay within the second one.
    const p = post(9, 0.3);
    const wide = reachOf(p, { wide: true });
    for (let x = 0; x < p.w; x++) if (wide(x, 20)[0] === 9) for (let by = 1; by <= 8; by++) expect([p.at(x + by, 20).n, Math.abs(p.at(x + by, 20).d - p.at(x, 20).d) < 0.1, Math.abs(p.at(x - by, 20).d - p.at(x, 20).d) < 0.1]).toEqual([p.at(x, 20).n, true, true]);
  });

  /** The tile 5, 5 of a wall with one texel of it changed: its texels are 20..23 each way, its ring 19 and 24, its middle 22. */
  const tileWith = (change: (s: Spot) => Spot, [cx, cy]: readonly [number, number], base = wall(), limits: Limits = {}) => flats({ ...SIZE, at: (x, y) => (x === cx && y === cy ? change(base.at(x, y)) : base.at(x, y)) }, limits).at(5, 5)[0];

  it("looks at every texel of a tile and of the ring round it, and at no more", () => {
    for (const change of [(s: Spot) => ({ ...s, d: s.d * 1.01 }), (s: Spot) => ({ ...s, n: [1, 0, 0] as V3 })])
      for (let y = 18; y <= 25; y++) for (let x = 18; x <= 25; x++) expect(tileWith(change, [x, y]), `${x}, ${y}`).toBe(x >= 19 && x <= 24 && y >= 19 && y <= 24 ? 0 : 1);
    expect(tileWith((s) => ({ ...s, d: 0 }), [22, 22])).toBe(0);
  });

  it("lets a depth off the plane by its part of the least drop, on either side, less of it over two tiles, more with 16 bits", () => {
    for (const [limits, part] of [[{}, 16], [{ wide: true }, 24], [{ half: true }, 14], [{ half: true, wide: true }, 14]] as const) for (const side of [-1, 1]) {
      const off = (times: number) => tileWith((s) => ({ ...s, d: s.d * (1 + (side * times * INK_LEAST.any) / part) }), [20, 23], wall(), limits);
      expect([off(0.97), off(1.03)], `${part}, ${side}`).toEqual([1, 0]);
    }
    // One depth of 16 bits is off by up to 0.0005 of itself, and the middle as much the other way.
    expect(INK_LEAST.any / 14).toBeGreaterThanOrEqual(0.001);
    // Flat ground takes more, the more it is seen from the side, as the ink does.
    const ground = (slant: number) => wall([0, 1, -slant]);
    for (const slant of [0.05, 0.3]) {
      const off = (times: number) => tileWith((s) => ({ ...s, d: s.d * (1 + (times * INK_LEAST.floor) / Math.max(slant / Math.hypot(1, slant), INK.slant) / 16) }), [20, 23], ground(slant));
      expect([off(0.9), off(1.1)], `${slant}`).toEqual([1, 0]);
    }
  });

  it("asks no more of a drop than the least one the ink draws", () => {
    // The ink's own edge as far off as it goes, straight on: `paintedLine` has it from 0.12 / d and 0.3 / d.
    const least = (n: V3, d: number, facing: number) => {
      const drops = Array.from({ length: 450 }, (_, i) => (i + 1) / 1000);
      return drops.find((drop) => {
        shown = { w: 21, h: 21, at: (x) => ({ d: x === 10 ? d : d / (1 - drop / 2), n }) };
        return (ink.call("paintedLine", [[...n], d, facing, 1, 1], { texel: [1, 1], vUV: [10.5, 10.5], lineParams: [1, 0.035, 0.35, 70], inkSide: [...SIDE] }).value as number[])[0]! > 0;
      })!;
    };
    expect(least(EYEWARD, 200, 1)).toBeGreaterThanOrEqual(INK_LEAST.any);
    for (const facing of [0.05, 0.2, 0.9]) expect(least([0, 1, 0], 200, facing), `${facing}`).toBeGreaterThanOrEqual(INK_LEAST.floor / Math.max(facing, INK.slant));
  });

  it("lets a normal off the middle's by its limit, less over two tiles, and less where the turn shows in the depth", () => {
    // One channel of four texels by as much, so their mean is the turn itself; near and straight on the depth does not mind.
    const turned = (turn: number, limits: Limits, base = wall()) => {
      const p: Picture = { ...SIZE, at: (x, y) => ((s) => (x >= 19 && x <= 20 && y >= 19 && y <= 20 ? { ...s, n: [s.n[0] + 2 * turn, s.n[1], s.n[2]] as V3 } : s))(base.at(x, y)) };
      return flats(p, limits).at(5, 5)[0];
    };
    for (const [limits, most] of [[{}, 0.0144], [{ wide: true }, 0.0096]] as const) {
      expect(inkLimits("wide" in limits, false)[0]).toBeCloseTo(most, 9);
      // What the depth allows straight on: 0.014 over `limits.z` pixels' worth of slope.
      const slope = INK_LEAST.any / (inkLimits("wide" in limits, false)[2] * PIXEL);
      const least = Math.min(most, slope);
      expect([turned(least * 0.97, limits), turned(least * 1.03, limits)], `${most}`).toEqual([1, 0]);
    }
    // Seen from the side a turn moves the depth more: a quarter as squarely, a quarter as much of it.
    const side = wall([Math.sqrt(1 - 0.0625), 0, -0.25]);
    const slope = (INK_LEAST.any * 0.25) / (inkLimits(false, false)[2] * PIXEL);
    expect(slope).toBeLessThan(0.0144);
    expect([turned(slope * 0.9, {}, side), turned(slope * 1.1, {}, side)]).toEqual([1, 0]);
  });

  it("keeps the turns and the drops of all its steps under a crease and under the least drop", () => {
    for (const wide of [false, true]) for (const half of [false, true]) {
      const steps = wide ? 6 : 4;
      const [calm, off, slope] = inkLimits(wide, half);
      // A texel hides four times its mean; twice of it in the normal, in three channels; 0.837 is the chord of a dot of 0.65.
      expect(steps * calm * 4 * 2 * Math.sqrt(3)).toBeLessThan(Math.sqrt(2 * 0.35));
      // Both sides of a pixel, `steps` each; the rest is what the slopes may take.
      const rest = 1 - 2 * steps * off;
      expect(rest).toBeGreaterThan(0.1);
      expect(slope * rest).toBeCloseTo(27.8 * (wide ? 24 : 10), 6);
    }
  });

  it("finds a floor where the contact shade's own pixels do, corners too, and none on walls and under ceilings", () => {
    const tilt = (up: number): V3 => [0, up, -Math.sqrt(1 - up * up)];
    const near = (up: number) => reachOf({ ...SIZE, at: () => ({ d: 10, n: tilt(up) }) })(20, 20)[1];
    expect([-1, 0, NO_FLOOR - 0.01, NO_FLOOR + 0.01, 1].map(near)).toEqual([1, 1, 1, 0, 0]);
    // The shade sees a floor from 0.6 up.
    expect(NO_FLOOR).toBeLessThan(0.6);
    expect(near(0.5)).toBe(1);
    // Two by two texels of floor, one pixel of the shade: near for as far as the blur and the line art's step look, 5 pixels each way.
    for (const [fx, fy] of [[20, 20], [24, 16], [12, 26]] as const) {
      const told = reachOf({ ...SIZE, at: (x, y) => ({ d: 10, n: x >> 1 === fx >> 1 && y >> 1 === fy >> 1 ? tilt(1) : EYEWARD }) });
      for (let y = 8; y < 32; y++) for (let x = 8; x < 40; x++) {
        const off = Math.max(fx - x, x - fx - 1, fy - y, y - fy - 1);
        if (off <= 4) expect(told(x, y)[1], `${x}, ${y} by ${fx}, ${fy}`).toBe(0);
        if (off >= 8) expect(told(x, y)[1], `${x}, ${y} by ${fx}, ${fy}`).toBe(1);
      }
    }
  });

  it("reads the buffer behind its branches by the level, so the card has no neighbours to guess it from", () => {
    plain = 0;
    expect(flats(wall()).at(5, 5)[0]).toBe(1);
    expect(plain).toBe(0);
  });
});
