import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import { NEON_AIR, NEON_AIR_GLSL, NEON_AIR_SAMPLER, NEON_MIST_GLSL, NEON_STREET_LAMP_GLSL } from "../src/npr/neon-air";
import { NEON } from "../src/npr/neon-look";
import { ToonNeon } from "../src/npr/toon-neon";
import { WET_MIRROR } from "../src/npr/wet-mirror";
import { type Value, glslProgram } from "./glsl-functions";
import { hexOf } from "./neon-wall";
import { ease, mix } from "./wet-look";

/** The far end of the deptak under the wet look (ADR-0143, the model street's second part): its steam, the mist that hides what stands in it, and the moon's light on the wet stone. Each number from both sides, the shader's GLSL run on the CPU. */

const near = (v: number, digits = 5) => expect.closeTo(v, digits) as number;
type V3 = readonly [number, number, number];

describe("the steam out of the manholes", () => {
  /** Where (x, z) each stands and how tall it is (m). */
  const COLUMNS = [[350.6, -95.6, 3.4], [361, -90.6, 4.4], [387, -95.6, 5.2]] as const;
  const STREET = 0.7;
  let light: readonly number[] = [0, 0, 0, 0];
  let grain: (x: number, y: number) => number = () => 0.5;
  const read: number[][] = [];
  const program = glslProgram(`uniform sampler2D grains;\nfloat vnoise(vec2 p) { return texture2D(grains, p).r; }\n${NEON_AIR_GLSL}`, [NEON, NEON_AIR, WET_MIRROR], {
    texture: (_, at) => (read.push([...(at as number[])]), [...light]),
    texture2D: (_, at) => [grain(...(at as [number, number])), 0, 0, 0],
  });
  const call = (name: string, args: readonly Value[], eye: V3, time = 0, much = 1): number[] =>
    program.call(name, args, { neonMist: 0, neonTiles: 0, neonEye: [0, 0, 0, 0], neonPixel: [1, 1, 0, 0], gl_FragCoord: [0, 0, 0, 1], grains: 0, neonAir: [STREET, 8, 1, 96], neonSteam: [time, much, 0, 0], cameraPosition: [...eye] }).value as number[];
  /** Looked at along x from \`off\` metres before a column, \`up\` metres over its foot and \`aside\` of its middle line. */
  const card = (k: number, o: { off?: number; up?: number; aside?: number; behind?: number } = {}): number[] => {
    const [x, z, tall] = COLUMNS[k]!;
    const { off = 30, up = 1, aside = 0, behind = 50 } = o;
    return call("steamCard", [[1, 0, 0], off + behind, [x, z, tall]], [x - off, STREET - 0.1 + up, z + aside]);
  };
  const lit = (k: number, o: { off?: number; up?: number; aside?: number; behind?: number; time?: number } = {}): number[] => {
    const [x, z] = COLUMNS[k]!;
    const { off = 30, up = 1, aside = 0, behind = 50, time = 0 } = o;
    return call("steamLight", [[1, 0, 0], off + behind], [x - off, STREET - 0.1 + up, z + aside], time);
  };

  it("is as wide as 7% of its height at the foot and 39% at the top, leans over and ends at both", () => {
    for (const k of [0, 1, 2]) {
      const tall = COLUMNS[k]![2];
      for (const y of [0.01, 0.5, 0.99]) {
        const half = (0.07 + 0.32 * y) * tall;
        const lean = y * y * 0.5;
        expect(card(k, { up: y * tall, aside: lean })).toEqual([near(0), near(y), 1]);
        for (const side of [-1, 1]) {
          expect(card(k, { up: y * tall, aside: lean + 0.98 * side * half })).toEqual([near(0.98 * side), near(y), 1]);
          expect(card(k, { up: y * tall, aside: lean + 1.02 * side * half })).toEqual([0, 0, 0]);
        }
      }
      expect(card(k, { up: -0.01 })).toEqual([0, 0, 0]);
      expect(card(k, { up: 1.01 * tall })).toEqual([0, 0, 0]);
    }
  });

  it("is gone from 12 m on as the eye comes near, whole from 18, and goes out over 60 cm towards what is behind it", () => {
    expect([11.9, 13, 15, 17, 18.1].map((off) => card(0, { off })[2])).toEqual([0, ease(12, 18, 13), 0.5, ease(12, 18, 17), 1].map((v) => near(v)));
    expect([-1, 0, 0.15, 0.3, 0.6].map((behind) => card(0, { behind })[2])).toEqual([0, 0, ease(0, 0.6, 0.15), 0.5, 1].map((v) => near(v)));
  });

  it("stands at its three places and has 84% of the light round it, held back by its strength, and 56% of its own amber grey", () => {
    grain = () => 0.5;
    light = [0.3, 0.2, 0.4, 0.5];
    const [r, g, b, a] = light.map((c) => c * c * 12) as [number, number, number, number];
    const own = hexOf("#cc976c").map((c) => 0.56 * c ** 2.2);
    for (const k of [0, 1, 2]) {
      const [x, z, tall] = COLUMNS[k]!;
      const y = 1 / tall;
      // Its middle line, where the even grain leaves the most of it.
      const much = (1 - ease(-0.1, 1, 0)) * ease(0, 0.3, y) * (1 - ease(0.35, 1, y));
      read.length = 0;
      // Near behind it stands a wall, or the last column would be seen through the first.
      expect(lit(k, { aside: y * y * 0.5, behind: 5 })).toEqual([r, g, b].map((c, i) => near(much * ((c / (1 + 0.35 * a)) * 0.84 + own[i]!))));
      expect(read).toEqual([[near(x / 256, 3), near((STREET + 1) / 40, 3), near(z / 256, 3)]]);
    }
    // Between them there is none, and the light is not read.
    read.length = 0;
    expect(call("steamLight", [[1, 0, 0], 80], [320, STREET + 1, -93])).toEqual([0, 0, 0]);
    expect(read).toEqual([]);
  });

  it("is torn by three sizes of grain, rises by 45 cm a second and has no straight edge left", () => {
    light = [0, 0, 0, 0];
    grain = (x, y) => 0.5 + 0.5 * Math.sin(2.1 * x + 3.3 * y);
    const much = (up: number, x: number, time = 0): number => {
      const [cx, , tall] = COLUMNS[1];
      const y = up / tall;
      const at = [x * 2.5 + cx, y * tall * 0.9 - time * 0.405] as const;
      let n = 0.5 * grain(...at);
      n += 0.3 * grain(at[0] * 2.3 + n * 2, at[1] * 2.3 + n * 2);
      n += 0.2 * grain(at[0] * 5.1 + n * 3, at[1] * 5.1 + n * 3);
      const rim = Math.abs(x + 0.9 * (n - 0.5));
      return (1 - ease(-0.1, 1, rim + 1.3 * (0.5 - n))) * (1 - ease(0.55, 1, Math.abs(x))) * ease(0, 0.3, y) * (1 - ease(0.35, 1, y));
    };
    const own = 0.56 * hexOf("#cc976c")[0]! ** 2.2;
    const rows = [0.4, 1.2, 2, 2.8, 3.6].map((up) => [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((x) => {
      const y = up / COLUMNS[1][2];
      const aside = y * y * 0.5 + x * (0.07 + 0.32 * y) * COLUMNS[1][2];
      for (const time of [0, 1.7]) expect(lit(1, { up, aside, time })[0], `${up} ${x} ${time}`).toBeCloseTo(own * much(up, x, time), 5);
      return much(up, x);
    }));
    // Where it is half as strong as in its middle differs from height to height.
    expect(new Set(rows.slice(1, 4).map((row) => row.map((v) => (v > 0.15 ? 1 : 0)).join(""))).size).toBeGreaterThan(1);
  });

  it("is in the mist's light as much as there is of it where the eye is, and not at all without", () => {
    light = [0, 0, 0, 0];
    grain = () => 0.5;
    const [x, z] = COLUMNS[0];
    const at = (much: number): number => call("neonHaze", [[x + 20, STREET + 0.9, z], 50], [x - 30, STREET + 0.9, z], 0, much)[0]!;
    expect(at(0)).toBe(0);
    expect(at(1)).toBeGreaterThan(0.05);
    expect(at(0.5)).toBeCloseTo(at(1) / 2, 6);
  });
});

describe("how much steam there is", () => {
  const made = (lite = false) => {
    const neon = new ToonNeon(new Scene(new NullEngine()), true, lite, true);
    const now = (x: number, z: number, dt: number) => {
      let v = { x: 0, y: 0 };
      neon.update(dt, { x, z }, 0, Infinity, () => 0);
      neon.apply({ options: { defines: [NEON_AIR], samplers: [NEON_AIR_SAMPLER] }, setVector4: (name: string, to: typeof v) => name === "neonSteam" && (v = { ...to }) } as unknown as ShaderMaterial);
      return v;
    };
    return now;
  };

  it("is all of it up to 95 m off the nearest column and none from 120, on a computer alone", () => {
    const now = made();
    const at = (off: number): number => now(350.6 - off, -95.6, 0).y;
    expect([5, 94, 107.5, 121].map(at)).toEqual([1, 1, near(0.5), 0]);
    // The last column's other side.
    expect(now(387 + 94, -95.6, 0).y).toBe(1);
    expect(made(true)(350.6, -95.6, 0).y).toBe(0);
  });

  it("rises by the game's own seconds and begins again after ten minutes", () => {
    const now = made();
    expect(now(350, -95, 0.5).x).toBeCloseTo(0.5, 9);
    expect(now(350, -95, 0).x).toBeCloseTo(0.5, 9);
    expect(now(350, -95, 599).x).toBeCloseTo(599.5, 6);
    expect(now(350, -95, 1).x).toBeCloseTo(0.5, 6);
  });
});

describe("the mist over what stands in it", () => {
  const FILLED = 0.4;
  const text = (facade: string): string => `vec3 neonHaze(vec3 p, float d) { return vec3(0.0); }\nvec3 neonPane(vec3 haze, float own) { return vec3(0.5); }\nvec3 misted(vec3 color, vec3 vWorldPos, float dist, vec4 glass, float facadeGlow) {\n${NEON_MIST_GLSL}${facade}  return color;\n}`;
  const [plain, front, dry] = [[NEON_AIR, WET_MIRROR], [NEON_AIR, WET_MIRROR, NEON, "FACADE"], [NEON_AIR]].map((defines) => glslProgram(`uniform vec4 neonAir;\n${text("")}`, defines!));
  /** So much of a place \`dist\` metres off and \`high\` metres over the street is hidden. */
  const hidden = (o: { dist?: number; high?: number; steps?: number; night?: number; pane?: number; glow?: number } = {}, of = plain!): number[] =>
    (of.call("misted", [[FILLED, FILLED, FILLED], [0, 2 + (o.high ?? 1), 0], o.dist ?? 80, [0, 0, 0, o.pane ?? 0], o.glow ?? 0], { neonAir: [2, o.steps ?? 8, o.night ?? 1, 96] }).value as number[]).map((c) => 1 - c ** 2.2 / FILLED ** 2.2);

  it("hides 45% of it from 74 m on, from 48 m and under 24 m of height, whole under 10", () => {
    const of = (dist: number): number => 0.45 * ease(48, 74, dist);
    expect([40, 48.5, 61, 73, 75].map((dist) => hidden({ dist })[0])).toEqual([0, of(48.5), 0.225, of(73), 0.45].map((v) => near(v)));
    expect([9.9, 12, 17, 23, 24.1].map((high) => hidden({ high })[0])).toEqual([0.45, 0.45 * (1 - ease(10, 24, 12)), 0.225, 0.45 * (1 - ease(10, 24, 23)), 0].map((v) => near(v)));
  });

  it("does so by as much as it is night, under the wet look and on a computer alone", () => {
    expect([0, 0.5, 1].map((night) => hidden({ night })[0])).toEqual([0, 0.225, 0.45].map((v) => near(v)));
    expect([hidden({ steps: 3 })[0], hidden({ steps: 7 })[0], hidden({ steps: 8 })[0], hidden({}, dry!)[0]]).toEqual([0, 0, 0.45, 0].map((v) => near(v)));
  });

  it("leaves a dark pane far off the wall's mist, and lets it through the pane near by", () => {
    // Here a wall's mist is none and a pane's 0.5, so what a pane adds is told.
    const added = (dist: number, glow = 0): number => {
      const veil = ease(48, 74, dist);
      return FILLED ** 2.2 * (1 - hidden({ dist, pane: 1, glow }, front!)[0]!) - FILLED ** 2.2 * (1 - 0.45 * veil);
    };
    expect([20, 61, 80].map((dist) => added(dist))).toEqual([0.5, 0.25, 0].map((v) => near(v)));
    expect(added(20, 1)).toBeCloseTo(0, 5);
  });
});

describe("the moon on the wet street", () => {
  const program = glslProgram(`float neonKnown(vec3 p) { return p.x; }\nfloat band(float v) { return v; }\nvec4 moonOn(vec3 lit, float moon, float lamp) {\n${NEON_STREET_LAMP_GLSL}\n  return vec4(lit, moon);\n}`, [NEON, "MAP_GROUND", WET_MIRROR]);
  /** What the moon leaves of its light under its cast shadow \`cast\` (1: none), and what the stone is lit by. */
  const moon = (o: { cast?: number; known?: number; night?: number; wet?: number; shadows?: number } = {}): number[] => {
    const cast = o.cast ?? 0;
    return program.call("moonOn", [[0.5 + 0.8 * cast * 0.2, 0, 0], cast * 0.8, 1], { vWorldPos: [o.known ?? 1, 0, 0], selfLit: o.night ?? 1, shadowParams: [0, 0, o.shadows ?? 1], n: [0, 1, 0], sunDir: [0.6, 0.8, 0], moonCast: cast, sunColor: [0.2, 0, 0], sky: [0, 1, 0, 0], wetness: o.wet ?? 1 } as unknown as Record<string, Value>).value as number[];
  };

  it("has 30% of its cast shadow left by night and is even by 0.35 for the rest, as the stone is wet and the neons' light known", () => {
    for (const cast of [0, 0.4, 1]) for (const [o, share] of [[{}, 0.7], [{ wet: 0.5 }, 0.35], [{ known: 0.5 }, 0.35], [{ night: 0.75 }, 0.35], [{ known: 0 }, 0], [{ night: 0.5 }, 0], [{ wet: 0 }, 0]] as const) {
      const its = 0.8 * mix(cast, 0.35, share);
      expect(moon({ cast, ...o }), `${cast} ${JSON.stringify(o)}`).toEqual([near(0.5 + 0.2 * its), 0, 0, near(its)]);
    }
  });

  it("is as it was where no shadow is cast", () => {
    for (const cast of [0, 1]) expect(moon({ cast, shadows: 0 })).toEqual([near(0.5 + 0.16 * cast), 0, 0, near(0.8 * cast)]);
  });
});
