import { describe, expect, it } from "vitest";
import { DUSK, DUSK_GLSL, DUSK_LOOK, DUSK_WALL_GLSL } from "../src/npr/dusk-look";
import { NEON } from "../src/npr/neon-look";
import { shopLight, shopLine, shopWide } from "../src/npr/shop-fronts";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { ROOMS, ROOMS_GLSL } from "../src/npr/toon-rooms";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { seedBin, wallMeta } from "../src/renderer/mapcity/facade-frame";
import { functionText, glslProgram } from "./glsl-functions";

/** The shop fronts' lights and shutters among the neons (ADR-0143 P1d-2): the same in the shaders and for the light in the air. */

const near = (v: number, digits = 5) => expect.closeTo(v, digits) as number;
const LIGHTS = { cyan: [0.35, 0.92, 1], pink: [0.9, 0.28, 0.66], green: [0.75, 1, 0.6], warm: [1, 0.8, 0.52] } as const;
const nameOf = (light: readonly number[] | null): string => (light ? Object.entries(LIGHTS).find(([, l]) => l.every((v, i) => v === light[i]))![0][0]! : "-");
/** The fronts along a wall by their lights' first letters, a shutter `-`. */
const row = (bin: number, count = 12): string => Array.from({ length: count }, (_, c) => nameOf(shopLight((bin + 0.5) / 256, c))).join("");

