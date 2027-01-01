import { describe, expect, it } from "vitest";
import { MIST_TILES, mistTilesFragment, mistTilesGlsl } from "../src/npr/mist-tiles";
import { MIST_MOST, NEON_AIR_LOOK, NEON_SCATTER_GLSL } from "../src/npr/neon-air";
import { NEON_FIELD, NeonField, type NeonSource } from "../src/npr/neon-field";
import { WET_MIRROR } from "../src/npr/wet-mirror";
import { type Value, glslProgram } from "./glsl-functions";

/** That the picture with the tiles of the neons' mist is the one with the mist read on every pixel's own way (ADR-0079), in a street of signs and lamps worked out on the CPU. */

type V3 = readonly [number, number, number];
const F = NEON_FIELD;
const EYE: V3 = [0, 1.7, 0];
const box = (x0: number, x1: number, z0: number, z1: number) => ({ ring: [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }], top: 12 });
/** A street along x, 14 m wide, a gap in either side and a house across its end. */
const HOUSES = [box(-40, 30, 7, 25), box(38, 140, 7, 25), box(-40, 60, -25, -7), box(68, 140, -25, -7), box(100, 130, -7, 7)];

const streetAtNight = (): ((at: Value) => number[]) => {
  const field = new NeonField(true, () => HOUSES, undefined, () => 0, true);
  let seed = 7;
  const roll = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hues: V3[] = [[1, 0.1, 0.6], [0.05, 0.8, 1], [1, 0.6, 0.25]];
  const signs: NeonSource[] = [];
  for (let x = 4; x < 100; x += 5) for (const z of [-6.6, 6.6]) signs.push({ x: x + 3 * roll(), y: 2 + 6 * roll(), z, color: hues[Math.floor(3 * roll())]!, power: 0.5 + 2 * roll(), reach: 10, n: [0, 0, -Math.sign(z)] });
  field.give("street", signs);
  field.aim(EYE[0], EYE[2], 0);
  field.write(() => false);
  const [wide, high] = [F.size / F.mist, F.tall / F.mist];
  const mod = (a: number, n: number): number => ((a % n) + n) % n;
  /** As the card reads it: smooth, and going round at the edges. */
  return (at) => {
    const p = (at as number[]).map((v, i) => v * [wide, high, wide][i]! - 0.5);
    const low = p.map(Math.floor);
    const out = [0, 0, 0, 0];
    for (let c = 0; c < 8; c++) {
      const on = [c & 1, (c >> 1) & 1, c >> 2];
      const share = on.reduce((s, o, i) => s * (o ? p[i]! - low[i]! : 1 - p[i]! + low[i]!), 1);
      const [x, y, z] = on.map((o, i) => mod(low[i]! + o, [wide, high, wide][i]!)) as [number, number, number];
      for (let k = 0; k < 4; k++) out[k]! += (share * field.mist[4 * ((z * high + y) * wide + x) + k]!) / 255;
    }
    return out;
  };
};

