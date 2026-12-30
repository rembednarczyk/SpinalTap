import { describe, expect, it } from "vitest";
import { DOOR_PANES, DOOR_PANES_GLSL } from "../src/npr/door-panes";
import { FILM } from "../src/npr/film-curve";
import { SUPER_SKIN_GLSL, plateMark } from "../src/npr/super-skin";
import { PANES } from "../src/npr/toon-panes";
import { ROOMS_GLSL } from "../src/npr/toon-rooms";
import { wallLatticeGlsl } from "../src/npr/wall-lattice";
import { WALL_WEAR } from "../src/npr/wall-wear";
import { INSERT_MARK, INSERT_UV, WORN_MARK } from "../src/npr/worn-mark";
import { functionText, glslProgram } from "./glsl-functions";
import { HOUSE, type Vec, type WallAt, wall, wear } from "./worn-wall";

/** What the shader paints on the ornaments of the fronts of 2077 (ADR-0143 P3a-3 c): the net of the clinic as pale lace on a darker ground, gilding, the clean stucco, the teeth under a cornice, and what is one tone from afar. */

const ss = (from: number, to: number, x: number): number => { const t = Math.min(Math.max((x - from) / (to - from), 0), 1); return t * t * (3 - 2 * t); };
const ON: Record<string, number[]> = { vWorldPos: [322, 8, -72.5], cameraPosition: [322, 8, -82.5] };
const OFF: Record<string, number[]> = { vWorldPos: [300, 8, -72.5], cameraPosition: [300, 8, -82.5] };
/** The power a drawing is seen through by night, of the screen's light. */
const POWER = WALL_WEAR.night / FILM.gamma;
const ratio = (a: Vec, b: Vec): number[] => a.map((x, i) => x / b[i]!);

describe("the net's fields on the clinic", () => {
  const at = (q: Vec, o: Partial<WallAt> = {}): number[] => wall({ q, code: { rows: 1 }, ...o }).paint;
  const lace = (q: Vec, o: Partial<WallAt> = {}): number[] => ratio(at(q, { ...o, globals: ON }), at(q, { ...o, globals: OFF }));
  /** How much of its light the dirt leaves at q. */
  const clean = ([x, y]: Vec, night: number): number => (1 - 0.14 * ss(0.35, 0.75, 0.5 + 0.5 * Math.sin(x! * 5.1 + 2 * Math.sin(y! * 3.7)) * Math.sin(y! * 6.3 + 1.7 * Math.sin(x! * 4.3)))) ** (night ? POWER : 1 / FILM.gamma);
  const middle = [3, 3.75 + 1.56];

  it("have a ground a sixth down, with dirt in places, by night and by day", () => {
    const places = [middle, [3.2, 5.0], [2.85, 5.6], [2.7, 4.9], [3.1, 5.75]];
    for (const night of [0, 1]) for (const q of places) for (const x of lace(q, { night })) expect(x, `${q} ${night}`).toBeCloseTo(0.84 * clean(q, night), 3);
    const spread = places.map((q) => clean(q, 0));
    expect(Math.max(...spread) - Math.min(...spread)).toBeGreaterThan(0.03);
  });

  it("have threads an eighth up and paler, from 0.8 of the wall's light on whole at 1.1, by day of the wall's own hue", () => {
    // From afar the ribs lose themselves in one tone: on the way there the ground passes through every light from 0.7 to 1.
    const plain = (px: number): number => at(middle, { px, globals: OFF })[0]! / at(middle, { px, globals: OFF, code: {} })[0]!;
    let between = 0;
    for (const px of [0.02, 0.05, 0.06, 0.07, 0.08, 0.1, 0.2]) {
      const light = plain(px);
      const thread = ss(0.8, 1.1, light);
      if (thread > 0.1 && thread < 0.9) between++;
      lace(middle, { px }).forEach((x, i) => expect(x, `${px} ${i}`).toBeCloseTo((0.84 + (1.12 - 0.84) * thread) * (1 + ([1.35, 1.06, 0.9][i]! - 1) * thread) ** POWER * clean(middle, 1), 2));
    }
    expect(between).toBeGreaterThan(1);
    const [r, , b] = lace(middle, { px: 0.2, night: 0 });
    expect(r! / b!).toBeCloseTo(1, 6);
  });

  it("have threads a sixth thinner than its neighbours'", () => {
    const rib = (net: number, globals: Record<string, number[]>): number => wear("netRaised", [[0, 0], [0.5, 0.9], 0.42, [0, 0], 0.001, [0.001, 0], [0, 0.001]], { drawn: { net }, globals }).value as number;
    expect([rib(0.46, OFF), rib(0.5, OFF), rib(0.54, OFF)]).toEqual([0, expect.closeTo(0.5, 6), 1]);
    expect([rib(0.545, ON), rib(0.585, ON), rib(0.625, ON)]).toEqual([0, expect.closeTo(0.5, 6), 1]);
  });
});

