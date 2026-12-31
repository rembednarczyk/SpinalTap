import { describe, expect, it } from "vitest";
import { PLATE_MARK, SUPER_SKIN, SUPER_SKIN_GLSL, plateMark } from "../src/npr/super-skin";
import { PANES, PANE_MARK, SUPER_MARK } from "../src/npr/toon-panes";
import { ROOMS_GLSL } from "../src/npr/toon-rooms";
import { WALL_WEAR, WALL_WEAR_GLSL, WORN, WORN_LITE } from "../src/npr/wall-wear";
import { type SuperType, rgb, superColors } from "../src/renderer/mapcity/superstructure/colors";
import { type Value, functionText, glslProgram } from "./glsl-functions";
import { built, houses } from "./superstructure-kinds";
import { drawn, testSite } from "./superstructure-load";
import { toonPixel } from "./toon-pixel";

/** The painted walls of the superstructures of 2077 (`npr/super-skin.ts`, ADR-0143 P3a-3), their shader run on the CPU, the wear's noises made up by the test. */

type Vec = readonly number[];
let noise: readonly [number, number] = [0, 0];
let looks: number[][] = [];
const extern = {
  texture2D: (_: Value, at: Value): Value => {
    looks.push(at as number[]);
    return [noise[0], noise[1], 0, 0];
  },
};
/** The skin, and what it leaves for the neons and the mist (`wearLit`): how much of the wall has a hue of its own, that hue and its light over the wall's. */
const KEEPS = `\nfloat keepsShare(vec3 paint, vec2 q, vec2 meta, float dist, float night, float sun) {\n  superSkin(paint, q, meta, dist, night, sun);\n  return wearBare;\n}\nvec4 keepsHue(vec3 paint, vec2 q, vec2 meta, float dist, float night, float sun) {\n  superSkin(paint, q, meta, dist, night, sun);\n  return vec4(wearBrick, wearKiln);\n}\n`;
const HELPERS = `float wearBare = 0.0;\nvec3 wearBrick = vec3(1.0);\nfloat wearKiln = 1.0;\n${functionText(WALL_WEAR_GLSL, "void wearKeep(")}\nfloat hash(vec2 p) {\n  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);\n}\n${["float cut(", "float span(", "float clear(", "float calm("].map((s) => functionText(ROOMS_GLSL, s)).join("\n")}\n`;
const programs = { plain: [], worn: [WORN], lite: [WORN, WORN_LITE] } as const;
const ran = Object.fromEntries(Object.entries(programs).map(([name, defines]) => [name, glslProgram(HELPERS + SUPER_SKIN_GLSL + KEEPS, defines, extern)]));

const fract = (x: number): number => x - Math.floor(x);
const hash = (x: number, y: number): number => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const luma = (c: Vec): number => 0.3 * c[0]! + 0.59 * c[1]! + 0.11 * c[2]!;
const [WIDE, HIGH] = [1.15, 1.7];
const NAVY = [0.24, 0.27, 0.4];
const PLUM = [0.42, 0.23, 0.3];
/** No storey over the rows of the plates here. */
const SEED = 0.3;
const HOUSE = Math.floor(SEED * 256);

interface At {
  readonly paint?: Vec;
  readonly meta?: number;
  readonly dist?: number;
  readonly night?: number;
  readonly sun?: number;
  /** The patches' noise and the streaks'. */
  readonly noise?: readonly [number, number];
  readonly as?: keyof typeof programs;
}
const run = (what: string, q: Vec, { paint = NAVY, meta = plateMark(), dist = 2, night = 1, sun = 1, noise: n = [0, 0], as = "worn" }: At = {}): Value => {
  noise = n;
  looks = [];
  return ran[as]!.call(what, [[...paint], [...q], [meta, SEED], dist, night, sun], { wearSampler: 1 }).value;
};
const skin = (q: Vec, o: At = {}): number[] => run("superSkin", q, o) as number[];
/** A plate by its place in the laying, x metres from its left edge and y over its foot. */
const plate = (col: number, row: number, x: number, y: number): Vec => [(col - 0.5 * (row % 2)) * WIDE + x, row * HIGH + y];
/** What a plate draws of itself: `salt` 3 its tone, 17 whether another house's, 29 how far its rust runs, 41 its cabinet. */
const own = (col: number, row: number, salt: number): number => hash(col + HOUSE * 3 + salt, row + HOUSE + salt);
/** The first plate that is as asked, from the tenth row up. */
const find = (is: (col: number, row: number) => boolean): readonly [number, number] => {
  for (let i = 0; i < 40_000; i++) {
    const [col, row] = [i % 200, 10 + Math.floor(i / 200)];
    if (is(col, row)) return [col, row];
  }
  throw new Error("no such plate");
};
/** A plate of its wall's own paint in the middle tone, with no cabinet, its rust running so far (of 1). */
const even = (run: number, by = 0.02) => find((c, r) => own(c, r, 3) > 0.32 && own(c, r, 3) < 0.72 && own(c, r, 17) > 0.2 && own(c, r, 41) > 0.2 && Math.abs(own(c, r, 29) - run) < by);

