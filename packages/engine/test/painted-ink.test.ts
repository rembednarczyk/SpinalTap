import { describe, expect, it } from "vitest";
import { type Camera, Matrix, Vector3 } from "../src/babylon";
import { LINE_ART_FRAGMENT } from "../src/npr/line-art";
import { NIGHT_RIG } from "../src/npr/lighting";
import { INK, INK_MARK, PAINTED_INK, PAINTED_INK_GLSL, PAINTED_LINE_GLSL, PaintedInk } from "../src/npr/painted-ink";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { MARKING_LIFT } from "../src/renderer/mapcity/marking-plan";
import { type Value, glslProgram, preprocess } from "./glsl-run";

/** The painted ink of the trial look (ADR-0143, `?look=kreska`), run on the CPU (`glsl-run.ts`) over drawn-up buffers. */

type V3 = readonly [number, number, number];
interface Spot {
  readonly d: number;
  readonly n: V3;
}
const EYEWARD: V3 = [0, 0, -1];
const UP: V3 = [0, 1, 0];
/** The picture under the pass: depth and normal at a pixel, one pixel to a unit of vUV. */
let picture: (x: number, y: number) => Spot = () => ({ d: 10, n: EYEWARD });
const at = (uv: Value): Spot => picture(Math.round((uv as number[])[0]!), Math.round((uv as number[])[1]!));
const glsl = glslProgram(PAINTED_INK_GLSL + PAINTED_LINE_GLSL, [], { depthAt: (uv) => at(uv!).d, normalAt: (uv) => [...at(uv!).n] });
const f = (name: string, ...args: Value[]): number => glsl.call(name, args).value as number;

const INK_COLOR = [0.02, 0.02, 0.05];
const AIR = [0.3, 0.2, 0.5];
const globals = (x: number, y: number, air = 0): Record<string, Value> => ({
  texel: [1, 1], lineParams: [1, 0.035, 0.35, 70], inkSide: [0, 1, 0], vUV: [x, y], inkEye: [0, 0, 0], inkMiddle: [0, 0, 1], inkAcross: [1e-6, 0, 0], inkUp: [0, 1e-6, 0],
  inkColor: INK_COLOR, inkStrength: 1, airColor: AIR, airDensity: air,
});
/** The line's strength at a pixel for a line of this weight. */
const line = (x: number, y: number, weight: number): number => {
  const s = picture(x, y);
  return (glsl.call("paintedLine", [[...s.n], s.d, 1, weight, 1], globals(x, y)).value as number[])[0]!;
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
    expect(written([PAINTED_INK])).toBe(`gl_FragColor = vec4(color, fill > 0.0 ? ${INK_MARK.alpha.toFixed(1)} : 1.0);`);
    // The mark is read below the threshold, the world's own alpha above it.
    expect(INK_MARK.alpha).toBeLessThan(INK_MARK.figure);
    expect(INK_MARK.figure).toBeLessThan(1);
  });

  it("is broad on what is near and a hair far off, never thicker with distance", () => {
    const w = (d: number) => f("inkWeight", d, 0.5, 0);
    // Today's line is 1.5 px wide at any distance.
    expect(w(6)).toBeGreaterThan(3);
    expect(w(6)).toBeLessThan(4.5);
    expect(w(44)).toBeCloseTo(1.02, 1);
    expect(w(22) / w(44)).toBeCloseTo(2, 1);
    expect(w(150)).toBeLessThan(0.7);
    expect(w(150)).toBeGreaterThan(0.4);
    for (let d = 0; d < 300; d += 3) expect(w(d + 3)).toBeLessThanOrEqual(w(d));
  });

  it("is pressed and lifted by the hand near, with an even hand far off", () => {
    const ratio = (d: number) => f("inkWeight", d, 1, 0) / f("inkWeight", d, 0, 0);
    expect(ratio(10)).toBeGreaterThan(1.8);
    expect(ratio(10)).toBeLessThan(3);
    expect(ratio(39)).toBeCloseTo(ratio(10), 6);
    expect(ratio(70)).toBeLessThan(ratio(39));
    expect(ratio(111)).toBeCloseTo(1, 6);
  });

  it("keeps one thin line on the characters, whatever the distance and the hand", () => {
    for (const d of [1, 8, 40]) for (const press of [0, 1]) expect(f("inkWeight", d, press, 1)).toBeCloseTo(INK.figure, 9);
    // About a pixel: under today's 1.5, and not a line that breaks up.
    expect(INK.figure).toBeGreaterThan(0.7);
    expect(INK.figure).toBeLessThan(1.2);
    // Read from the scene's alpha: at 6 m a pixel three in from the edge is inked on a wall and clean on a character.
    picture = (x) => (x < 0 ? { d: 6, n: EYEWARD } : { d: 30, n: EYEWARD });
    const inked = (alpha: number) => (glsl.call("paintedInk", [[1, 1, 1], alpha, [...EYEWARD], 6], globals(-3, 0)).value as number[])[0]!;
    expect(inked(1)).toBeLessThan(0.7);
    expect(inked(INK_MARK.alpha)).toBe(1);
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

  it("draws a corner on one of its two faces, thinner than a silhouette", () => {
    picture = (x) => (x < 0 ? { d: 6, n: EYEWARD } : { d: 6, n: UP });
    const drawn = row(-6, 6, 3);
    expect(drawn.slice(6)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(drawn[5]).toBe(1);
    expect(drawn.reduce((a, b) => a + b, 0)).toBeGreaterThan(2);
    expect(drawn.reduce((a, b) => a + b, 0)).toBeLessThan(3);
  });

  it("leaves a sliver of a ledge alone and takes the line up as the face widens to four pixels", () => {
    const ledge = (px: number) => {
      picture = (_, y) => ({ d: 6, n: y >= 0 && y < px ? UP : EYEWARD });
      return line(0, -1, 1);
    };
    expect(ledge(1)).toBe(0);
    expect(ledge(2)).toBeCloseTo((1 / 3) * INK.crease, 6);
    expect(ledge(3)).toBeCloseTo((2 / 3) * INK.crease, 6);
    expect(ledge(4)).toBeCloseTo(INK.crease, 6);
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

  it("goes round a lantern or a cable with one thin line, round a wide post with the whole one", () => {
    const post = (px: number) => {
      picture = (x) => (x >= 0 && x < px ? { d: 6, n: EYEWARD } : { d: 30, n: EYEWARD });
      return row(0, px, 3).reduce((a, b) => a + b, 0);
    };
    expect(post(7)).toBe(2);
    expect(post(20)).toBe(6);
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
      new PaintedInk(camera, () => NIGHT_RIG).apply({ setVector3: (k, v) => (u[k] = v.clone()), setColor3: (k, c) => colours.push(`${k} ${c.toHexString().toLowerCase()}`), setFloat: (k, v) => colours.push(`${k} ${v}`) });
      const seen = Vector3.TransformCoordinates(point, view);
      const on = Vector3.TransformCoordinates(seen, lens);
      const back = u["inkEye"]!.add(u["inkMiddle"]!.add(u["inkAcross"]!.scale(on.x)).add(u["inkUp"]!.scale(on.y)).scale(seen.z));
      expect(Vector3.Distance(back, point)).toBeLessThan(1e-4);
      expect(colours).toEqual([`airColor ${NIGHT_RIG.fogColor.toLowerCase()}`, `airDensity ${NIGHT_RIG.fogDensity}`]);
    }
  });
});