describe("the net of an ochre house from across the square", () => {
  it("is drawn two and a half times as strong by night, from where its ribs lose their edges, by day as near", () => {
    // The even tone of the coat under a field: 1.55, by day 0.62 of it, by night 0.55 on an ochre house.
    const g = (px: number, night: number, hue?: Vec): number =>
      1 - (wall({ q: [3, 3.75 + 1.56], px, night, code: { rows: 1 }, ...(hue ? { hue } : {}) }).k[0]! / 1.55 / (night ? (hue ? 0.55 : 1) : 0.62)) ** (night ? POWER : 1 / FILM.gamma);
    const OCHRE = [0.5, 0.49, 0.2];
    for (const px of [0.018, 0.022, 0.028, 0.033]) {
      expect(g(px, 1), `${px}`).toBeGreaterThan(0.25);
      expect(g(px, 1, OCHRE) / g(px, 1), `${px}`).toBeCloseTo(1.75 + 0.75 * ss(0.019, 0.032, px), 3);
      expect(g(px, 0, OCHRE) / g(px, 0), `${px}`).toBeCloseTo(1.75, 3);
    }
  });
});

describe("the belt on the clinic", () => {
  const belt = (night: number, globals: Record<string, number[]>, net = 0): number[] => wall({ q: [16 * 3 + 8, 40], meta: [0.125, 0.4 + 0.5 / 256 + WORN_MARK * INSERT_MARK.belt], night, albedo: [0.3, 0.35, 0.5], drawn: { net }, globals }).paint;

  it("is a warmer grey by day and a little warmer by night, its threads the paler", () => {
    const night = ratio(belt(1, ON), belt(1, OFF));
    [1.22, 1, 0.98].forEach((x, i) => expect(night[i], `${i}`).toBeCloseTo(x ** POWER, 3));
    const threads = ratio(belt(1, ON, 1), belt(1, OFF, 1));
    const edge = ss(0.8, 1.1, 1.24);
    expect(edge).toBe(1);
    [1.22 * 1.35, 1.06, 0.98 * 0.9].forEach((x, i) => expect(threads[i], `${i}`).toBeCloseTo(x ** POWER, 3));
    // By day 0.55 of its blue is gone, and the rest is turned to the stone's.
    const [day, off] = [belt(0, ON), belt(0, OFF)];
    const blue = (c: Vec): number => c[2]! / c[0]!;
    expect(blue(day) / blue(off)).toBeCloseTo(0.646, 2);
  });
});