describe("the mark of a plated wall", () => {
  it("tells the row over the top one, at most the thirtieth, and whether cabinets hang on it, inside the plates' own quarter to three", () => {
    expect(plateMark(0)).toBeCloseTo(0.26, 9);
    expect(plateMark(7)).toBeCloseTo(0.288, 9);
    expect(plateMark(7, true)).toBeCloseTo(0.288 + 0.128, 9);
    expect(plateMark()).toBeCloseTo(0.26 + 31 * 0.004, 9);
    expect(plateMark(30)).toBeLessThan(plateMark());
    for (const far of [31, 32, 90]) expect(plateMark(far)).toBe(plateMark());
    expect(plateMark(-3)).toBe(plateMark(0));
    expect(plateMark(0)).toBeGreaterThan(0.25);
    expect(plateMark(31, true)).toBeLessThan(0.75);
  });

  it("makes plates of the walls inside it alone", () => {
    const rough = (meta: number) => Math.min(...[0, 1, 2, 3].map((x) => luma(skin(plate(x, 12, 0, 0.8), { meta })))) / luma(NAVY);
    expect(rough(0.24)).toBeCloseTo(1, 6);
    expect(rough(0.76)).toBeCloseTo(1, 6);
    expect(rough(0.26)).toBeLessThan(0.5);
    expect(rough(0.74)).toBeLessThan(0.5);
  });
});

describe("the plates", () => {
  it("are in three tones, three tenths dark and a quarter light, one in seven of another house's colour", () => {
    const [tones, colors] = [new Map<string, number>(), new Map<string, number>()];
    const N = 3000;
    for (let i = 0; i < N; i++) {
      const c = skin(plate(i % 60, 10 + Math.floor(i / 60), 0.6, 0.8), { paint: [0.3, 0.3, 0.3] });
      const grey = Math.max(...c) - Math.min(...c) < 1e-9;
      if (grey) tones.set((c[0]! / 0.3).toFixed(3), (tones.get((c[0]! / 0.3).toFixed(3)) ?? 0) + 1);
      else {
        const card = SUPER_SKIN.colors.find((h) => rgb(h).every((x, k) => Math.abs(c[k]! / c[0]! - x / rgb(h)[0]) < 1e-3));
        colors.set(card ?? "?", (colors.get(card ?? "?") ?? 0) + 1);
      }
    }
    // By night the power of 1.7 pulls the tones apart.
    const by = [0.8, 1, 1.22].map((t) => (t ** 1.7).toFixed(3));
    expect([...tones.keys()].sort()).toEqual(by);
    const all = [...tones.values()].reduce((a, b) => a + b, 0);
    [0.3, 0.44, 0.26].forEach((share, k) => expect(Math.abs(tones.get(by[k]!)! / all - share), by[k]).toBeLessThan(0.03));
    expect(Math.abs(1 - all / N - 0.14)).toBeLessThan(0.02);
    expect([...colors.keys()].sort()).toEqual(["#36585c", "#3c4668", "#6a3a4c"]);
    for (const n of colors.values()) expect(n / (N - all)).toBeGreaterThan(0.25);
    // By day the tones are the vision's own.
    const light = find((c, r) => own(c, r, 3) > 0.76 && own(c, r, 17) > 0.2);
    expect(luma(skin(plate(...light, 0.6, 0.8), { night: 0 })) / luma(skin([0, 0], { meta: 0, night: 0 }))).toBeCloseTo(1.22, 3);
  });

  it("put in from another house are never of the wall's own colour, by night and by day", () => {
    for (const night of [1, 0]) for (const hex of SUPER_SKIN.colors) {
      const paint = superColors("akwedukt", "#000000", hex, hex).accent.map((x) => x * 0.85);
      let odd = 0;
      for (let i = 0; i < 400; i++) {
        const [c, r] = [i % 40, 10 + Math.floor(i / 40)];
        if (own(c, r, 17) >= 0.14) continue;
        odd++;
        const wall = skin([0, 0], { paint, night, meta: 0 });
        const got = skin(plate(c, r, 0.6, 0.8), { paint, night });
        const [a, b] = [got, wall].map((v) => v.map((x) => x / Math.hypot(...v)));
        expect(Math.hypot(...a!.map((x, k) => x - b![k]!)), `${hex} ${c} ${r} ${night}`).toBeGreaterThan(0.15);
      }
      expect(odd).toBeGreaterThan(30);
    }
  });

  it("put in from another house are as much lighter by day as the wall round them", () => {
    const at = find((c, r) => own(c, r, 17) < 0.13);
    for (const sun of [1, -1]) {
      const [day, night] = [0, 1].map((n) => luma(skin(plate(...at, 0.6, 0.8), { night: n, sun })));
      const tone = own(...at, 3) < 0.3 ? 0.8 : own(...at, 3) < 0.74 ? 1 : 1.22;
      expect(day! / tone / (night! / tone ** 1.7), `${sun}`).toBeCloseTo(sun > 0 ? 1.45 : 1.75, 3);
    }
  });

  it("have a dark seam 2.8 cm wide, a lit edge over it and rivets every 28 cm by an upright one", () => {
    const at = even(0.5);
    const k = (x: number, y: number) => luma(skin(plate(...at, x, y), { dist: 0.5, night: 0 })) / luma(skin(plate(...at, 0.6, 0.8), { dist: 0.5, night: 0 }));
    expect(k(0.011, 0.8)).toBeCloseTo(0.4, 2);
    expect(k(0.017, 0.8)).toBeCloseTo(1, 2);
    expect(k(0.6, 0.011)).toBeCloseTo(0.4, 2);
    expect(k(0.6, 0.02)).toBeCloseTo(1.35, 2);
    expect(k(0.6, 0.038)).toBeCloseTo(1.35, 2);
    expect(k(0.6, 0.046)).toBeCloseTo(1, 2);
    for (const x of [0.075, WIDE - 0.075]) for (const y of [2.5, 3.5]) {
      expect(k(x, y * 0.283)).toBeCloseTo(1.4, 2);
      expect(k(x + 0.0145, y * 0.283)).toBeCloseTo(1.4, 2);
      expect(k(x + 0.0195, y * 0.283)).toBeCloseTo(1, 2);
      expect(k(x, (y + 0.5) * 0.283)).toBeCloseTo(1, 2);
    }
  });

  it("lose the seams between ninety metres and a hundred and fifty, the tones at the last", () => {
    const at = even(0.5);
    const seam = (dist: number) => luma(skin(plate(...at, 0.6, 0.8), { dist, noise: [1, 1] })) / luma(NAVY) - 1;
    const near = seam(89);
    expect(Math.abs(near)).toBeGreaterThan(0.1);
    expect(seam(120) / near).toBeCloseTo(0.5, 1);
    expect(seam(105) / near).toBeGreaterThan(0.7);
    expect(seam(135) / near).toBeLessThan(0.3);
    expect(seam(151)).toBeCloseTo(0, 6);
    // A dark plate is dark while 0.4 m of it is four pixels, and even with its wall once it is two.
    const dark = find((c, r) => own(c, r, 3) < 0.28 && own(c, r, 17) > 0.2);
    const tone = (dist: number) => luma(skin(plate(...dark, 0.6, 0.8), { dist })) / luma(skin(plate(...at, 0.6, 0.8), { dist }));
    expect(tone(60)).toBeCloseTo(0.8 ** 1.7, 2);
    expect(tone(126)).toBeCloseTo(1, 2);
  });
});

