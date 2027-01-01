import { describe, expect, it } from "vitest";
import { DUSK } from "../src/npr/dusk-look";
import { MAX_LAMP_STREAKS } from "../src/npr/lamp-streaks";
import { NEON_AIR } from "../src/npr/neon-air";
import { NEON } from "../src/npr/neon-look";
import { PAINTED_INK } from "../src/npr/painted-ink";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { WET_MARK, WET_MIRROR, WET_MIRROR_LITE } from "../src/npr/wet-mirror";
import { MAX_WET_PANES, WET_PANES_GLSL, type WetPane } from "../src/npr/wet-panes";
import { type Value, glslProgram, preprocess } from "./glsl-functions";
import { toonPixel } from "./toon-pixel";
import { EYES, band, circle, dot, ease, film, inCircle, noise, screen, share } from "./wet-look";

/** The wet ground's own part in what it mirrors (ADR-0143 P1c, `wet-mirror.ts`, `wet-panes.ts`): the mark for the pass, and on a phone, which has none, the whole of it. */

const near = (v: number, digits = 6) => expect.closeTo(v, digits) as number;
const GROUND = ["VERTEXCOLOR", "UV2", "MAP_GROUND", "WATER_MASK", "ENV_REFLECT", PAINTED_INK, DUSK, NEON, NEON_AIR, WET_MIRROR];
type V3 = readonly [number, number, number];
const uniforms = (panes: readonly WetPane[]) => ({
  paneAt: panes.map((p) => [p.x, p.z, p.nx, p.nz]), paneUp: panes.map((p) => [p.y, p.top, p.half, p.seed]), paneColor: panes.map((p) => [...p.color, p.stone ?? 1]), paneCount: panes.length,
});

describe("the mark of the wet ground", () => {
  const alpha = (o: { defines?: readonly string[]; field?: readonly [number, number]; code?: number; ny?: number; wetness?: number } = {}): number =>
    toonPixel({ defines: o.defines ?? GROUND, with: { ...uniforms([]), vNormal: [Math.sqrt(1 - (o.ny ?? 1) ** 2), o.ny ?? 1, 0], vWorldPos: [3, 0, 4], cameraPosition: [0, 1.6, 0], vUV2: [o.code ?? 1, 0], vWater: [...(o.field ?? [5, 0.5])], wetness: o.wetness ?? 1 } })[3]!;
  const [stone, rim, water] = [WET_MARK.stone, WET_MARK.rim, WET_MARK.water].map((x) => Number(x.toFixed(5))) as [number, number, number];

  it("says wet stone, the rim of standing water and the water", () => {
    // Along the way into a puddle.
    const seen = Array.from({ length: 200 }, (_, i) => alpha({ field: [5 - i * 0.035, 0.5] }));
    expect(new Set(seen)).toEqual(new Set([stone, rim, water]));
    expect([seen[0], seen.at(-1)]).toEqual([stone, water]);
    expect(seen.indexOf(rim)).toBeLessThan(seen.indexOf(water));
  });

  it("is on the flat ground that is wet, and on the bare earth, a zebra and a deck, where no water stands; not on a lawn, a kerb or a flight", () => {
    expect(alpha({ field: [5, -1], code: 1 })).toBe(stone);
    for (const code of [5, 6]) expect([alpha({ field: [5, -1], code }) !== 1, alpha({ field: [5, 0.5], code }) !== 1], String(code)).toEqual([code < 5.5, true]);
    expect([0.59, 0.61].map((ny) => alpha({ ny }) !== 1)).toEqual([false, true]);
    expect([0.02, 0.021].map((wetness) => alpha({ wetness }) !== 1)).toEqual([false, true]);
  });

  it("is there for the pass alone: not without the look, on a phone, nor on what holds no water", () => {
    expect(alpha({ defines: GROUND.filter((d) => d !== WET_MIRROR) })).toBe(1);
    expect(alpha({ defines: [...GROUND, WET_MIRROR_LITE] })).toBe(1);
    expect(alpha({ defines: GROUND.filter((d) => d !== "WATER_MASK") })).toBe(1);
  });
});