describe("the ornaments' own marks", () => {
  const drawn = (u: number): { coarse: number; fine: number; crack: number; coat: number } => ({ coarse: 0.5 + 0.45 * Math.sin(37 * u), fine: 0.5 + 0.45 * Math.sin(91 * u), crack: 0.5, coat: 0.6 });
  const own = (mark: number, x: number, y: number, o: Partial<WallAt> = {}, bay = 0) => wall({ q: [INSERT_UV.step * 3.5 + x, INSERT_UV.high + y], meta: [bay / 10, 0.4 + 0.5 / 256 + WORN_MARK * mark], drawn, ...o });

  it("gild a piece in its own colour, told apart from the neons', as dark by night as it says", () => {
    const gold = [0.85, 0.66, 0.31];
    for (const [night, k] of [[1, 0.9 * 1.7], [0, 0.9]] as const) for (const x of [0, 0.7, 3]) own(INSERT_MARK.gilt, x, 0.2, { night, albedo: gold }).k.forEach((v) => expect(v).toBeCloseTo(k, 5));
    for (const [bay, kiln] of [[0, 1], [0.18, 0.82], [0.3, 0.7]] as const) {
      const { out } = own(INSERT_MARK.gilt, 0, 0, { albedo: gold }, bay);
      expect([out["wearBare"], out["wearBrick"]]).toEqual([1, gold]);
      expect(out["wearKiln"]).toBeCloseTo(kiln, 2);
    }
  });

  it("keep a round piece clean of the rain", () => {
    const seen = new Set([0, 0.3, 0.9, 2, 5].map((x) => own(INSERT_MARK.clean, x, 0.1).paint.map((c) => c.toFixed(6)).join()));
    expect(seen.size).toBe(1);
    expect(own(INSERT_MARK.clean, 0, 0).bare).toBe(0);
    // Lighter by night by so much, as a stucco is.
    expect(own(INSERT_MARK.clean, 0, 0).paint[0]! / own(INSERT_MARK.clean, 0, 0, { night: 0 }).paint[0]!).toBeCloseTo(1.55 ** POWER, 5);
  });

  it("have teeth 20 cm apart, 11.6 cm wide, lit over a dark gap, one tone from afar", () => {
    const tooth = (x: number, y: number, px = 0.001): number => wear("wearTeeth", [x, y, px]).value as number;
    const half = 0.058;
    for (const n of [0, 1, 7]) {
      const mid = (n + 0.5) * 0.2;
      for (const s of [-1, 1]) {
        expect(tooth(mid + s * (half - 0.004), 0)).toBeGreaterThan(1);
        expect(tooth(mid + s * (half + 0.004), 0)).toBeCloseTo(0.42, 6);
      }
    }
    expect(tooth(0.1, 0.03)).toBeGreaterThan(tooth(0.1, -0.03) + 0.1);
    // They end 2 cm over the row's foot.
    expect([tooth(0.1, -0.046), tooth(0.1, -0.044)]).toEqual([expect.closeTo(0.42, 6), expect.closeTo(1.05, 1)]);
    // Whole at 6 cm to a pixel, a mean of them at 13.
    expect(tooth(0, 0, 0.0625)).toBeLessThan(0.7);
    for (const x of [0, 0.1]) expect(tooth(x, 0, 0.126)).toBeCloseTo(0.8, 6);
    const row = [0, 0.1].map((x) => own(INSERT_MARK.teeth, x, 0).k[0]!);
    expect(row[1]! / row[0]!).toBeGreaterThan(2);
  });

  it("draw the lattice under its own mark alone", () => {
    const light = (mark: number): Vec => own(mark, 0, 0, { globals: { vColor: [0.2, 0.9, 0.8, 1], fogColor: [0.1, 0.1, 0.15] } }, 4.6).out["wearGlow"] as number[];
    expect(light(INSERT_MARK.lattice)[3]).toBeGreaterThan(0.5);
    for (const mark of [INSERT_MARK.clean, INSERT_MARK.gilt, INSERT_MARK.teeth]) expect(light(mark)[3]).toBe(0);
  });
});