it("the numbers are written as the shader's language wants them", () => {
  expect(SUPER_SKIN_GLSL).toContain("vec2(1.2, 8.0)");
  expect(SUPER_SKIN_GLSL).not.toMatch(/undefined|NaN/);
});

describe("a wall by day", () => {
  it("is 1.45 times as light in the sun and 1.75 times turned from it, so the shade was the darkest thing of the noon, and 1.35 further from its grey", () => {
    const day = (sun: number, paint: Vec = [0.3, 0.3, 0.3]) => skin([2, 2], { meta: 0, night: 0, sun, paint });
    for (const sun of [0.21, 0.6, 1]) expect(day(sun)[0]!).toBeCloseTo(0.3 * 1.45, 6);
    for (const sun of [-0.21, -0.6, -1]) expect(day(sun)[0]!).toBeCloseTo(0.3 * 1.75, 6);
    expect(day(0)[0]!).toBeCloseTo(0.3 * 1.6, 6);
    expect(day(0.15)[0]!).toBeGreaterThan(0.3 * 1.4505);
    expect(day(-0.15)[0]!).toBeLessThan(0.3 * 1.7495);
    const c = day(1, NAVY);
    const grey = luma(NAVY);
    NAVY.forEach((x, k) => expect(c[k]!).toBeCloseTo((grey + (x - grey) * 1.35) * 1.45, 6));
    // By night neither: the wall's own paint.
    for (const sun of [-1, 1]) skin([2, 2], { meta: 0, sun }).forEach((x, k) => expect(x).toBeCloseTo(NAVY[k]!, 9));
  });
});

/** The least of the streaks' noise at which a plate is rusty there; `patch` the other noise. */
const rustFrom = (at: readonly [number, number], x: number, y: number, o: At = {}, patch = 0.4): number => {
  let [lo, hi] = [0, 2];
  const bare = skin(plate(...at, x, y), { ...o, noise: [0, 0] });
  for (let i = 0; i < 16; i++) {
    const g = (lo + hi) / 2;
    const got = skin(plate(...at, x, y), { ...o, noise: [patch, g] });
    // Half the way from the bare plate to the rust.
    const full = skin(plate(...at, x, y), { ...o, noise: [patch, 0.79 / 0.7 + 1] });
    if (Math.abs(luma(got) - luma(bare)) > 0.5 * Math.abs(luma(full) - luma(bare))) hi = g;
    else lo = g;
  }
  return hi;
};