describe("what the pass takes the place of", () => {
  const colour = (defines: readonly string[], more: object): number[] => toonPixel({ defines, probe: [1, 0, 0], with: { vNormal: [0, 1, 0], vWorldPos: [0, 0, 8], cameraPosition: [0, 1.6, 0], vUV2: [1, 0], vWater: [-2, 1], neonAt: [0, 12, 0, 0], ...more } }).slice(0, 3);
  const without = GROUND.filter((d) => d !== WET_MIRROR);
  const lamp = { streakLamp: [[0, 6, 22, 0]], streakColor: [[1, 0.8, 0.5, 1]], streakCount: 1 };

  it("is the probe, which has no place, and the lamps' painted streaks", () => {
    const [dark, probed] = [{}, { envStrength: 1 }].map((more) => colour(without, { envStrength: 0, ...more })) as [number[], number[]];
    expect(probed[0]).toBeGreaterThan(dark[0]! + 0.02);
    expect(colour(GROUND, { envStrength: 1 })).toEqual(colour(GROUND, { envStrength: 0 }));
    const streak = (defines: readonly string[]): boolean => Array.from({ length: 24 }, (_, i) => 1 + i).some((z) => {
      const [on, off] = [1, 0].map((streakCount) => colour(defines, { ...lamp, streakCount, envStrength: 0, vWorldPos: [0, 0, z] })) as [number[], number[]];
      return on.some((x, i) => Math.abs(x - off[i]!) > 1e-6);
    });
    expect([streak(without), streak(GROUND)]).toEqual([true, false]);
  });

  it("leaves the program of a look without it as it was: not a word of it", () => {
    for (const defines of [without, without.filter((d) => d !== "ENV_REFLECT"), ["FACADE", DUSK, NEON, NEON_AIR]]) {
      const text = preprocess(TOON_FRAGMENT, defines);
      expect(text).not.toMatch(/wet(Film|Band|Share|Panes|Gleams|Street|Circle|Light|Screen|Mark)|pane(At|Up|Color|Count)/);
      expect(text).not.toContain(WET_MARK.stone.toFixed(5));
    }
  });
});

const PANE: WetPane = { x: 5, z: 10, y: 0.5, top: 2.6, half: 1.5, nx: -1, nz: 0, color: [1, 0.2, 0.6], seed: 0 };
describe("the panes a phone's street mirrors", () => {
  const program = glslProgram(WET_PANES_GLSL);
  const at = (p: V3, r: V3, panes: readonly WetPane[] = [PANE], water = 0): number[] => program.call("wetPanes", [[...p], [...r], water], uniforms(panes) as unknown as Record<string, Value>).value as number[];
  /** The mirrored light at a place of the pane's wall, `t` metres of the ray off it. */
  const on = (z: number, y: number, t = 5, panes?: readonly WetPane[]): number => {
    const flat = Math.sqrt(1 - (y / t) ** 2);
    return at([5 - flat * t, 0, z], [flat, y / t, 0], panes)[0]!;
  };

  it("are as bright as their light at the foot and 30% of it at the top, soft at the edge and softer from farther off, with a bar in the middle", () => {
    for (const t of [3, 5, 12]) {
      const [sx, sy] = [0.3 + 0.035 * t, 0.45 + 0.09 * t];
      for (const across of [0, 0.05, 0.2, 0.8, 1.3, 1.5, 1.7, 2.2]) for (const y of [0.1, 0.5, 0.9, 1.5, 2.2, 2.6, 2.9]) {
        const its = (1 - ease(1.5 - sx, 1.5 + sx, across)) * ease(0.5 - sy, 0.5 + sy, y) * (1 - ease(2.6 - sy, 2.6 + sy, y));
        const fades = 1 - 0.7 * Math.min(1, Math.max(0, (y - 0.5) / 2.1));
        const bar = 1 - 0.6 * (1 - ease(0.02, 0.1 + 0.02 * t, across));
        expect(on(10 + across, y, t), `${t} ${across} ${y}`).toBeCloseTo(its * fades * bar, 6);
        expect(on(10 - across, y, t)).toBeCloseTo(its * fades * bar, 6);
      }
    }
  });

  it("are met before their wall and on the way to it alone", () => {
    expect(at([1, 0, 10.8], [0.95, 0.3, 0])[0]).toBeGreaterThan(0.3);
    // The other way, behind the wall, and along it.
    expect(at([1, 0, 10.8], [-0.95, 0.3, 0])).toEqual([0, 0, 0]);
    expect(at([5.5, 0, 10.8], [0.95, 0.3, 0])).toEqual([0, 0, 0]);
    expect(at([5.05, 0, 10.8], [0.95, 0.3, 0], [{ ...PANE, y: 0 }])).toEqual([0, 0, 0]);
    expect(at([4.95, 0, 10.8], [0.019, 0.3, 0])).toEqual([0, 0, 0]);
    expect(at([4.95, 0, 10.8], [0.021, 0.3, 0])[0]).toBeGreaterThan(0);
  });

  it("add up, and are as many as the ground is told, 16 at the most", () => {
    const one = on(10.8, 1);
    expect(on(10.8, 1, 5, [PANE, PANE, PANE])).toBeCloseTo(3 * one, 9);
    expect(on(10.8, 1, 5, Array.from({ length: 20 }, () => PANE))).toBeCloseTo(16 * one, 9);
    expect(on(10.8, 1, 5, [])).toBe(0);
    expect(MAX_WET_PANES).toBe(16);
  });

  it("have so many times their light on mere wet stone as they say, where one looks down on it: all of it from a look 0.3 steep, none to 0.1, none in standing water", () => {
    const times = (steep: number, water: number, stone?: number): number => {
      const r: V3 = [Math.sqrt(1 - steep * steep), steep, 0];
      const [own, plain] = [stone, undefined].map((k) => at([3.5, 0, 10.8], r, [{ ...PANE, y: 0, ...(k ? { stone: k } : {}) }], water)[0]!) as [number, number];
      expect(plain).toBeGreaterThan(0.1);
      return own / plain;
    };
    const ways = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4];
    expect(ways.map((y) => times(y, 0, 2))).toEqual(ways.map((y) => near(1 + ease(0.1, 0.3, y))));
    expect(ways.map((y) => times(y, 0, 2))).toEqual([1, 1, 1.15625, 1.5, 1.84375, 2, 2].map((x) => near(x)));
    expect([0, 0.25, 1].map((water) => times(0.4, water, 3))).toEqual([3, 2.5, 1].map((x) => near(x)));
    expect(times(0.4, 0)).toBe(1);
  });

  it("are left out a good way over their top, where nothing of them is", () => {
    // 3 m over it, a ray from 40 m off has none of the soft edge left: the shader's short way out changes nothing.
    expect(at([-23, 0, 10], [0.98, 0.21, 0])).toEqual([0, 0, 0]);
    expect(on(10.8, 2.6 + 2, 60)).toBeGreaterThan(0);
  });
});