describe("the picture with the tiles of the mist", () => {
  const { across, up, deep } = MIST_TILES;
  const [W, H] = [1833, 616];
  const lens = [(1 / Math.tan(0.52)) * (H / W), 1 / Math.tan(0.52), 0, 0];
  const mist = streetAtNight();
  const globals = (steps: number) => ({ neonMist: 0, neonAir: [0, steps, 1, NEON_AIR_LOOK.far], cameraPosition: [...EYE] });

  /** How far off what stands in the street is, along a way from the eye. */
  const hit = (ray: V3): number => {
    let best = ray[1] < 0 ? -EYE[1] / ray[1] : 400;
    for (const { ring, top } of HOUSES) {
      const [from, to] = [[ring[0]!.x, -9, ring[0]!.z], [ring[2]!.x, top, ring[2]!.z]];
      const ways = ray.map((r, i) => [(from[i]! - EYE[i]!) / r, (to[i]! - EYE[i]!) / r].sort((a, b) => a - b));
      const [near, far] = [Math.max(...ways.map((w) => w[0]!)), Math.min(...ways.map((w) => w[1]!))];
      if (near < far && near > 0) best = Math.min(best, near);
    }
    return best;
  };

  /** How much of the picture is so many levels off, on a dark wall. */
  const off = (steps: number): ((levels: number) => number) => {
    const draw = glslProgram(mistTilesFragment(NEON_SCATTER_GLSL, MIST_MOST), [WET_MIRROR], { texture: (_, at) => mist(at) });
    const kept = new Map<number, number[]>();
    // The camera looks along x: its right is -z.
    const toWorld = [[0, 0, -1, 0], [0, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, 1]] as unknown as Value;
    const texel = (x: number, y: number): number[] => {
      const key = y * across + x;
      const l = kept.get(key) ?? (draw.call("main", [], { ...globals(steps), lens, toWorld, gl_FragColor: [0, 0, 0, 0], gl_FragCoord: [x + 0.5, y + 0.5, 0, 1] }).out["gl_FragColor"] as number[]).map((v) => Math.round(255 * Math.min(v, 1)) / 255);
      kept.set(key, l);
      return l;
    };
    const flat = (at: Value): number[] => {
      const [x, y] = [(at as number[])[0]! * across - 0.5, (at as number[])[1]! * up * deep - 0.5];
      const [i, k] = [Math.min(Math.floor(x + 1e-6), across - 2), Math.min(Math.floor(y + 1e-6), up * deep - 2)];
      const corners = [[i, k, (1 - x + i) * (1 - y + k)], [i + 1, k, (x - i) * (1 - y + k)], [i, k + 1, (1 - x + i) * (y - k)], [i + 1, k + 1, (x - i) * (y - k)]] as const;
      return [0, 1, 2, 3].map((c) => corners.reduce((s, [a, b, share]) => s + (Math.abs(share) < 1e-5 ? 0 : share * texel(a, b)[c]!), 0));
    };
    const read = glslProgram(`uniform vec3 cameraPosition;\n${mistTilesGlsl(MIST_MOST)}`, [], { textureLod: (_, at) => flat(at) });
    const way = glslProgram(`uniform vec3 cameraPosition;\n${NEON_SCATTER_GLSL}`, [WET_MIRROR], { texture: (_, at) => mist(at) });
    const seen = (l: readonly number[]): number[] => l.map((v) => 255 * (0.01 + v) ** (1 / 2.2));
    const errors: number[] = [];
    for (let px = 12; px < W; px += 47) for (let py = 9; py < H; py += 31) {
      const v = [1, ((2 * py) / H - 1) / lens[1]!, -((2 * px) / W - 1) / lens[0]!];
      const ray = v.map((x) => x / Math.hypot(...v)) as unknown as V3;
      const dist = hit(ray);
      const own = seen(way.call("neonScatter", [[...ray], dist], globals(steps)).value as number[]);
      const tiled = seen(read.call("mistTiled", [dist], { neonTiles: 0, neonEye: [...EYE, 1], cameraPosition: [...EYE], neonPixel: [1 / W, 1 / H, 0, 0], gl_FragCoord: [px, py, 0, 1] }).value as number[]);
      errors.push(Math.max(...own.map((c, i) => Math.abs(c - tiled[i]!))));
    }
    return (levels) => errors.filter((e) => e >= levels).length / errors.length;
  };

  it.each([["a computer", 8], ["a phone", 3]] as const)("is that of the mist read on each pixel's way, on %s", (_, steps) => {
    const share = off(steps);
    expect(share(0)).toBe(1);
    expect(share(4)).toBeLessThan(0.005);
    expect(share(2)).toBeLessThan(0.02);
  });

  it("has room in a tile for the strongest mist there is, a phone's bluer one too", () => {
    const way = glslProgram(`uniform vec3 cameraPosition;\n${NEON_SCATTER_GLSL}`, [WET_MIRROR], { texture: () => [0, 0, 1, 1] });
    const most = [8, 3].map((steps) => Math.max(...(way.call("neonScatter", [[1, 0, 0], 96], globals(steps)).value as number[])));
    expect(Math.max(...most)).toBeLessThanOrEqual(MIST_MOST);
    expect(Math.max(...most)).toBeGreaterThan(0.8 * MIST_MOST);
    expect(most[1]).toBeGreaterThan(NEON_AIR_LOOK.puffs.most);
  });

  it("asks for the tiles less than one reading a pixel of a phone's picture, from where the mist begins to where it ends", () => {
    expect(across * up * deep * NEON_AIR_LOOK.steps.full).toBeLessThan(W * H);
    expect([MIST_TILES.from, MIST_TILES.to]).toEqual([NEON_AIR_LOOK.near[0], NEON_AIR_LOOK.far]);
  });
});