describe("the rust", () => {
  /** What the two noises must come to: from 0.66 on, less what the place gives. */
  const need = (gives: number, patch = 0.4): number => (0.66 - gives - 0.35 * patch) / 0.7;
  const O = { dist: 0.5 };

  it("is thickest under a seam, far less in the open plate, the more where it runs far", () => {
    for (const run of [0.1, 0.5, 0.9]) {
      const at = even(run);
      const own2 = own(...at, 29);
      expect(rustFrom(at, 0.6, HIGH - 0.0145, O), `under a seam ${run}`).toBeCloseTo(need(0.07 - 0.13 * (1 - own2)), 1);
      expect(rustFrom(at, 0.6, 0.1, O), `in the open ${run}`).toBeCloseTo(need(-0.32), 2);
      // Half the way at half of the plate's own run: from 0.25 m to a metre and a half.
      const half = (0.25 + 1.25 * own2) / 2;
      const [top, low] = [0.07 - 0.13 * (1 - own2), -0.32];
      expect(rustFrom(at, 0.6, HIGH - half, O), `half way ${run}`).toBeCloseTo(need((top + low) / 2), 2);
    }
    expect(rustFrom(even(0.5), 0.6, 0.1, O, 1)).toBeCloseTo(need(-0.32, 1), 2);
  });

  it("is more under the wall's top edge, in its top row alone", () => {
    const at = even(0.98);
    const from = (top?: number) => rustFrom(at, 0.6, HIGH - 0.06, { ...O, meta: plateMark(top) });
    expect(from() - from(at[1] + 1)).toBeCloseTo((0.09 - 0.07) / 0.7, 2);
    expect(from(at[1] + 2)).toBeCloseTo(from(), 6);
  });

  it("is laid in streaks 1.2 m by 8 and patches of 4, of another part of the noise on each plate", () => {
    const at = even(0.5);
    const uv = (x: number, y: number) => {
      skin(plate(...at, x, y));
      return looks.map((l) => [...l]);
    };
    const [a, b, c] = [uv(0.4, 0.5), uv(0.6, 0.5), uv(0.4, 0.9)];
    expect(a).toHaveLength(2);
    expect(0.2 / (b[0]![0]! - a[0]![0]!)).toBeCloseTo(1.2, 6);
    expect(0.4 / (c[0]![1]! - a[0]![1]!)).toBeCloseTo(8, 6);
    expect(0.2 / (b[1]![0]! - a[1]![0]!)).toBeCloseTo(4, 6);
    expect(0.4 / (c[1]![1]! - a[1]![1]!)).toBeCloseTo(4, 6);
    // Over a seam the noise starts elsewhere.
    skin(plate(at[0] + 1, at[1], 0.4, 0.5));
    expect(Math.abs((looks[0]![0]! - a[0]![0]!) * 1.2 - WIDE)).toBeGreaterThan(0.05);
  });

  it("is the card's brown, its oldest darker, warm by night, a fifth lighter over a plum wall, and lighter by day", () => {
    const at = even(0.5);
    const rust = (o: At) => skin(plate(...at, 0.6, 0.8), { ...O, noise: [0, 1.8], ...o });
    // Between 0.66 of the sum and 0.8.
    const fresh = (o: At) => skin(plate(...at, 0.6, 0.1), { ...O, noise: [0, (0.73 + 0.32) / 0.7], ...o });
    const card = rgb("#7a4436");
    const calm = card.map((x) => luma(card) + (x - luma(card)) * 0.76);
    fresh({ night: 0 }).forEach((x, k) => expect(x).toBeCloseTo(calm[k]! * 1.8, 5));
    const night = fresh({});
    [2.7, 1.9, 0.25].forEach((x, k) => expect(night[k]!).toBeCloseTo(calm[k]! * x, 5));
    fresh({ paint: PLUM }).forEach((x, k) => expect(x / night[k]!).toBeCloseTo(1.2, 5));
    fresh({ paint: PLUM, night: 0 }).forEach((x, k) => expect(x).toBeCloseTo(calm[k]! * 1.8, 5));
    rust({}).forEach((x, k) => expect(x / night[k]!).toBeCloseTo(0.72, 5));
    // The old one from 0.8 of the sum on.
    const sum = (s: number) => skin(plate(...at, 0.6, 0.1), { ...O, noise: [0, (s + 0.32) / 0.7] })[0]! / night[0]!;
    expect(sum(0.78)).toBeCloseTo(1, 3);
    expect(sum(0.82)).toBeCloseTo(0.72, 3);
    // Not without the wear's textures.
    expect(skin(plate(...at, 0.6, 0.8), { ...O, as: "plain", noise: [1, 1.6] })).toEqual(skin(plate(...at, 0.6, 0.8), { ...O, noise: [0, 0] }));
    expect(looks.length).toBeGreaterThan(0);
  });
});

