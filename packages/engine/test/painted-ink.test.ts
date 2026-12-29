import { describe, expect, it } from "vitest";
import { type Camera, Matrix, Vector3 } from "../src/babylon";
import { LINE_ART_FRAGMENT } from "../src/npr/line-art";
import { NIGHT_RIG } from "../src/npr/lighting";
import { INK, INK_MARK, INK_READ, PAINTED_INK, PAINTED_INK_GLSL, PAINTED_LINE_GLSL, PaintedInk } from "../src/npr/painted-ink";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { MARKING_LIFT } from "../src/renderer/mapcity/marking-plan";
import { type Value, functionText, glslProgram, preprocess } from "./glsl-functions";

/** The painted ink of the trial look (ADR-0143, `?look=kreska`), run on the CPU (`glsl-functions.ts`) over drawn-up buffers. */

type V3 = readonly [number, number, number];
interface Spot {
  readonly d: number;
  readonly n: V3;
  /** What the scene's alpha says of it (`INK_MARK`); the world where absent. */
  readonly mark?: number;
  /** How bright the scene is there; black where absent. */
  readonly lit?: number;
}
const EYEWARD: V3 = [0, 0, -1];
const UP: V3 = [0, 1, 0];
/** The picture under the pass: depth and normal at a pixel, one pixel to a unit of vUV. */
let picture: (x: number, y: number) => Spot = () => ({ d: 10, n: EYEWARD });
const at = (uv: Value): Spot => picture(Math.round((uv as number[])[0]!), Math.round((uv as number[])[1]!));
const glsl = glslProgram(PAINTED_INK_GLSL + PAINTED_LINE_GLSL, [], { depthAt: (uv) => at(uv!).d, normalAt: (uv) => [...at(uv!).n], markAt: (uv) => at(uv!).mark ?? 1, sceneAt: (uv) => Array.from({ length: 3 }, () => at(uv!).lit ?? 0) });
const f = (name: string, ...args: Value[]): number => glsl.call(name, args).value as number;

const INK_COLOR = [0.02, 0.02, 0.05];
const AIR = [0.3, 0.2, 0.5];
const globals = (x: number, y: number, air = 0): Record<string, Value> => ({
  texel: [1, 1], lineParams: [1, 0.035, 0.35, 70], inkSide: [0, 1, 0], vUV: [x, y], inkEye: [0, 0, 0], inkMiddle: [0, 0, 1], inkAcross: [1e-6, 0, 0], inkUp: [0, 1e-6, 0],
  inkColor: INK_COLOR, inkStrength: 1, airColor: AIR, airDensity: air, inkRim: [0, 0, 0, 0],
});
/** The line's strength at a pixel for a line of this weight. */
const line = (x: number, y: number, weight: number): number => {
  const s = picture(x, y);
  return (glsl.call("paintedLine", [[...s.n], s.d, 1, weight, 1], globals(x, y)).value as number[])[0]!;
};
/** How dark the pass leaves a white pixel (0 clean .. 1), whatever it is. */
const inked = (x: number, y: number, air = 0, clear = 0): number => {
  const s = picture(x, y);
  return 1 - (glsl.call("paintedInk", [[1, 1, 1], s.mark ?? 1, [...s.n], s.d, clear], globals(x, y, air)).value as number[])[0]!;
};
/** Today's line at a pixel, as the player's program draws it: the four taps of `LINE_ART_FRAGMENT`. */
const todays = (x: number, y: number): number => {
  const { d, n } = picture(x, y);
  if (d <= 0) return 0;
  const smooth = (lo: number, hi: number, v: number) => ((t) => t * t * (3 - 2 * t))(Math.min(Math.max((v - lo) / (hi - lo), 0), 1));
  const round = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => picture(x + a!, y + b!));
  const gap = Math.max(...round.map((o) => (o.d <= 0 ? 1 : Math.max(0, o.d - d) / d)));
  const turn = Math.max(...round.map((o) => 1 - o.n.reduce((sum, c, i) => sum + c * n[i]!, 0)));
  return Math.max(smooth(0.035, 0.07, gap), smooth(0.35, 0.56, turn));
};
const row = (from: number, to: number, weight: number, y = 0): number[] => Array.from({ length: to - from }, (_, i) => line(from + i, y, weight));