describe("what is calmer from afar and on a phone", () => {
  it("the cables in a channel are of one tone from 2.2 cm to a pixel, of their own from 1.25", () => {
    const cable = (i: number, px: number): number[] => {
      const { out } = wear("wearInsert", [[INSERT_UV.step * 3.5 - 0.055 + 0.022 * (i + 0.6), INSERT_UV.high + 2.5], INSERT_MARK.channel, 3, 1, px]);
      return (out["own"] as number[]).slice(0, 3);
    };
    const apart = (px: number): number => Math.max(...cable(0, px).map((x, k) => Math.abs(x - cable(1, px)[k]!)));
    expect(apart(0.0223)).toBeCloseTo(0, 6);
    expect(apart(0.019)).toBeGreaterThan(0.01);
    expect(apart(0.012)).toBeCloseTo(apart(0.0125), 2);
    const [r, g, b] = cable(0, 0.03);
    expect([g! / r!, b! / r!]).toEqual([expect.closeTo(0x6a / 0x5f, 2), expect.closeTo(0x88 / 0x5f, 2)]);
  });

  it("the strokes under the cornice are 0.72 as thick on a phone", () => {
    const drawn = (u: number, v: number): { coat: number } => ({ coat: 0.5 + 0.5 * Math.sin(40 * u + 9 * v) });
    const house = Math.floor(HOUSE.seed * 256) * 0.137;
    const top = HOUSE.ground + 3 * HOUSE.storey + 0.1;
    /** The coat x metres along and `down` under the cornice as the wall has it, less the coat of strokes `k` as thick there; the least of it over what the noise of the house may be. */
    const off = (down: number, lite: boolean, k: number): number => {
      let most = 0;
      for (let i = 0; i < 12; i++) {
        const q = [2.7 + 0.05 * i, top - down];
        const eaves = 1 - ss(0.1, 1.5, down);
        const laid = (wear("wallCoat", [q, [0.8 * eaves * (1 + (k - 1) * eaves), 0], house, 0.5, 0.001, 1], { drawn, lite }).value as number[])[0]!;
        most = Math.max(most, Math.abs(wall({ q, lite, drawn }).k[0]! - laid));
      }
      return most;
    };
    // Halfway down the strokes thin fastest, so the cornice they hang from is known to a few centimetres.
    for (const down of [0.12, 0.25, 0.4, 0.8]) {
      expect(off(down, false, 1), `${down}`).toBeLessThan(1e-3);
      expect(off(down, true, 0.72), `${down}`).toBeLessThan(1e-3);
    }
    expect(Math.max(...[0.12, 0.25, 0.4].map((down) => off(down, true, 1)))).toBeGreaterThan(0.02);
  });

  it("the carp and the steel letters, which are no wall, keep their paint by day", () => {
    const helpers = `float wearBare = 0.0;\nvec3 wearBrick = vec3(1.0);\nfloat wearKiln = 1.0;\nfloat hash(vec2 p) {\n  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);\n}\n${["float cut(", "float span(", "float clear(", "float calm("].map((s) => functionText(ROOMS_GLSL, s)).join("\n")}\n`;
    const p = glslProgram(helpers + SUPER_SKIN_GLSL, [], {});
    const skin = (meta: Vec): Vec => p.call("superSkin", [[0.5, 0.3, 0.2], [1, 2], [...meta], 5, 0, 1]).value as number[];
    expect(skin([0, 0])).toEqual([0.5, 0.3, 0.2]);
    // A trim of a house, with its seed, is lighter by day as its walls are.
    expect(skin([0, 1 / 512])[0]).toBeGreaterThan(0.6);
    expect(skin([plateMark(), 0.3])).not.toEqual([0.5, 0.3, 0.2]);
  });
});

it("the shader's numbers have their point, and the lattice its dark blue ground", () => {
  for (const g of [DOOR_PANES_GLSL, wallLatticeGlsl("tex")]) expect(g.replace(/\/\*[\s\S]*?\*\/|\/\/.*|int i = 0/g, "").match(/(?:[-+*/(,=]|mix\(|vec\d\() ?\d+(?=[ ,);])(?!\.)/g) ?? []).toEqual([]);
  expect(wallLatticeGlsl("tex")).toContain("return vec3(0.101961, 0.14902, 0.219608)");
});

describe("the arms behind the clinic's door", () => {
  const p = glslProgram(`${["float cut(", "float span(", "float clear(", "float calm("].map((s) => functionText(ROOMS_GLSL, s)).join("\n")}\n${functionText(DOOR_PANES_GLSL, "float armPart(")}\n${functionText(DOOR_PANES_GLSL, "float hungArm(")}`, [PANES], {});
  const arm = (x: number, y: number): number => p.call("hungArm", [[x, y], 0.001]).value as number;

  it("hang from a rod by the shoulder, thicker over the elbow than under it, a hand with four fingers at the end", () => {
    const wide = (y: number): number => Array.from({ length: 300 }, (_, i) => arm(-0.15 + i * 0.001, y)).filter((x) => x > 0.5).length / 1000;
    expect(wide(0.2)).toBeCloseTo(0.016, 2);
    expect(wide(-0.05)).toBeGreaterThan(0.09);
    expect(wide(-0.5)).toBeGreaterThan(0.03);
    expect(wide(-0.5)).toBeLessThan(0.06);
    const row = Array.from({ length: 200 }, (_, i) => arm(-0.13 + i * 0.001, -0.725) > 0.5);
    expect(row.filter((x, i) => x && !row[i - 1]).length).toBe(4);
    expect(wide(-0.8)).toBe(0);
    expect(DOOR_PANES.arm.off).toBeLessThan(0.7);
  });
});