describe("the hue of the rust", () => {
  it("is its own under the neons, which paint a wall in the one hue of its house, and a little lighter than their knee leaves it", () => {
    const at = plate(...even(0.5), 0.6, 0.8);
    const share = (o: At) => run("keepsShare", at, { dist: 0.5, ...o }) as number;
    expect(share({ noise: [0, 1.8] })).toBeCloseTo(1, 6);
    expect(share({ noise: [0, 0] })).toBe(0);
    // It fades with the rust.
    expect(share({ noise: [0, 1.8], dist: 120 })).toBeCloseTo(0.5, 6);
    const [r, g, b, light] = run("keepsHue", at, { noise: [0, 1.8] }) as number[];
    [r!, g!, b!].forEach((x, k) => expect(x).toBeCloseTo(rgb("#7a4436")[k]!, 5));
    expect(light! * WALL_WEAR.brick.night).toBeCloseTo(1.15, 5);
    expect((run("keepsHue", at, {}) as number[])[3]).toBe(1);
    // Under a cabinet none is left.
    const box = find((c, r2) => own(c, r2, 41) < 0.12);
    const under = plate(...box, WIDE / 2 - 0.1, HIGH * 0.52);
    const rusty = { dist: 0.5, noise: [0, 2] } as const;
    expect(run("keepsShare", under, { ...rusty, meta: plateMark(undefined, true) })).toBeCloseTo(0, 6);
    expect(run("keepsShare", under, rusty)).toBeCloseTo(1, 6);
  });

  it("goes through the program: on a navy wall at night it is brown, not the violet of the house", () => {
    const defines = ["FACADE", "UV1", "UV2", "VERTEXCOLOR", "DRESS_FLAGS", PANES, "NEON", "DUSK", WORN];
    const at = plate(...even(0.5), 0.6, 0.8);
    const c = toonPixel({ defines, wear: [0, 1.8, 0, 0], with: { vUV: [...at], vUV2: [plateMark(), SEED], vColor: [...NAVY, SUPER_MARK], duskNow: [1, 0, 0, 0], neonField: 9, neonAt: [0, 12, 0, 1] } });
    expect(c[0]!).toBeGreaterThan(1.5 * c[2]!);
    expect(c[1]!).toBeGreaterThan(c[2]!);
  });
});

describe("the cabinets", () => {
  const GEAR = plateMark(undefined, true);
  const box = find((c, r) => own(c, r, 41) < 0.12 && own(c, r, 17) > 0.2 && own(c, r, 3) > 0.32 && own(c, r, 3) < 0.72);
  const middle = [WIDE / 2, HIGH * 0.52] as const;
  const at = (x: number, y: number, o: At = {}, p = box) => skin(plate(...p, middle[0] + x, middle[1] + y), { meta: GEAR, dist: 0.5, night: 0, ...o });
  const on = (x: number, y: number, o: At = {}, p = box) => Math.max(...at(x, y, o, p).map((v, k) => Math.abs(v - at(x, y, { ...o, meta: plateMark() }, p)[k]!))) > 1e-6;

  it("hang on the walls marked for them, not on a phone, 46 cm by 66", () => {
    expect(on(-0.1, 0)).toBe(true);
    expect(on(-0.1, 0, { as: "lite" })).toBe(false);
    for (const s of [-1, 1]) {
      expect(on(s * 0.225, 0.3)).toBe(true);
      expect(on(0.1, s * 0.325)).toBe(true);
    }
    expect(on(-0.235, 0.3)).toBe(false);
    expect(on(0.1, 0.335)).toBe(false);
    // Its shadow falls right and down of it.
    expect(luma(at(0.25, 0)) / luma(at(0.25, 0, { meta: plateMark() }))).toBeCloseTo(0.45, 2);
    expect(on(0.27, 0)).toBe(false);
    expect(luma(at(0.1, -0.36)) / luma(at(0.1, -0.36, { meta: plateMark() }))).toBeCloseTo(0.45, 2);
    expect(on(0.1, -0.385)).toBe(false);
    // The box lighter than the wall round it by 1.35.
    const [wall, body] = [skin([0, 0], { meta: 0, night: 0 }), at(0.15, 0)];
    expect(luma(body) / luma(wall)).toBeCloseTo(1.35, 2);
  });

  it("have a dark rim of 14 mm, a door's gap 15 mm wide and a lit top, and from a pixel of 5 cm to one of 10 they fade", () => {
    const body = luma(at(0.15, 0));
    const rim = (x: number, y: number) => luma(at(x, y)) / body;
    expect(rim(0.222, 0)).toBeCloseTo(0.4, 2);
    expect(rim(0.21, 0)).toBeCloseTo(1, 2);
    expect(rim(0.0675, 0)).toBeCloseTo(0.4, 2);
    for (const x of [0.055, 0.08]) expect(rim(x, 0), `${x}`).toBeCloseTo(1, 2);
    expect(rim(0.15, 0.3)).toBeCloseTo(1.5, 2);
    expect(rim(0.15, 0.28)).toBeCloseTo(1, 2);
    // How much of it there is by the size of a pixel.
    const box = (px: number) => luma(at(-0.1, -0.1, { dist: px / 0.0016 }));
    expect(on(-0.1, -0.1, { dist: 0.095 / 0.0016 })).toBe(true);
    expect(on(-0.1, -0.1, { dist: 0.105 / 0.0016 })).toBe(false);
    expect(box(0.049)).toBeCloseTo(box(0.03), 6);
    expect(box(0.06)).toBeLessThan(0.97 * box(0.03));
  });

  it("are on one plate in eight", () => {
    let n = 0;
    const N = 1500;
    for (let i = 0; i < N; i++) if (on(-0.1, 0, {}, [i % 50, 10 + Math.floor(i / 50)])) n++;
    expect(Math.abs(n / N - 0.13)).toBeLessThan(0.02);
  });
});