describe("the painted ink (ADR-0143)", () => {
  it("is out of the player's programs: only the define brings it in, and the characters' mark with it", () => {
    for (const defines of [[], ["SHADED"], ["SHADED", "ENCODED_NORMALS"]]) {
      expect(preprocess(LINE_ART_FRAGMENT, defines)).not.toMatch(/ink(Weight|Noise|Air|Eye)|painted(Ink|Line)/);
      expect(preprocess(LINE_ART_FRAGMENT, [...defines, PAINTED_INK])).toMatch(/gl_FragColor = vec4\(paintedInk\(/);
    }
    const written = (defines: string[]) => preprocess(TOON_FRAGMENT, defines).split("\n").filter((l) => /^\s*gl_FragColor =/.test(l)).join().trim();
    expect(written([])).toBe("gl_FragColor = vec4(color, 1.0);");
    expect(written([PAINTED_INK])).toBe(`gl_FragColor = vec4(color, inkGlow > 0.5 ? 0.0 : fill > 0.0 ? ${INK_MARK.figure} : 1.0);`);
    // The dressing's lanterns and the kit's neon are lights by their own flags.
    expect(preprocess(TOON_FRAGMENT, [PAINTED_INK, "DRESS_FLAGS", "VERTEXCOLOR"])).toMatch(/inkGlow = max\(inkGlow, litFlag\);/);
    expect(preprocess(TOON_FRAGMENT, [PAINTED_INK, "CITYKIT"])).toMatch(/inkGlow = max\(inkGlow, step\(0\.5, selfLitMask/);
  });

  it("reads the marks back from the alpha: each alone and in every mix an edge can hold, of two samples or of four", () => {
    const kind = (alpha: number) => f("inkKind", alpha);
    const [world, figure, light] = [1, INK_MARK.figure, INK_MARK.glow];
    const mix = (a: number, b: number, quarters: number) => (a * quarters + b * (4 - quarters)) / 4;
    // A target of eight bits moves the marks by half a step.
    for (const off of [-1 / 510, 0, 1 / 510]) {
      expect([world - Math.abs(off), figure + off, light + Math.abs(off)].map(kind)).toEqual([0, 1, 2]);
      for (const quarters of [1, 2, 3]) {
        // A character's edge is its own, before the wall and before a light: today's line goes round it, no wall's or light's.
        expect(kind(mix(figure, world, quarters) + off), `${quarters}/4 of a character before the wall`).toBe(1);
        expect(kind(mix(figure, light, quarters) + off), `${quarters}/4 of a character before a light`).toBe(1);
        // A light has the pixels it fills by half; the wall one it only tinges.
        expect(kind(mix(light, world, quarters) + off), `${quarters}/4 of a light before the wall`).toBe(quarters > 1 ? 2 : 0);
      }
    }
    const pure = (alpha: number) => ((picture = () => ({ d: 5, n: EYEWARD, mark: alpha })), f("inkLit", [0, 0]));
    expect([light, INK_READ.pure - 0.01, INK_READ.pure + 0.01, mix(figure, light, 1), world].map(pure)).toEqual([1, 1, 0, 0, 0]);
    expect(INK_READ.pure).toBeGreaterThan(1 / 255);
    expect(INK_READ.pure).toBeLessThan(mix(figure, light, 1));
    // Half a step inside each limit and half a step outside.
    expect([INK_READ.world + 0.002, INK_READ.world - 0.002, INK_READ.figure + 0.002, INK_READ.figure - 0.002, INK_READ.tinge + 0.002].map(kind)).toEqual([0, 1, 1, 0, 0]);
    for (const [at, by] of INK_READ.mixes) for (const side of [-1, 1]) expect([kind(at + side * (by - 0.002)), kind(at + side * (by + 0.002))], `${at}`).toEqual([1, 2]);
  });

  it("reads the mark of one pixel, also where a line's step ends between two", () => {
    // At 1080 lines a ring is a pixel and a half: the filter would mix the light at 7 with the wall at 8 into another mark.
    const marks = Array.from({ length: 16 }, (_, x) => (x < 8 ? INK_MARK.glow : 1));
    const filtered = (uv: Value): number => {
      const x = (uv as number[])[0]! * 16 - 0.5;
      const [low, part] = [Math.floor(x), x - Math.floor(x)];
      return marks[low]! * (1 - part) + marks[Math.min(low + 1, 15)]! * part;
    };
    for (const defines of [[PAINTED_INK], [PAINTED_INK, "SHADED"]]) {
      const program = glslProgram(functionText(preprocess(LINE_ART_FRAGMENT, defines), "float markAt("), [], { texture2D: (_, uv) => [0, 0, 0, filtered(uv!)] });
      for (const x of [2, 6.6, 7.4, 7.9, 8.1, 8.6, 12]) {
        const mark = program.call("markAt", [[x / 16, 0.5]], { texel: [1 / 16, 1 / 16], textureSampler: 0, colorSampler: 0 }).value;
        expect(mark, `${x}`).toBe(marks[Math.floor(x)]);
      }
    }
  });

  it("leaves the wall clean behind a passer-by who stands by it, seen from 10 and from 15 m", () => {
    // Somebody 11 pixels wide whose normals turn from edge to edge, before a wall, a lit pane from y = 5 up. The outermost
    // pixel of each side is a mix by the samples it holds, on the depth of the wall or of the body.
    for (const d of [10, 15]) for (const before of [0.1, 0.25, 0.4, 0.8]) for (const quarters of [1, 2, 3]) {
      const pane = (y: number) => (y >= 5 ? INK_MARK.glow : 1);
      const body = (x: number): V3 => [x / 6, 0.3, -Math.sqrt(1 - (x / 6) ** 2 - 0.09)];
      picture = (x, y) =>
        Math.abs(x) <= 4 ? { d: d - before, n: body(x), mark: INK_MARK.figure }
        : Math.abs(x) === 5 ? { ...(quarters > 2 ? { d: d - before, n: body(x) } : { d, n: EYEWARD }), mark: (INK_MARK.figure * quarters + pane(y) * (4 - quarters)) / 4 }
        : { d, n: EYEWARD, mark: pane(y) };
      const name = `${before} m before the wall from ${d} m, ${quarters}/4`;
      for (const y of [0, 9]) {
        for (let x = 6; x < 14; x++) expect([inked(x, y), inked(-x, y)], `${name}, ${x} px off`).toEqual([0, 0]);
        // On the body and its edge it is today's line, as strong.
        for (let x = -5; x <= 5; x++) expect(inked(x, y), `${name}, on ${x}`).toBeCloseTo(todays(x, y) * (1 - INK_COLOR[0]! * 1.15), 6);
      }
    }
    // Shoulders and a hat's brim, which face up: over them the wall is clean too, where a shelf as deep has its line along it.
    const shoulders = (mark: number) => ((picture = (_, y) => (y < 0 ? { d: 9.8, n: [0, 0.95, -0.312], mark } : { d: 10, n: EYEWARD })), inked(0, 0));
    expect(shoulders(INK_MARK.figure)).toBe(0);
    expect(shoulders(1)).toBeGreaterThan(0.9);
    // The same shape of the world's own, a crate by the wall, has its line.
    picture = (x) => (Math.abs(x) <= 5 ? { d: 9.6, n: EYEWARD } : { d: 10, n: EYEWARD });
    expect(inked(5, 0)).toBeGreaterThan(0.5);
  });

  it("asks no ring where all of the heaviest hand's lie on one plane, and all of them where one does not (ADR-0079)", () => {
    // A wall that turns away `far` pixels to the right: the tiles would never say it is clear that far, so a line shows who looked.
    const corner = (d: number, far: number) => (picture = (x) => ({ d, n: x >= far ? [1, 0, 0] : EYEWARD }));
    // Near: five rings. From 60 m the heaviest hand has three (1.2 px, pressed 1.45 times, on a sill 1.7 times).
    for (const [d, rings] of [[10, 5], [60, 3]] as const) {
      const weight = f("inkWeight", d, 1) * INK.crease[1];
      expect([Math.min(5, weight) > rings - 1, Math.min(5, weight) <= rings]).toEqual([true, true]);
      corner(d, 1);
      expect(inked(0, 0, 0, 0)).toBeGreaterThan(0.5);
      expect(inked(0, 0, 0, rings - 1), `${d} m, a ring short`).toBe(inked(0, 0, 0, 0));
      expect(inked(0, 0, 0, rings), `${d} m`).toBe(0);
    }
    // Where a ring is a pixel and a half, five pixels are three of them.
    const wide = (d: number, clear: number) => 1 - (glsl.call("paintedInk", [[1, 1, 1], 1, [...EYEWARD], d, clear], { ...globals(0, 0), lineParams: [1.5, 0.035, 0.35, 70] }).value as number[])[0]!;
    corner(60, 1);
    expect([wide(60, 4) > 0.5, wide(60, 5)]).toEqual([true, 0]);
    corner(10, 1);
    expect([wide(10, 5) > 0.5, wide(10, 9)]).toEqual([true, 0]);
    // At 50 m an even hand has three rings there and the heaviest four: it is the heaviest one that has to fit.
    corner(50, 1);
    expect([f("inkWeight", 50, 0.5) * INK.crease[1] < 3, f("inkWeight", 50, 1) * INK.crease[1] > 3, wide(50, 5) > 0.3, wide(50, 9)]).toEqual([true, true, true, 0]);
    // A light on the same plane, a lit pane in the wall, keeps its outline on the wall beside it, in the haze's colour too.
    picture = (x) => ({ d: 10, n: EYEWARD, mark: x > 0 ? INK_MARK.glow : 1 });
    for (const air of [0, 0.02]) {
      expect(inked(0, 0, air, 5)).toBeGreaterThan(0.5);
      expect(inked(0, 0, air, 5)).toBeCloseTo(inked(0, 0, air, 0), 12);
    }
  });

  it("is broad on what is near and a hair far off, never thicker with distance", () => {
    const w = (d: number) => f("inkWeight", d, 0.5);
    // Today's line is 1.5 px wide at any distance.
    expect(w(6)).toBeGreaterThan(3);
    expect(w(6)).toBeLessThan(4.5);
    expect(w(72)).toBeCloseTo(1.02, 1);
    expect(w(36) / w(72)).toBeCloseTo(2, 1);
    expect(w(150)).toBeLessThan(0.95);
    expect(w(150)).toBeGreaterThan(0.6);
    for (let d = 0; d < 300; d += 3) expect(w(d + 3)).toBeLessThanOrEqual(w(d));
  });

  it("is pressed and lifted by the hand near, with an even hand far off", () => {
    const ratio = (d: number) => f("inkWeight", d, 1) / f("inkWeight", d, 0);
    expect(ratio(10)).toBeGreaterThan(1.8);
    expect(ratio(10)).toBeLessThan(3);
    expect(ratio(39)).toBeCloseTo(ratio(10), 6);
    expect(ratio(90)).toBeLessThan(ratio(39));
    expect(ratio(111)).toBeCloseTo(1, 6);
  });

  it("draws the characters as today, dark in the haze up to 40 m and the haze's own past 75", () => {
    // A body five pixels wide with an arm across it, in front of a far wall.
    const body = (d: number) => (picture = (x, y) => (Math.abs(x) <= 2 ? { d, n: y > 1 ? UP : EYEWARD, mark: INK_MARK.figure } : { d: d * 1.6, n: EYEWARD }));
    const spots = [-2, -1, 0, 1, 2].flatMap((x) => [0, 1, 2, 3].map((y) => [x, y] as const));
    const share = (d: number, air: number) => {
      body(d);
      return spots.reduce((s, [x, y]) => s + inked(x, y, air), 0) / spots.length;
    };
    for (const d of [5, 15, 30]) {
      body(d);
      const today = spots.reduce((s, [x, y]) => s + todays(x, y) * (1 - INK_COLOR[0]! * 1.15), 0) / spots.length;
      // Haze as thick as at the far end of the street: the outline takes nothing of it.
      expect(share(d, 1 / 20)).toBeCloseTo(today, 6);
    }
    expect(share(39, 1 / 20)).toBeCloseTo(share(5, 0), 6);
    expect(share(48, 1 / 20)).toBeLessThan(share(5, 0));
    expect(share(48, 1 / 20)).toBeGreaterThan(0.6 * share(5, 0));
    expect(share(74, 1 / 20)).toBeGreaterThan(share(76, 1 / 20));
    expect(share(90, 1 / 20)).toBeCloseTo(share(76, 1 / 20), 1);
    // The mark says who is one: the same shape of the world's is drawn otherwise.
    body(5);
    const wide = (mark: number) => ((picture = (x) => (Math.abs(x) <= 10 ? { d: 5, n: EYEWARD, mark } : { d: 8, n: EYEWARD })), inked(9, 0));
    expect(wide(INK_MARK.figure)).toBe(0);
    expect(wide(1)).toBeGreaterThan(0.9);
  });

  it("leaves a lantern its light: no less of it than today at 5, 8 and 12 m, a line between its faces and one round it", () => {
    // A cube of 20 cm seen a little from below: two sides and the underside, before a wall 4 m behind; 720 lines at 50 degrees.
    const cube = (d: number, mark: number) => {
      const h = Math.round((0.1 * 772) / d);
      picture = (x, y) => (Math.abs(x) <= h && Math.abs(y) <= h ? { d, n: y < -0.4 * h ? [0, -1, 0] : x < -0.3 * h ? [-0.995, 0.1, 0] : EYEWARD, mark } : { d: d + 4, n: EYEWARD });
      return h;
    };
    for (const d of [5, 8, 12]) {
      const h = cube(d, INK_MARK.glow);
      let [now, today, count] = [0, 0, 0];
      for (let x = -h; x <= h; x++) for (let y = -h; y <= h; y++) {
        count++;
        now += 1 - inked(x, y);
        today += 1 - todays(x, y) * (1 - INK_COLOR[0]! * 1.15);
      }
      expect(now / count, `${d} m`).toBeGreaterThan(today / count);
      expect(now / count).toBeGreaterThan(0.75);
      // No outline on the light itself, one on the wall beside it, one pixel wide.
      expect(inked(h, 0)).toBe(0);
      expect(inked(h + 1, 0)).toBeGreaterThan(0.9);
      expect(inked(h + 2, 0)).toBe(0);
      // The faces keep their edge, on one of the two.
      const across = Array.from({ length: 2 * h + 1 }, (_, i) => inked(i - h, 0));
      expect(across.filter((c) => c > 0.5)).toHaveLength(1);
    }
    // The same cube unlit is drawn as any crate, its outline on itself.
    const h = cube(5, 1);
    expect(inked(h, 0)).toBeGreaterThan(0.5);
    // Against the bare sky, where nothing carries the outline, the light has it.
    picture = (x) => (x < 0 ? { d: 6, n: EYEWARD, mark: INK_MARK.glow } : { d: 0, n: EYEWARD });
    expect(inked(-1, 0)).toBeGreaterThan(0.9);
    expect(inked(-2, 0)).toBe(0);
  });

  it("leaves a neon tube of three to six pixels under a cornice all of its light", () => {
    for (const px of [3, 4, 5, 6]) {
      picture = (_, y) => (y >= 0 && y < px ? { d: 6, n: y < px / 2 ? [0, -1, 0] : EYEWARD, mark: INK_MARK.glow } : y >= px ? { d: 5.8, n: [0, -1, 0] } : { d: 6.05, n: EYEWARD });
      for (let y = 0; y < px; y++) expect(inked(0, y), `${px} px, row ${y}`).toBe(0);
      expect(inked(0, -1)).toBeGreaterThan(0.9);
    }
    // Four pixels under the edge and two over it: the narrow side alone is reason enough.
    picture = (_, y) => (y >= 0 && y < 6 ? { d: 6, n: y < 4 ? [0, -1, 0] : EYEWARD, mark: INK_MARK.glow } : { d: 6.05, n: EYEWARD });
    expect(inked(0, 3)).toBe(0);
  });

  it("breathes slowly: the hand hardly changes over a few centimetres and does over a few metres", () => {
    const noise = (x: number) => f("inkNoise", [x * INK.grain, 3.3, 7.1]);
    const list = Array.from({ length: 400 }, (_, i) => noise(i * 0.05));
    for (let i = 1; i < list.length; i++) expect(Math.abs(list[i]! - list[i - 1]!)).toBeLessThan(0.1);
    expect(Math.max(...list)).toBeGreaterThan(0.75);
    expect(Math.min(...list)).toBeLessThan(0.25);
    // A swell of the line is one to two metres long.
    expect(1 / INK.grain).toBeGreaterThan(1);
    expect(1 / INK.grain).toBeLessThan(2);
  });

  it("draws an edge on the nearer side only, as wide as its weight, and nothing on a slanting plane", () => {
    picture = (x) => (x < 0 ? { d: 6, n: EYEWARD } : { d: 30, n: EYEWARD });
    expect(row(-6, 5, 3)).toEqual([0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0]);
    expect(row(-6, 0, 1)).toEqual([0, 0, 0, 0, 0, 1]);
    // The last ring in part, so the weight moves smoothly.
    expect(row(-6, 0, 2.4).map((x) => Number(x.toFixed(6)))).toEqual([0, 0, 0, 0.4, 1, 1]);
    // The sky behind counts as far.
    picture = (x) => (x < 0 ? { d: 6, n: EYEWARD } : { d: 0, n: EYEWARD });
    expect(row(-6, 0, 3)).toEqual([0, 0, 0, 1, 1, 1]);
    // A street running away from the eye: the depth jumps from pixel to pixel, and it is one plane.
    picture = (_, y) => ({ d: 900 / (15 - y), n: UP });
    for (let y = 0; y < 8; y++) expect(line(0, y, 3)).toBe(0);
  });

  it("takes a step in depth for an edge from some 12 cm up", () => {
    const step = (cm: number) => {
      picture = (x) => (x < 0 ? { d: 5, n: EYEWARD } : { d: 5 + cm / 100, n: EYEWARD });
      return line(-1, 0, 3);
    };
    expect(step(11)).toBe(0);
    expect(step(40)).toBe(1);
  });

  it("draws a corner on one of its two faces, broader along the ground than upright", () => {
    picture = (x) => (x < 0 ? { d: 6, n: EYEWARD } : { d: 6, n: UP });
    const drawn = row(-6, 6, 2);
    expect(drawn.slice(6)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(drawn[5]).toBe(1);
    const width = drawn.reduce((a, b) => a + b, 0);
    // Along the ground the hand leans on it: broader than a silhouette.
    expect(width).toBeCloseTo(2 * INK.crease[1], 6);
    expect(INK.crease[1]).toBeGreaterThan(1.3);
    expect(INK.crease[1]).toBeLessThan(2);
    // Upright, between two walls, it is as broad as a silhouette.
    picture = (x) => (x < 0 ? { d: 6, n: EYEWARD } : { d: 6, n: [1, 0, 0] });
    expect(row(-6, 0, 3).reduce((a, b) => a + b, 0)).toBeCloseTo(3 * INK.crease[0], 6);
    expect(INK.crease[0]).toBeGreaterThan(1);
    expect(INK.crease[0]).toBeLessThan(1.6);
  });

  it("draws a plinth's top up to three pixels wide as the line itself, and hands it to the walls as it widens to six", () => {
    const ledge = (px: number, d = 5) => {
      picture = (_, y) => ({ d, n: y >= 0 && y < px ? UP : EYEWARD });
      return { beside: line(0, -1, 1), on: line(0, 0, 1), over: line(0, px, 1), last: line(0, px - 1, 1) };
    };
    for (const px of [1, 2, 3]) expect(ledge(px)).toEqual({ beside: 0, on: 1, over: 0, last: 1 });
    expect(ledge(4).on).toBeCloseTo(2 / 3, 6);
    expect(ledge(4).beside).toBeCloseTo(1 / 3, 6);
    expect(ledge(5).on).toBeCloseTo(1 / 3, 6);
    expect(ledge(5).over).toBeCloseTo(2 / 3, 6);
    expect(ledge(6)).toEqual({ beside: 1, on: 0, over: 1, last: 0 });
    // Whole up to 6 m; past 12 m the sliver comes and goes from column to column, and no row of dashes is drawn.
    expect(ledge(1, 5.9).on).toBe(1);
    expect(ledge(1, 7).on).toBeLessThan(1);
    expect(ledge(1, 9).on).toBeCloseTo(0.5, 6);
    expect(ledge(1, 11).on).toBeGreaterThan(0);
    expect(ledge(1, 12.1).on).toBe(0);
    // A railing's top in front of a far wall is no plinth: its outline is drawn by its depth.
    picture = (_, y) => (y === 0 ? { d: 5, n: UP } : { d: y < 0 ? 5 : 5.4, n: EYEWARD });
    expect(line(0, 0, 0.5)).toBeLessThan(1);
  });

  it("leaves a road marking clean: its lift seen along the road is no silhouette, a bench's height is", () => {
    // The eye 1.5 m over the road, looking along it: a stripe across the picture lies `lift` metres over it.
    const road = (lift: number) => {
      picture = (_, y) => ({ d: (1.5 - (y > 97 && y <= 103 ? lift : 0)) / (y / 800), n: UP });
      const drawn = [98, 99, 100, 101, 102, 103].map((y) => (glsl.call("paintedLine", [[...UP], picture(0, y).d, 100 / 800, 3.6, 1], globals(0, y)).value as number[])[0]!);
      return Math.max(...drawn);
    };
    expect(road(0)).toBe(0);
    expect(road(MARKING_LIFT)).toBe(0);
    // A bench's seat over the ground is a silhouette still.
    expect(road(0.45)).toBeGreaterThan(0.9);
  });

  it("goes round a post by its width, thin on a cable, whole on a wide one, a little more with each pixel", () => {
    const post = (px: number) => {
      picture = (x) => (x >= 0 && x < px ? { d: 6, n: EYEWARD } : { d: 30, n: EYEWARD });
      return row(0, px, 3).reduce((a, b) => a + b, 0);
    };
    expect(post(3)).toBeLessThan(2.5);
    expect(post(5)).toBeLessThan(3);
    expect(post(20)).toBeCloseTo(6, 6);
    // No knots along a gutter: a pixel more of width never adds more than a pixel of ink.
    for (let px = 4; px < 20; px++) expect(Math.abs(post(px + 1) - post(px)), `${px} px`).toBeLessThan(1.01);
    // On its share of the whole: at ten pixels under half is ink.
    expect(post(10) / 10).toBeLessThan(0.5);
  });

  it("draws a gap under four pixels between two walls as one thin line, unbroken as it narrows to one", () => {
    const gap = (px: number) => {
      picture = (x) => (x >= 0 && x < px ? { d: 12.6, n: EYEWARD } : { d: x < 0 ? 9.6 : 9.7, n: EYEWARD });
      return row(-6, 0, 3).reduce((a, b) => a + b, 0);
    };
    expect(gap(1)).toBeCloseTo(1, 6);
    expect(gap(2)).toBeCloseTo(1, 6);
    expect(gap(8)).toBeCloseTo(3, 6);
  });

  it("draws no crease between a cable's end and the wall behind it, and one where a wall meets the ground", () => {
    // A cable three pixels thick, its normal up, 30 cm in front of a wall 14 m away; and a box's top by the wall, eight thick.
    const end = (px: number, off: number) => {
      picture = (_, y) => (y >= 0 && y < px ? { d: 14 - off, n: UP } : { d: 14, n: EYEWARD });
      return line(0, -1, 3);
    };
    expect(end(3, 0.3)).toBe(0);
    expect(end(8, 0.3)).toBe(1);
    // Past a third of a metre the top stands before the wall and does not meet it: the wall has no line of it.
    expect(end(8, INK.corner - 0.01)).toBe(1);
    expect(end(8, INK.corner + 0.01)).toBe(0);
    expect(INK.corner).toBeGreaterThan(0.31);
    expect(INK.corner).toBeLessThan(0.45);
    // The pavement that stops 10 cm short of the wall lies a third of a metre nearer in depth where it hides the wall's foot.
    picture = (_, y) => (y >= 0 ? { d: 4.97, n: EYEWARD } : { d: 4.66 + 0.02 * (y + 1), n: UP });
    expect(line(0, 0, 3)).toBe(1);
    expect(line(0, 1, 3)).toBe(1);
    // Where the pavement lies a little lower than the wall's foot, the ground at the edge is a step further off: the line stays.
    picture = (_, y) => (y >= 0 ? { d: 4, n: EYEWARD } : { d: 4.22 + 0.012 * y, n: UP });
    expect(line(0, 0, 3)).toBe(1);
    expect(line(0, 1, 3)).toBe(1);
    // A ground in steps of half a metre meets the wall by its run and a third of a metre more, not by twice that.
    const meets = (gap: number) => {
      picture = (_, y) => (y >= 0 ? { d: 20, n: EYEWARD } : { d: 20 - gap + 0.5 * (y + 1), n: UP });
      return line(0, 0, 0.5);
    };
    expect(meets(INK.corner + 0.5 * INK.run - 0.02)).toBeCloseTo(0.5 * INK.crease[1], 6);
    expect(meets(INK.corner + 0.5 * INK.run + 0.02)).toBe(0);
    expect(INK.run).toBeGreaterThan(1);
    expect(INK.run).toBeLessThan(2);
    // The ground runs towards the eye by half a metre a pixel: its line at the wall's foot is whole all the same.
    picture = (_, y) => (y >= 0 ? { d: 20, n: EYEWARD } : { d: 20 + 0.45 * y, n: UP });
    expect(line(0, 0, 3)).toBeGreaterThan(0.9);
    expect(line(0, 1, 3)).toBeGreaterThan(0.9);
  });

  it("draws a gutter's or a door frame's edge on it, not in shreds on the wall behind, and a true corner on one face as ever", () => {
    // A box nine pixels wide by the wall, its narrow sides turned: one looks to the side the corner's line falls on the wall by.
    const box = (before: number, side: V3) => {
      picture = (x) => (x >= 0 && x < 9 ? { d: 10 - before, n: side } : { d: 10, n: EYEWARD });
      return { wall: row(-6, 0, 3).concat(row(9, 15, 3)).reduce((a, b) => a + b, 0), box: row(0, 9, 3).reduce((a, b) => a + b, 0) };
    };
    // Which way the line leans: with `inkSide` up, a side a little downward leaves the line to itself, one a little upward to the wall.
    for (const lean of [0.3, -0.3]) {
      const side: V3 = [Math.sqrt(1 - lean * lean), lean, 0];
      const off = box(INK.flush + 0.02, side);
      expect(off.wall, `lean ${lean}`).toBe(0);
      expect(off.box).toBeGreaterThan(1.9);
      const on = box(INK.flush - 0.02, side);
      expect(on.wall > 0, `lean ${lean}`).toBe(lean > 0);
      expect(on.box > 0).toBe(lean < 0);
    }
    expect(INK.flush).toBeGreaterThan(0.02);
    expect(INK.flush).toBeLessThan(0.08);
    // Two walls that meet at a corner and run off from the eye have it on one face, whole.
    picture = (x) => (x < 0 ? { d: 10 + 0.1 * x, n: [-0.7, 0.05, -0.7] } : { d: 10 - 0.1 * x, n: [0.7, 0, -0.7] });
    expect(row(-6, 0, 2).reduce((a, b) => a + b, 0)).toBe(0);
    expect(row(0, 6, 2).reduce((a, b) => a + b, 0)).toBeGreaterThan(2);
  });

  it("keeps a narrow frame its colour: its corner's line stops at the frame's own width, whatever faces as it does behind", () => {
    // A white frame five pixels wide between its side face and the door set back behind it, which looks the same way.
    const frame = (back: number, d = 12) => {
      picture = (x) => (x < 0 ? { d: d - 0.01, n: [-0.995, 0.1, 0] } : { d: x < 5 ? d : d + back, n: EYEWARD });
      return row(0, 5, 3.6).reduce((a, b) => a + b, 0);
    };
    expect(frame(0)).toBeGreaterThan(4);
    expect(frame(0.15)).toBeLessThan(2);
    // Two pixels in, where the frame has no room for the line: gone from four centimetres back near, from half a hundredth of
    // the distance far off.
    const inner = (d: number, back: number) => (frame(back, d), line(1, 0, 2));
    expect([0.035, 0.085].map((back) => inner(5, back))).toEqual([1, 0]);
    expect([0.075, 0.17].map((back) => inner(16, back))).toEqual([1, 0]);
  });

  it("thins out where lines stand on every side of a pixel, far off only, so nets of cables do not run into a blot", () => {
    // Bars one pixel wide, two apart: every bar has the far wall on both sides, above and below too in the second picture.
    const dark = (d: number, net: boolean) => {
      picture = (x, y) => (x % 3 === 0 && (!net || y % 3 === 0) ? { d, n: EYEWARD } : { d: d * 4, n: EYEWARD });
      return 1 - (glsl.call("paintedInk", [[1, 1, 1], 1, [...EYEWARD], d], globals(0, 0)).value as number[])[0]!;
    };
    expect(dark(20, true)).toBeLessThan(0.55 * dark(3, true));
    expect(dark(20, true)).toBeGreaterThan(0.3 * dark(3, true));
    expect(dark(20, false)).toBeGreaterThan(1.3 * dark(20, true));
  });

  it("takes how the surface is turned from the pixel's own ray", () => {
    // Ground at the foot of the picture, seen along a ray going down: the marking's step is not drawn. The same step on a wall is.
    const inked = (n: V3) => {
      picture = (x) => (x < 0 ? { d: 12, n } : { d: 12.5, n });
      const u = { ...globals(-1, 0), inkAcross: [0.9, 0, 0], inkUp: [0, 0.5, 0], vUV: [-1, 0] };
      // vUV is in pixels here: the ray of the pixel comes out of the middle, set to look slightly down.
      return 1 - (glsl.call("paintedInk", [[1, 1, 1], 1, [...n], 12], { ...u, inkMiddle: [2.7, 0.35, 1] }).value as number[])[0]!;
    };
    expect(inked(EYEWARD)).toBeGreaterThan(0.6);
    expect(inked(UP)).toBeLessThan(0.05);
  });

  it("goes out into the haze's colour far off instead of ending", () => {
    picture = (x) => (x < 0 ? { d: 60, n: EYEWARD } : { d: 300, n: EYEWARD });
    const scene = [0.3, 0.2, 0.5];
    const ink = (air: number) => glsl.call("paintedInk", [scene, 1, [...EYEWARD], 60], globals(-1, 0, air)).value as number[];
    const off = (c: number[]) => Math.hypot(...c.map((x, i) => x - AIR[i]!));
    // Today's line is almost gone at 60 m; this one is there in clear air, and in thick haze it is the haze.
    expect(off(ink(0))).toBeGreaterThan(0.2);
    expect(off(ink(1 / 60))).toBeLessThan(0.6 * off(ink(0)));
    expect(off(ink(1 / 15))).toBeLessThan(0.01);
    // And weaker with it: against a light brighter than the haze a net of far lines is no scribble.
    const over = (air: number) => (glsl.call("paintedInk", [[1, 1, 1], 1, [...EYEWARD], 60], globals(-1, 0, air)).value as number[])[0]!;
    expect(1 - over(1 / 15)).toBeGreaterThan(0.1);
    expect(1 - over(1 / 15)).toBeLessThan(0.25);
  });

  it("finds the point of the world under a pixel, so the hand stays on the wall as the camera moves", () => {
    const eye = new Vector3(3, 1.6, -8);
    const point = new Vector3(6.2, 4.4, 9.5);
    for (const [target, shift] of [[new Vector3(4, 2, 6), 0], [new Vector3(7, 5, 12), 0], [new Vector3(5, 3, 8), 0.4]] as const) {
      const view = Matrix.LookAtLH(eye, target, Vector3.Up());
      const lens = Matrix.PerspectiveFovLH(1.1, 16 / 9, 0.1, 700);
      lens.addAtIndex(9, -shift);
      const camera = { getViewMatrix: () => view, getProjectionMatrix: () => lens } as unknown as Camera;
      const u: Record<string, Vector3> = {};
      const colours: string[] = [];
      new PaintedInk(camera, { rig: () => NIGHT_RIG, rim: () => [0.5, 0.25, 0.125, 0.75] }).apply({ setFloat4: (k, ...v) => colours.push(`${k} ${v.join(" ")}`), setVector3: (k, v) => (u[k] = v.clone()), setColor3: (k, c) => colours.push(`${k} ${c.toHexString().toLowerCase()}`), setFloat: (k, v) => colours.push(`${k} ${v}`) });
      const seen = Vector3.TransformCoordinates(point, view);
      const on = Vector3.TransformCoordinates(seen, lens);
      const back = u["inkEye"]!.add(u["inkMiddle"]!.add(u["inkAcross"]!.scale(on.x)).add(u["inkUp"]!.scale(on.y)).scale(seen.z));
      expect(Vector3.Distance(back, point)).toBeLessThan(1e-4);
      expect(colours).toEqual(["inkRim 0.5 0.25 0.125 0.75", `airColor ${NIGHT_RIG.fogColor.toLowerCase()}`, `airDensity ${NIGHT_RIG.fogDensity}`]);
    }
  });
});