const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
const parts = ["float facadeMaterial(", "void facadeDecode(", "float facadeWindow(", "vec4 facadeGlass("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
const [neons, today] = [[NEON], []].map((d) => glslProgram(helpers + DUSK_GLSL + parts + DUSK_WALL_GLSL + ROOMS_GLSL, ["FACADE", DUSK, ROOMS, ...d])) as [ReturnType<typeof glslProgram>, ReturnType<typeof glslProgram>];
const SHOP = 8;
const SEEDS = [0, 1, 7, 20, 41, 77, 105, 128, 160, 199, 255].map((bin) => (bin + 0.5) / 256);
const FRONTS = SEEDS.flatMap((seed) => Array.from({ length: 12 }, (_, c) => ({ seed, c })));
const metaOf = (seed: number): number[] => [...wallMeta(3.2, 3, 1 + SHOP, seed)];
/** A place in a front's pane, off its frame and its shelves. */
const inPane = (seed: number, c: number): number[] => [3 * shopWide(seed) * (c + 0.3), 1.6];
const pane = (p: typeof neons, seed: number, c: number, night: number): number[] => p.call("facadeGlass", [inPane(seed, c), metaOf(seed), [0, 0, 1], [0, 0, 1], 6, night, 0], { duskNow: [night, 0, 0, 0], vWorldPos: [0, 0, 0] }).value as number[];
const over = (c: readonly number[]): number[] => c.slice(0, 3).map((v) => v / Math.max(c[0]!, c[1]!, c[2]!));

describe("the lights of the shop fronts among the neons", () => {
  it("are one to a front, by the house's seed: the accepted picture's streets", () => {
    expect([0, 1, 7, 20, 41, 105, 199, 255].map((bin) => row(bin))).toEqual(["ww-ww-wwww-g", "pw-ww-wwcc-c", "cccccww-ww-w", "p-pcccccc-cc", "-gpwpwww-ww-", "gg-gggpwpw-w", "pw-ww-wccccc", "gg-wpwwwww-c"]);
  });

  it("are shut one in five, and warm, cyan, green and pink ones in that order", () => {
    const all = Array.from({ length: 256 }, (_, bin) => row(bin, 20)).join("");
    const share = (letter: string): number => all.split(letter).length / all.length;
    expect([..."-wcgp"].map(share)).toEqual([0.2, 0.47, 0.14, 0.13, 0.064].map((v) => near(v, 1)));
    // Never two pink ones side by side: the house would be all pink.
    expect(all).not.toMatch(/pp/);
  });

  it("are as wide as the shader has the fronts: a bay or two by the seed", () => {
    expect(SEEDS.map(shopWide)).toEqual(SEEDS.map((seed) => ((seed * 3.1) % 1 > 0.5 ? 1 : 2)));
    expect(new Set(SEEDS.map(shopWide))).toEqual(new Set([1, 2]));
  });
});

describe("a front's pane", () => {
  it("has the light the air before it is given, or its shutter down", () => {
    for (const { seed, c } of FRONTS) {
      const [light, glass] = [shopLight(seed, c), pane(neons, seed, c, 1)];
      if (light) expect(over(glass), `${seed} ${c}`).toEqual(over(light).map((v) => near(v)));
      else expect(glass[2]! / glass[0]!, `${seed} ${c}`).toBeCloseTo(0.14 / 0.11, 5);
    }
  });

  it("goes over to it in the evening, each at its own hour: none before 35% of the night, all from 65%", () => {
    const same = (night: number, p: typeof neons, q: typeof neons, at = night): number => FRONTS.filter(({ seed, c }) => over(pane(p, seed, c, night)).every((v, i) => Math.abs(v - over(pane(q, seed, c, at))[i]!) < 1e-6)).length;
    expect(same(0, neons, today)).toBe(FRONTS.length);
    expect(same(0.349, neons, today)).toBe(FRONTS.length);
    const lit = FRONTS.filter(({ seed, c }) => shopLight(seed, c)).length;
    const own = (night: number): number => FRONTS.filter(({ seed, c }) => {
      const light = shopLight(seed, c);
      // By night the pane's dark glass is still in the light's colour a little.
      const [open, glass] = [pane(neons, seed, c, 1), pane(neons, seed, c, night)];
      return light !== null && over(glass).every((v, i) => Math.abs(v - over(open)[i]!) < 0.05);
    }).length;
    expect(own(0.651)).toBe(lit);
    expect(own(0.45)).toBeLessThan(0.8 * lit);
    expect(own(0.45)).toBeLessThan(own(0.55));
    expect(own(0.55)).toBeLessThan(lit);
    // Some of the old rolls change: the player's own fronts are others.
    expect(same(1, neons, today)).toBeLessThan(0.7 * FRONTS.length);
  });

  it("throws that light on its own wall, and none from a shutter", () => {
    for (const { seed, c } of FRONTS) {
      const [x] = [3 * shopWide(seed) * (c + 0.5)];
      const spill = neons.call("shopSpill", [[x, 1], metaOf(seed)], { duskNow: [1, 0, 0, 0], vWorldPos: [0, 0, 0] }).value as number[];
      expect(spill, `${seed} ${c}`).toEqual((shopLight(seed, c) ?? [0, 0, 0]).map((v) => near(v * 1.8 * DUSK_LOOK.spill.gain, 4)));
    }
  });

  it("has the room behind it in that light, and none behind its shutter", () => {
    const room = (seed: number, c: number, y: number): { now: number[]; glass: number[] } => {
      const [q, meta] = [[3 * shopWide(seed) * (c + 0.3), y], metaOf(seed)];
      const glass = neons.call("facadeGlass", [q, meta, [0, 0, 1], [0, 0, 1], 6, 1, 0], { vWorldPos: [0, 0, 0], duskNow: [1, 0, 0, 0] });
      const now = neons.call("facadeRoom", [glass.value, [0.3, 0.3, 0.3], q, meta, [0, 0, 1], [0, 0, 1], [1, 0, 0], 6, 1, glass.out["glow"]!], { fogColor: [0.1, 0.09, 0.15], duskNow: [1, 0, 0, 0], vWorldPos: [0, 0, 0] }).value as number[];
      return { now, glass: (glass.value as number[]).slice(0, 3) };
    };
    const mean: Record<string, number[]> = {};
    for (const { seed, c } of FRONTS) {
      const ys = [0.9, 1.2, 1.6, 1.9, 2.2];
      if (!shopLight(seed, c)) for (const y of ys) expect(room(seed, c, y).now).toEqual(room(seed, c, y).glass.map((v) => near(v)));
      else for (const y of ys) (mean[nameOf(shopLight(seed, c))] ??= [0, 0, 0]).forEach((_, i, all) => (all[i]! += room(seed, c, y).now[i]!));
    }
    // By its light a room is redder or bluer.
    const red = (name: string): number => mean[name]![0]! / mean[name]![1]!;
    expect(red("p")).toBeGreaterThan(1.4 * red("w"));
    expect(red("w")).toBeGreaterThan(1.1 * red("g"));
    expect(red("g")).toBeGreaterThan(1.1 * red("c"));
  });
});

describe("a line of the shaders that rolls a front", () => {
  const LINE = "    float h = hash(vec2(c, seed * 53.0));";

  it("is today's without the neons", () => {
    for (const night of [undefined, "night"]) expect(shopLine(LINE, night)).toContain(`#else\n${LINE}\n#endif`);
  });

  it("rolls the same for a seed anywhere in its bin", () => {
    const h = glslProgram(`${helpers}\nfloat roll(float c, float seed) {\n${shopLine(LINE)}\n  return h;\n}`, [NEON]);
    for (const seed of [0.41, 0.77]) expect(h.call("roll", [3, seed], { vWorldPos: [0, 0, 0] }).value).toBe(h.call("roll", [3, seedBin(seed)], { vWorldPos: [0, 0, 0] }).value);
  });
});