describe("a wall of windows", () => {
  it("has its seams between two windows, a bay apart, and none of the storeys' plates half a plate off", () => {
    // Storeys of 3.2 m, bays of 2.5.
    const meta = 32 + 0.25;
    const k = (x: number, y: number) => luma(skin([x, y], { meta, night: 0, dist: 1, sun: 1 }));
    for (const y of [0.9, 2.9, 4.9]) for (const x of [2.5, 5, 7.5]) expect(k(x, y), `${x} ${y}`).toBeLessThan(0.75 * k(x + 0.05, y));
    expect(k(1.25, 0.9)).toBeGreaterThan(0.9 * k(1.3, 0.9));
    for (const y of [2, 4]) expect(k(1.2, y)).toBeLessThan(0.75 * k(1.2, y + 0.06));
    // No cabinet between its windows, whatever its mark reads.
    looks = [];
    skin([1.2, 0.9], { meta });
    expect(looks).toHaveLength(2);
  });
});

describe("in the program", () => {
  const FLAGS = ["FACADE", "UV1", "UV2", "VERTEXCOLOR", "DRESS_FLAGS", PANES];
  const wall = (o: Record<string, Value>, defines = FLAGS) => toonPixel({ defines, with: { vUV: [0.6, 17.8], vUV2: [plateMark(), SEED], vColor: [0.3, 0.3, 0.3, SUPER_MARK], ...o } });

  it("the day is the light's own, and a wall turned from the sun is the lighter by a fifth", () => {
    // Half of the light of itself is noon, all of it the night; a wall that is no superstructure's has neither.
    const lift = (o: Record<string, Value>) => luma(wall({ vUV2: [0, SEED], ...o })) / luma(wall({ vUV2: [0, SEED], ...o, vColor: [0.3, 0.3, 0.3, 1] }));
    const turned = lift({ selfLit: 0.5, sunDir: [0, 0, -0.1] });
    const towards = lift({ selfLit: 0.5, sunDir: [0, 0, 0.1] });
    expect(turned / towards).toBeCloseTo(1.75 / 1.45, 1);
    expect(turned).toBeGreaterThan(1.2);
  });

  it("begins under the lowest alpha of a worn wall, 0.8825, which has no plates", () => {
    const at = (x: number, a: number) => luma(wall({ vUV: [x, 17.8], vColor: [0.3, 0.3, 0.3, a] }));
    const seam = (a: number) => at(3 * WIDE, a) / at(3.4 * WIDE, a);
    expect(seam(SUPER_MARK + 0.045)).toBeLessThan(0.75);
    expect(seam(0.8825)).toBeCloseTo(1, 6);
    expect(at(3.4 * WIDE, 0.8825)).toBeCloseTo(at(3.4 * WIDE, 1), 6);
  });

  it("the roof's own faces have no plates", () => {
    const up = (x: number) => luma(wall({ vNormal: [0, 1, 0], vUV: [x, 17.8] }));
    expect(up(3 * WIDE)).toBeCloseTo(up(3.4 * WIDE), 6);
    const side = (x: number) => luma(wall({ vUV: [x, 17.8] }));
    expect(side(3 * WIDE)).toBeLessThan(0.75 * side(3.4 * WIDE));
  });
});