describe("the street of a phone", () => {
  let air: (at: readonly number[]) => number[] = () => [0, 0, 0, 0];
  const program = glslProgram(preprocess(TOON_FRAGMENT, [...GROUND, WET_MIRROR_LITE]), [], { texture: (_, at) => air(at as number[]), texture2D: () => [0, 0, 0, 0], textureCube: () => [0, 0, 0, 0], dFdx: (v) => v, dFdy: (v) => v });
  const NONE = { ...uniforms([]), cameraPosition: [0, 1.6, 0], wetness: 1, neonMist: 0, streakLamp: Array.from({ length: MAX_LAMP_STREAKS }, () => [0, 0, 0, 0]), streakColor: Array.from({ length: MAX_LAMP_STREAKS }, () => [0, 0, 0, 0]), streakCount: 0 };
  const lamps = (...list: readonly (readonly [V3, V3])[]) => ({ streakLamp: list.map(([p]) => [...p, 0]), streakColor: list.map(([, c]) => [...c, 1]), streakCount: list.length });
  const OWN: V3 = [0.12, 0.1, 0.2];
  const street = (p: V3, more: object = {}, standing = 0, known = 1, own: V3 = OWN): number[] => {
    const d = Math.hypot(p[0], 1.6, p[2]);
    return program.call("wetStreet", [[...own], [...p], [-p[0] / d, 1.6 / d, -p[2] / d], d, standing, known], { ...NONE, ...more } as unknown as Record<string, Value>).value as number[];
  };
  /** The mirrored ray of a place, as rough as its stone, and what the street makes of a light in it. */
  const ray = ([x, , z]: V3, standing = 0) => {
    const d = Math.hypot(x, 1.6, z);
    const roll = band([x, z], d, 1.6);
    const water = film([x, z], standing);
    const rough = (0.08 + (0.008 - 0.08) * water) / (1 + d * 0.035);
    const n = [(roll - 0.5) * rough, 1, (noise(z / 1.4, x / 1.4) - 0.5) * rough];
    const len = Math.hypot(...n);
    const [i, m] = [[x / d, -1.6 / d, z / d], n.map((k) => k / len)];
    const turn = 2 * dot(i, m);
    const r = i.map((k, j) => k - turn * m[j]!);
    r[1] = Math.max(r[1]!, 0.01);
    const its = Math.hypot(...r);
    return { d, roll, water, down: 1.6 / d, r: r.map((k) => k / its) as unknown as V3 };
  };
  const made = (p: V3, light: readonly number[], o: { standing?: number; known?: number; wetness?: number; on?: number; own?: V3 } = {}): number[] => {
    const { roll, water, down } = ray(p, o.standing);
    const much = share(water, down) * (o.wetness ?? 1) * (o.known ?? 1);
    const strip = 0.74 + 0.52 * ease(0.3, 0.54, roll);
    const c = screen((o.own ?? OWN).map((x, i) => x ** 2.2 * (1 - 0.21 * much) + light[i]! * strip * much));
    return inCircle(c, (o.on ?? 0) * (o.known ?? 1) * Math.min(1, 1.5 * (o.wetness ?? 1)));
  };
  const PLACES: readonly V3[] = Array.from({ length: 40 }, (_, i) => [((i * 3.7) % 9) - 4, 0, 2 + ((i * 5.3) % 23)]);
  const panes = glslProgram(WET_PANES_GLSL);

  it("mirrors 80% of the panes' light in the bands and the film the pass has, as far as the neons' light is known", () => {
    let lit = 0;
    const both = uniforms([{ ...PANE, half: 5, stone: 2 }, { ...PANE, x: -5, z: 14, half: 7, nx: 1 }]);
    for (const p of PLACES) for (const [standing, known, wetness] of [[0, 1, 1], [1, 1, 0.5], [0.5, 0.4, 1]] as const) {
      const { r, water } = ray(p, standing);
      const its = (panes.call("wetPanes", [[...p], [...r], water], both as unknown as Record<string, Value>).value as number[]).map((x) => 0.8 * x);
      lit += its[0]! > 0.1 ? 1 : 0;
      expect(street(p, { ...both, wetness }, standing, known), `${p.join()} ${standing}`).toEqual(made(p, its, { standing, known, wetness }).map((x) => near(x, 5)));
    }
    expect(lit).toBeGreaterThan(20);
  });

  it("mirrors a lamp where it stands, narrow across and drawn out up and down, 60% of its light", () => {
    const lamp: readonly [V3, V3] = [[1, 5.5, 16], [0.9, 0.7, 0.4]];
    const peak = { z: 0, much: 0 };
    for (let z = 1; z < 15; z += 0.5) for (const x of [0.2, 0.4, 0.8]) {
      const p: V3 = [x, 0, z];
      const { r, roll, d } = ray(p);
      const [ax, ay, az] = [1 - x, 5.5, 16 - z];
      const [far, level] = [Math.max(Math.hypot(ax, az), 0.1), Math.hypot(r[0], r[2])];
      const across = (ax * r[2] - az * r[0]) / (level * (0.12 + 0.02 * d + 0.1 * roll));
      const up = (r[1] / level - ay / far) / 0.22;
      const k = 0.6 * Math.exp(-across * across - up * up);
      const on = circle(far, ay) * (far < 2.65 ? 1 : 0);
      expect(street(p, lamps(lamp)), `${x} ${z}`).toEqual(made(p, lamp[1].map((c) => c * k), { on }).map((v) => near(v, 5)));
      if (k > peak.much) Object.assign(peak, { z, much: k });
    }
    // Where a mirror has it: 1.6 to 5.5 of the way.
    expect(Math.abs(peak.z - (16 * 1.6) / 7.1)).toBeLessThan(0.8);
    // Behind the eye's look there is none.
    expect(street([0, 0, 8], lamps([[0, 5.5, 4], [1, 1, 1]]))).toEqual(street([0, 0, 8]).map((x) => near(x)));
    // Nor of a lamp behind the eye that hangs as steep as the ray goes up the other way.
    expect(street([0, 0, 1.2], lamps([[0, 5.5, -2.9], [1, 1, 1]]))).toEqual(street([0, 0, 1.2]).map((x) => near(x)));
  });

  it("has the circle of every lamp, a dim one's as much weaker, all eight of them", () => {
    const p: V3 = [0.5, 0, 9];
    for (const [off, red, y] of [[0, 1, 6], [1.2, 0.1, 6], [2.2, 1, 6], [2.4, 1, 6], [0, 1, 3.2]] as const) {
      // Behind the place, so that it is not mirrored there as well.
      const on = circle(Math.max(off, 0.1), y) * Math.min(1, 4 * red);
      const black: readonly [V3, V3] = [[90, 6, 90], [0, 0, 0]];
      expect(street(p, lamps(...Array.from({ length: 7 }, () => black), [[0.5, y, 9 - off], [red, 0, 0]])), `${off} ${y}`).toEqual(made(p, [0, 0, 0], { on }).map((v) => near(v, 4)));
    }
  });

  it("has the circles dry with it from two thirds on", () => {
    const p: V3 = [0.5, 0, 9];
    for (const wetness of [0.1, 0.3, 0.6, 0.7]) expect(street(p, { ...lamps([[0.5, 6, 9], [1, 0, 0]]), wetness }), String(wetness)).toEqual(made(p, [0, 0, 0], { on: circle(0.1, 6), wetness }).map((v) => near(v, 4)));
  });

  describe("the thin streaks of the lights over the street", () => {
    const LIGHT = [0.5, 0.2, 0.35, 0.4] as const;
    const streak = (p: V3): number[] => {
      const { r, d, roll } = ray(p);
      const turn = Math.atan2(p[2], p[0]) * 37;
      const thin = (0.6 * noise(turn * 3.1, d * 0.35) + 0.55 * noise(turn, d * 0.16 + 7)) * (0.7 + 0.45 * roll);
      const [red, green, blue, a] = LIGHT.map((c) => c * c * 12) as [number, number, number, number];
      const its = dot([red, green, blue], EYES);
      const k = (ease(0.5, 0.95, thin) * 0.55 * (1 - ease(10, 26, d))) / (0.6 + a);
      expect(r[1]).toBeGreaterThan(0);
      return d < 26 ? [red, green, blue].map((c) => Math.max(0, its + 1.7 * (c - its)) * k) : [0, 0, 0];
    };

    it("are in the light of the air 5 m along the mirrored ray, clearer than it is, thin and in groups, gone at 26 m", () => {
      const read: number[][] = [];
      air = (at) => (read.push([...at]), [...LIGHT]);
      const much = PLACES.map((p) => {
        read.length = 0;
        const its = streak(p);
        expect(street(p), p.join()).toEqual(made(p, its).map((x) => near(x, 5)));
        const { r, d } = ray(p);
        if (d < 26) expect(read[0]).toEqual([near((p[0] + 5 * r[0]) / 256, 4), near((5 * r[1]) / 40, 4), near((p[2] + 5 * r[2]) / 256, 4)]);
        return its[0]!;
      });
      // Some of the street has them and most has none.
      expect(much.filter((x) => x > 0.05).length).toBeGreaterThan(3);
      expect(much.filter((x) => x < 0.02).length).toBeGreaterThan(10);
      read.length = 0;
      street([3, 0, 26]);
      expect(read).toEqual([]);
      air = () => [0, 0, 0, 0];
    });
  });

  it("is laid on the ground after the neons' light, on the wet ground alone, no farther than that light is known", () => {
    const pixel = (o: { wetness?: number; lite?: boolean; known?: number; ny?: number; selfLit?: number; field?: readonly [number, number]; code?: number }): number[] => {
      const p: V3 = [2.58, 0, 5.7];
      const ny = o.ny ?? 1;
      return toonPixel({ defines: [...GROUND, ...(o.lite === false ? [] : [WET_MIRROR_LITE])], with: { ...uniforms([{ ...PANE, color: [6, 0, 0] }]), vNormal: [Math.sqrt(1 - ny * ny), ny, 0], vWorldPos: [...p], cameraPosition: [0, 1.6, 0], vUV2: [o.code ?? 1, 0], vWater: [...(o.field ?? [5, 0.5])], wetness: o.wetness ?? 1, neonAt: [0, 12, 0, o.known ?? 1], selfLit: o.selfLit ?? 1, envStrength: 0 } }).slice(0, 3);
    };
    const redder = (o: Parameters<typeof pixel>[0]): boolean => pixel(o)[0]! > pixel({ ...o, lite: false })[0]! + 0.05;
    expect(redder({})).toBe(true);
    expect([redder({ wetness: 0.02 }), redder({ known: 0 }), redder({ selfLit: 0.5 }), redder({ field: [5, -1], code: 6 }), redder({ field: [5, -1], code: 1 })]).toEqual([false, false, false, false, true]);
    expect([0.59, 0.61].map((ny) => redder({ ny }))).toEqual([false, true]);
  });
});