describe("the plates on a body", () => {
  const plated = (part: string, draw: Parameters<typeof drawn>[2]) => {
    const { solid: s } = drawn(8, "full", (fr) => draw(fr.part(part)));
    return Array.from({ length: s.vertexCount / 4 }, (_, i) => {
      const at = [0, 1, 2, 3].map((k) => 4 * i + k);
      const code = Math.round((s.uvs2[8 * i]! - PLATE_MARK.from) / PLATE_MARK.step);
      return { u: at.map((v) => s.uvs[2 * v]!), v: at.map((x) => s.uvs[2 * x + 1]!), marks: at.map((x) => s.uvs2[2 * x]!), code, normals: at.map((x) => [0, 1, 2].map((k) => s.normals[3 * x + k]!)), at: at.map((x) => [0, 1, 2].map((k) => s.positions[3 * x + k]!)) };
    });
  };
  const paint = rgb("#3c4668");

  it("are whole ones along each side and up it, their rows one on all four, the top row told, cabinets on all but the front", () => {
    const faces = plated("wall", (fr) => fr.box(1, 7, 1, 6, -5, -1, paint, "fblr"));
    expect(faces).toHaveLength(4);
    const wide = [6, 6, 4, 4].map((w) => Math.round(w / WIDE));
    faces.forEach((f, side) => {
      const [u0, u1] = [Math.min(...f.u), Math.max(...f.u)];
      const [v0, v1] = [Math.min(...f.v), Math.max(...f.v)];
      expect(u0 / WIDE).toBeCloseTo(side * 40, 3);
      expect((u1 - u0) / WIDE).toBeCloseTo(wide[side]!, 3);
      expect((v1 - v0) / HIGH).toBeCloseTo(3, 3);
      expect(v0 / HIGH).toBeCloseTo(Math.round(v0 / HIGH), 3);
      expect(v0).toBeCloseTo(Math.min(...faces[0]!.v), 3);
      expect(new Set(f.marks).size).toBe(1);
      expect(f.code % PLATE_MARK.gear).toBe(Math.round(v1 / HIGH));
      expect(f.code >= PLATE_MARK.gear).toBe(side > 0);
      // Upright: the lower corners first.
      expect(f.v[0]).toBe(f.v[1]);
      expect(f.v[2]!).toBeGreaterThan(f.v[1]!);
    });
  });

  it("count their rows from the street, on a wall and round a tank", () => {
    for (const over of [17, 34]) {
      const { solid } = drawn({ ...testSite(8), over }, "full", (fr) => {
        fr.part("wall").box(1, 7, 1, 6, -5, -1, paint, "f");
        fr.part("great tank").tube(4, -3, 1, 6, 2, 2, 8, paint);
      });
      const rows = (from: number, to: number) => Math.min(...Array.from({ length: to - from }, (_, i) => solid.uvs[2 * (from + i) + 1]!)) / HIGH;
      expect(rows(0, 4)).toBeCloseTo(Math.round((over + 1) / HIGH), 4);
      expect(rows(4, solid.vertexCount)).toBeCloseTo(Math.round((over + 1) / HIGH), 4);
    }
  });

  it("are asked for: cabinets on a front too, or on none", () => {
    for (const gear of [true, false]) for (const f of plated("wall", (fr) => fr.box(1, 7, 1, 6, -5, -1, paint, "fb", { gear }))) expect(f.code >= PLATE_MARK.gear).toBe(gear);
  });

  it("hang their cabinets on the yoke's block on all sides, its back as its front", () => {
    const { solid: s } = built(houses().find(({ d }) => d.type === "jarzmo")!, "full");
    const walls = Array.from({ length: s.vertexCount }, (_, v) => v).filter((v) => s.uvs2[2 * v]! > 0.25 && s.uvs2[2 * v]! < 0.75 && s.uvs2[2 * v + 1]! < PANE_MARK && Math.abs(s.colors[4 * v + 3]! - SUPER_MARK) < 0.05 && Math.abs(s.normals[3 * v + 1]!) < 0.5);
    const gear = walls.filter((v) => s.uvs2[2 * v]! > PLATE_MARK.from + (PLATE_MARK.gear - 0.5) * PLATE_MARK.step);
    const ways = new Set(gear.map((v) => Math.sign(Math.round(s.normals[3 * v + 2]! * 2))));
    expect(gear.length).toBeGreaterThan(8);
    expect(ways.has(1) && ways.has(-1)).toBe(true);
  });

  it("are drawn on the sides asked for alone, each looking its own way, and tell the house's own number", () => {
    const ways = (["f", "b", "l", "r"] as const).map((side) => {
      const faces = plated("wall", (fr) => fr.box(1, 7, 1, 6, -5, -1, paint, side));
      expect(faces, side).toHaveLength(1);
      return faces[0]!.normals[0]!;
    });
    expect(ways[0]!.reduce((sum, x, k) => sum + x * ways[1]![k]!, 0)).toBeCloseTo(-1, 5);
    expect(ways[2]!.reduce((sum, x, k) => sum + x * ways[3]![k]!, 0)).toBeCloseTo(-1, 5);
    const { solid } = drawn(8, "full", (fr) => {
      fr.part("wall").box(1, 7, 1, 6, -5, -1, paint, "f");
      fr.part("roof").box(1, 7, 1, 6, -5, -1, paint, "f");
    });
    expect(solid.uvs2[1]).toBe(solid.uvs2[9]);
    for (let v = 0; v < 8; v++) paint.forEach((x, k) => expect(solid.colors[4 * v + k]!).toBeCloseTo(x, 5));
    expect(fract(solid.uvs2[1]!)).toBeGreaterThan(0);
  });

  it("leave a face with a mark of its own, and a part that is no wall, in its metres", () => {
    for (const [part, meta] of [["wall", [0.1, SEED]], ["roof", undefined]] as const) {
      const f = plated(part, (fr) => fr.box(1, 7, 1, 6, -5, -1, paint, "f", meta && { meta }))[0]!;
      expect(Math.max(...f.u) - Math.min(...f.u), part).toBeCloseTo(6, 5);
      expect(Math.max(...f.v) - Math.min(...f.v), part).toBeCloseTo(5, 5);
      expect(f.marks[0]!, part).toBeLessThan(0.25);
    }
  });

  it("close to a tip over a cone, whose corners look out of its slope", () => {
    const { solid: s } = drawn(8, "full", (fr) => fr.part("great tank").tube(4, -3, 1, 3, 2, 0, 8, paint));
    expect(s.vertexCount).toBe(8 * 3);
    expect(s.indices.length).toBe(8 * 3);
    for (let i = 0; i < 8; i++) {
      const n = [0, 1, 2].map((k) => [0, 1, 2].map((c) => s.normals[3 * (3 * i + k) + c]!));
      for (const x of n) expect(x[1]!).toBeCloseTo(Math.SQRT1_2, 5);
      const p = [0, 1, 2].map((k) => [0, 2].map((c) => s.positions[3 * (3 * i + k) + c]!));
      for (const k of [0, 1]) expect(Math.hypot(p[k]![0]! - p[2]![0]!, p[k]![1]! - p[2]![1]!)).toBeCloseTo(2, 4);
      // The tip's looks between the foot's two.
      const between = [0, 2].map((c) => n[0]![c]! + n[1]![c]!);
      const l = Math.hypot(...between);
      expect((n[2]![0]! * between[0]! + n[2]![2]! * between[1]!) / l).toBeCloseTo(Math.SQRT1_2, 4);
      expect(s.uvs[2 * (3 * i + 2) + 1]! - s.uvs[2 * (3 * i) + 1]!).toBeCloseTo(HIGH, 4);
    }
  });

  it("have a scale of their own from 0.9 m of height on; a lower face goes on in metres, with no top edge", () => {
    const one = (high: number) => plated("wall", (fr) => fr.box(1, 7, 1, 1 + high, -5, -1, paint, "f"))[0]!;
    const low = one(0.85);
    expect(Math.max(...low.u) - Math.min(...low.u)).toBeCloseTo(6, 4);
    expect(low.code).toBe(31);
    const from = one(0.95);
    expect(Math.max(...from.u) - Math.min(...from.u)).toBeCloseTo(5 * WIDE, 4);
    expect(Math.max(...from.v) - Math.min(...from.v)).toBeCloseTo(HIGH, 4);
    expect(from.code).toBeLessThan(31);
    // And one narrower than half a plate is still a whole one.
    const post = plated("wall", (fr) => fr.box(1, 1.3, 1, 3, -5, -1, paint, "f"))[0]!;
    expect(Math.max(...post.u) - Math.min(...post.u)).toBeCloseTo(WIDE, 4);
  });

  it("are on the walls' parts, not on the roofs, the capsules or the trims", () => {
    for (const part of ["wall", "great tank", "pier", "arch", "side arch", "blind arch", "saw roof", "flank", "shaft"]) expect(plated(part, (fr) => fr.box(1, 7, 1, 6, -5, -1, paint, "f"))[0]!.marks[0]!, part).toBeGreaterThan(0.25);
    for (const part of ["roof", "capsule", "council lantern", "tank", "water main", "rail"]) expect(plated(part, (fr) => fr.box(1, 7, 1, 6, -5, -1, paint, "f"))[0]!.marks[0]!, part).toBeLessThan(0.25);
  });

  it("go round a tank whole, closing at its back, its normals the cylinder's", () => {
    for (const turn of [0, 0.3]) {
      const staves = plated("great tank", (fr) => fr.tube(4, -3, 1, 6, 2, 2, 14, paint, { turn }));
      expect(staves).toHaveLength(14);
      const around = Math.round((2 * Math.PI * 2) / WIDE) * WIDE;
      expect(Math.max(...staves.flatMap((s) => s.u))).toBeCloseTo(around, 3);
      expect(Math.min(...staves.flatMap((s) => s.u))).toBeCloseTo(0, 6);
      const middle = [0, 1, 2].map((k) => staves.flatMap((s) => s.at).reduce((sum, p) => sum + p[k]!, 0) / (14 * 4));
      for (const s of staves) s.at.forEach((p, i) => {
        const [x, z] = [p[0]! - middle[0]!, p[2]! - middle[2]!];
        const l = Math.hypot(x, z);
        expect(s.normals[i]![0]!).toBeCloseTo(x / l, 4);
        expect(s.normals[i]![2]!).toBeCloseTo(z / l, 4);
        expect(s.normals[i]![1]!).toBeCloseTo(0, 6);
      });
      // The seam where the plates close is away from the street, the front's own way.
      const front = plated("wall", (fr) => fr.box(1, 7, 1, 6, -5, -1, paint, "f"))[0]!.normals[0]!;
      const first = staves.find((s) => Math.min(...s.u) < 1e-6)!;
      const seam = first.normals[first.u.indexOf(Math.min(...first.u))]!;
      expect(seam[0]! * front[0]! + seam[2]! * front[2]!).toBeLessThan(-0.95);
      for (const s of staves) expect(new Set(s.marks).size).toBe(1);
    }
    // A cone leans its normals up by its slope; no other tube is round.
    const cone = plated("great tank", (fr) => fr.tube(4, -3, 1, 4, 2, 1, 8, paint));
    for (const s of cone) for (const n of s.normals) expect(n[1]!).toBeCloseTo(1 / Math.hypot(1, 3), 4);
    const pipe = plated("tank", (fr) => fr.tube(4, -3, 1, 6, 2, 2, 8, paint));
    expect(new Set(pipe[0]!.normals.map(String)).size).toBe(1);
  });
});

describe("the types' colours", () => {
  it("are the sketch's three, the overhanging house navy over its red one", () => {
    const [navy, plum, teal] = ["#3c4668", "#6a3a4c", "#36585c"];
    const card: Record<SuperType, string> = { arkada: teal, golebnik: teal, warsztat: navy, kapsuly: plum, nawis: navy, jarzmo: plum, akwedukt: navy, wodociag: navy };
    for (const [type, hex] of Object.entries(card)) superColors(type as SuperType, "#000000", "#ffffff", "#ffffff").skin.forEach((x, k) => expect(x, type).toBeCloseTo(0.85 * rgb(hex)[k]!, 6));
  });
});
