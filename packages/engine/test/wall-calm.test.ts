import { describe, expect, it } from "vitest";
import { MONUMENT_MARK } from "../src/npr/dusk-look";
import { FILM } from "../src/npr/film-curve";
import { PAINT_MARK } from "../src/npr/paint-look";
import { PAINTED_INK } from "../src/npr/painted-ink";
import { PAINTED, PAINT_SAMPLER, WALL_PAINT, WALL_PAINT_GLSL } from "../src/npr/wall-paint";
import { plainMeta, roofMeta, trimMeta, wallMeta } from "../src/renderer/mapcity/facade-frame";
import { type Value, glslProgram } from "./glsl-functions";
import { GAMMA, META, SEED, but, seenOf, wall } from "./painted-wall";
import { toonPixel } from "./toon-pixel";

/** What keeps a painted wall calm (ADR-0143 P1d-1): a house of one colour, plain trims and boards, soft roofs and haze, and where each of them ends. */

const GREY = [0.4, 0.4, 0.4] as const;
/** Red over green as told, as bright as the grey. */
const reddish = (over: number): number[] => {
  const c = [over, 1, 0.8];
  return c.map((x) => (x * 0.4) / seenOf(c));
};
const THIN = Number(PAINT_MARK.thin.toFixed(5));
/** A pixel of a facade 6 m off, plain wall, with every pattern told alike. */
const pixel = (pattern: readonly [number, number], at: Record<string, Value>, defines: readonly string[] = [PAINTED]) =>
  toonPixel({ defines: ["FACADE", ...defines], pattern: () => pattern, with: { sunColor: [0, 0, 0], rimStrength: 0, vUV: [0.1, 12], vUV2: META, cameraPosition: [0, 1, 6], ...at } });

describe("a house in the shade", () => {
  /** The colour of the shade in the patches told, in the light of 0.08. */
  const shade = (albedo: readonly number[], hue: number, rust: number, o: Parameters<typeof wall>[1] = {}) => wall(but({ hue: [hue, 0.5, 0.5], rust: [rust, 0.5, 0.5] }), { albedo, light: 0.2, ...o }).shade;
  const rb = (c: readonly number[]) => c[0]! / c[2]!;
  /** How far the patches turn a house's hue: 0 for one of one colour. */
  const turned = (over: number) => {
    const of = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([h, r]) => rb(shade(reddish(over), h!, r!)));
    return Math.max(...of) / Math.min(...of) - 1;
  };

  it("of brick or brown plaster is of one colour, a grey one goes in patches of plum, navy and rust, and one between them in fainter ones", () => {
    const whole = turned(1);
    expect(whole).toBeGreaterThan(0.3);
    expect(turned(1.028)).toBeCloseTo(whole, 6);
    expect(turned(1.035)).toBeLessThan(whole * 0.99);
    expect(turned(1.06)).toBeGreaterThan(0.2 * whole);
    expect(turned(1.06)).toBeLessThan(0.8 * whole);
    expect(turned(1.085)).toBeGreaterThan(0.005);
    expect(turned(1.092)).toBeLessThan(1e-9);
    expect(turned(1.4)).toBeLessThan(1e-9);
  });

  it("of brick has the same patches lighter and darker instead, half by the one noise and half by the other", () => {
    const light = (hue: number, rust: number) => seenOf(shade(reddish(1.25), hue, rust)) / seenOf(shade(reddish(1.25), 0.5, 0.5));
    expect(light(1, 1)).toBeCloseTo((1 + 2.4 * 0.5) ** 0.3, 6);
    expect(light(0.8, 0.6)).toBeCloseTo((1 + 2.4 * 0.2) ** 0.3, 6);
    expect(light(1, 0)).toBeCloseTo(1, 6);
    expect(light(0, 1)).toBeCloseTo(1, 6);
    // Where both are at their least there is a rest of it, no hole.
    expect(light(0.1, 0.1)).toBeCloseTo(0.05 ** 0.3, 5);
    expect(light(0, 0)).toBeCloseTo(0.05 ** 0.3, 6);
    expect(light(0.14, 0.14)).toBeGreaterThan(light(0, 0) * 1.1);
  });

  it("has its hue by the light on it and not by its strokes, or each of them would have its own", () => {
    // Between the two brightnesses of the shade, where a light stroke would lie half out of it.
    const at = (broad: number, light: number, albedo: readonly number[] = GREY) => rb(wall(but({ broad: [0.5, broad, 0.5], hue: [0, 0.5, 0.5], rust: [0, 0.5, 0.5] }), { albedo, light }).shade);
    // A blue house has a hue of its own besides, which comes back by the light as well.
    for (const light of [0.45, 0.6, 0.8]) for (const albedo of [GREY, [0.3, 0.4, 0.6]]) expect(at(1, light, albedo), `${light} ${albedo}`).toBeCloseTo(at(0, light, albedo), 9);
    const left = (light: number) => Math.abs(at(0.5, light) - 1);
    expect(left(0.45)).toBeGreaterThan(1.4 * left(0.6));
    expect(left(0.6)).toBeGreaterThan(2 * left(0.8));
    // Half of it exactly halfway between the two, in the light there is.
    expect(at(0.5, 0.6)).toBeCloseTo(at(0.5, 0.1) ** 0.5, 6);
  });
});

describe("the wall round a board", () => {
  /** The middle of a board under a ground floor of 3.2 m. */
  const MIDDLE = 3.2 * 1.25 - 0.45;
  const patch = (off: number, style = 9, storey = 3.2) => {
    const at = (r: number) => wall(but({ patch: [r, 0.5, 0.5] }), { up: storey * 1.25 - 0.45 + off, meta: wallMeta(storey, 3, style, SEED) }).albedo[0]!;
    // The share left of a patch between its darkest and its lightest.
    return ((at(1) / at(0)) ** (1 / GAMMA) - 1) / 0.5;
  };

  it("has no patch of its colour behind the letters, and they come back over a third of a metre, above and below", () => {
    for (const side of [1, -1]) {
      expect(patch(side * 0.6)).toBeCloseTo(0, 6);
      expect(patch(side * 0.64)).toBeCloseTo(0, 6);
      expect(patch(side * 0.7)).toBeGreaterThan(0.01);
      expect(patch(side * 0.825)).toBeGreaterThan(0.35);
      expect(patch(side * 0.825)).toBeLessThan(0.65);
      expect(patch(side * 0.95)).toBeLessThan(0.99);
      expect(patch(side * 1.01)).toBeCloseTo(1, 5);
    }
  });

  it("is so only where a shop is, for no other house has a board", () => {
    for (const style of [1, 5, 7]) expect(patch(0, style), String(style)).toBeCloseTo(1, 5);
    for (const style of [8, 9, 15]) expect(patch(0, style), String(style)).toBeCloseTo(0, 6);
    // Nor under a storey lower than a shop's.
    expect(patch(0, 9, 1.9)).toBeCloseTo(1, 5);
    expect(patch(0, 9, 2.1)).toBeCloseTo(0, 6);
  });

  it("has the one hue there in the shade as well, whatever the patch round it", () => {
    const hue = (h: number, r: number, off: number) => wall(but({ hue: [h, 0.5, 0.5], rust: [r, 0.5, 0.5] }), { albedo: GREY, up: MIDDLE + off, meta: wallMeta(3.2, 3, 9, SEED) }).out["shadeHue"] as number[];
    const plain = hue(0.5, 0.5, 0);
    for (const [h, r] of [[0, 0], [1, 0], [0, 1]] as const) hue(h, r, 0).forEach((x, i) => expect(x).toBeCloseTo(plain[i]!, 9));
    // Halfway from the plum to the navy.
    plain.forEach((x, i) => expect(x).toBeCloseTo((hue(0, 0, 1.01)[i]! + hue(1, 0, 1.01)[i]!) / 2, 6));
    expect(hue(0, 1, 1.01)[0]! / hue(0, 1, 1.01)[1]!).toBeGreaterThan(1.3 * (plain[0]! / plain[1]!));
  });
});

/** On a monument, which the dusk marks over its style (`monumentLit`). */
const monument = ([x, y]: readonly number[]): number[] => [x!, y! + MONUMENT_MARK];

describe("a trim, the frame of a window or a cornice", () => {
  const meta = trimMeta(SEED);
  const of = (at: Parameters<typeof but>[0], o: Parameters<typeof wall>[1] = {}) => wall(but(at), { meta, ...o });
  const [even, day] = WALL_PAINT.even;

  it("has no strokes, neither in its colour nor in the shade, and the edge of no light is moved on it", () => {
    const painted = { broad: [0.5, 1, 1], fine: [0.5, 1, 0.5] } as const;
    expect(of(painted)).toMatchObject({ edge: 0, dab: 1, albedo: of({}).albedo });
    expect(of(painted, { light: 0.1 }).shade).toEqual(of({}, { light: 0.1 }).shade);
    // The wall beside it has.
    expect(wall(but(painted)).edge).toBeGreaterThan(0.2);
    // The light up it falls off without a step.
    const at = (stucco: number) => glslProgram(WALL_PAINT_GLSL, [PAINTED, "FACADE"], { texture2D: () => [0, 0, 0, 1], fwidth: () => [0, 0] }).call("brushedAt", [[2, 1.1]], { stucco, brushEdge: 0 }).value;
    expect(at(1)).toEqual([2, 1.1]);
    expect(at(0)).toEqual([2, 1.35]);
    expect([of({}).out["stucco"], wall(but({})).out["stucco"]]).toEqual([1, 0]);
  });

  it("has two fifths of the patches and four of the streaks, and their light back", () => {
    const red = (at: Parameters<typeof but>[0]) => (of(at).albedo[0]! / (0.5 * even * 1.05)) ** (1 / GAMMA);
    expect(red({})).toBeCloseTo(1, 6);
    expect(red({ patch: [1, 0.5, 0.5] })).toBeCloseTo(1 + 0.4 * 0.5 * 0.4, 6);
    expect(red({ patch: [0, 0.5, 0.5] })).toBeCloseTo(1 - 0.4 * 0.5 * 0.4, 6);
    expect(red({ streak: [0.9, 0.5, 0.5] })).toBeCloseTo(1 - 0.5 * 0.8, 6);
    // By day as well, of the day's deeper patches.
    const byDay = (at: Parameters<typeof but>[0]) => (of(at, { night: 0 }).albedo[0]! / (0.5 * day * 1.05)) ** (1 / GAMMA);
    expect(byDay({})).toBeCloseTo(1, 6);
    expect(byDay({ patch: [1, 0.5, 0.5] })).toBeCloseTo(1 + 1.7 * 0.4 * 0.5 * 0.4, 6);
    expect(byDay({ patch: [0, 0.5, 0.5] })).toBeCloseTo(1 - 1.7 * 0.4 * 0.5 * 0.4, 6);
  });

  it("is of one hue in the shade, whatever the patch it stands in", () => {
    const hue = (h: number, r: number) => of({ hue: [h, 0.5, 0.5], rust: [r, 0.5, 0.5] }).out["shadeHue"] as number[];
    for (const [h, r] of [[0, 0], [1, 0], [0, 1]] as const) expect(hue(h, r)).toEqual(hue(0.5, 0.5));
  });

  it("is marked for a light brush, or a frame would run together with its window; the wall is not", () => {
    const mark = (vUV2: readonly number[]) => pixel([0.5, 0.5], { vUV2: [...vUV2] }, [PAINTED_INK, PAINTED])[3];
    expect(mark(meta)).toBe(THIN);
    for (const style of [1, 9]) expect(mark(wallMeta(3.2, 3, style, SEED)), String(style)).toBe(1);
    expect(mark(roofMeta(SEED))).toBe(1);
  });

  it("is one on a monument as well, and a wall without windows is one nowhere", () => {
    const mark = (vUV2: readonly number[]) => pixel([0.5, 0.5], { vUV2: [...vUV2] }, [PAINTED_INK, PAINTED, "DUSK"])[3];
    for (const on of [(m: readonly number[]) => m, monument]) {
      expect(mark(on(meta))).toBe(THIN);
      expect(mark(on(plainMeta(SEED)))).toBe(1);
      expect([wall(but({}), { meta: on(meta) }), wall(but({}), { meta: on(plainMeta(SEED)) })].map((w) => w.out["stucco"])).toEqual([1, 0]);
    }
  });
});

describe("a roof", () => {
  const seen: { uv: number[]; soft: Value | undefined }[] = [];
  const roof = (cloud: number, light = 0.05, p: readonly number[] = [30, 10, 60]) => {
    const texture2D = (_: Value, uv: Value, soft?: Value): Value => (seen.push({ uv: [...(uv as number[])], soft }), [cloud, 0.5, 0.5, 1]);
    const { value, out } = glslProgram(WALL_PAINT_GLSL, [PAINTED, "FACADE"], { texture2D, fwidth: () => [0, 0] }).call("roofShade", [[light, light, light], [...p]], { [PAINT_SAMPLER]: 7 });
    return { over: (value as number[])[0]! / light, haze: out["hazeWash"] as number };
  };

  it("goes in soft patches, whole in the shade and two fifths of them in the light, as bright on the average", () => {
    for (const light of [0.05, 0.3, 0.6]) expect(roof(0.5, light).over, String(light)).toBeCloseTo(1, 9);
    for (const light of [0.05, 0.119]) for (const cloud of [0.3, 0.8]) expect(roof(cloud, light).over, `${light} ${cloud}`).toBeCloseTo(1 + 2 * (cloud - 0.5), 6);
    for (const light of [0.361, 0.8]) expect(roof(0.8, light).over, String(light)).toBeCloseTo(1 + 2 * 0.4 * 0.3, 6);
    expect(roof(0.8, 0.24).over).toBeCloseTo(1 + 2 * 0.7 * 0.3, 6);
    // How dark it is, the eye says and not one of its colours: a red and a blue roof of one brightness are alike.
    for (const c of [[0.7, 0.09, 0.09], [0.1, 0.2, 0.9]]) {
      const dark = c.map((x) => (x * 0.24) / seenOf(c));
      const { value } = glslProgram(WALL_PAINT_GLSL, [PAINTED, "FACADE"], { texture2D: () => [0.8, 0.5, 0.5, 1], fwidth: () => [0, 0] }).call("roofShade", [dark, [0, 0, 0]], { [PAINT_SAMPLER]: 7 });
      expect((value as number[])[0]! / dark[0]!, String(c)).toBeCloseTo(1 + 2 * 0.7 * 0.3, 6);
    }
  });

  it("has them 30 m to a tile, far coarser than the strokes, and moved with its height, so that two steps of a roof are not alike", () => {
    seen.length = 0;
    roof(0.5);
    expect(seen[0]!.uv[0]).toBeCloseTo((30 + 0.37 * 10) / 30, 9);
    expect(seen[0]!.uv[1]).toBeCloseTo((60 + 0.61 * 10) / 30, 9);
    expect(seen[0]!.soft).toBe(3.5);
  });

  it("is what lies flat, a wall leaning by less than half is one still, and the top of a sill is a trim as its front is", () => {
    const dark = { ambientColor: [0.1, 0.1, 0.1] };
    /** How far a patch goes in the dark, over the strokes alone. */
    const patches = (vUV2: readonly number[], up: number) => {
      const at = { ...dark, vUV2: [...vUV2], vNormal: [0, up, Math.sqrt(1 - up * up)] };
      return pixel([0.8, 0.5], at)[0]! / pixel([0.5, 0.5], at)[0]!;
    };
    for (const up of [0.51, 1]) for (const meta of [META, roofMeta(SEED)]) expect(patches(meta, up), `${up} ${meta}`).toBeCloseTo(1.6, 2);
    for (const up of [0.51, 1]) expect(patches(trimMeta(SEED), up), String(up)).toBeCloseTo(1, 9);
    // On a monument too.
    for (const up of [0.51, 1]) expect([patches(monument(trimMeta(SEED)), up), patches(monument(roofMeta(SEED)), up)].map((x) => x.toFixed(2)), String(up)).toEqual(["1.00", "1.60"]);
    // The strokes of a wall are far stronger in the dark than a roof's, up to where it is a roof.
    const strokes = (up: number) => {
      const at = { ...dark, vNormal: [0, up, Math.sqrt(1 - up * up)] };
      return pixel([0.5, 1], at)[0]! / pixel([0.5, 0], at)[0]!;
    };
    for (const up of [0.3, 0.4, 0.49]) expect(strokes(up), String(up)).toBeGreaterThan(1.5);
    expect(strokes(0.51)).toBeCloseTo((1.17 / 0.83) ** 0.7, 2);
  });

  it("and a far house hand their patches on to the haze before them, the ground does not", () => {
    for (const cloud of [0.3, 0.5, 0.8]) expect(roof(cloud).haze).toBeCloseTo(1 + 1.6 * (cloud - 0.5), 9);
    const far = { fogDensity: 10 };
    const over = (r: number, at: Record<string, Value>, defines?: readonly string[]) => pixel([r, 0.5], { ...far, ...at }, defines)[2]! / 0.15;
    for (const r of [0.2, 0.5, 0.9]) {
      expect(over(r, {}), `wall ${r}`).toBeCloseTo(1 + 1.6 * (r - 0.5), 6);
      expect(over(r, { vNormal: [0, 1, 0], vUV2: [...roofMeta(SEED)] }), `roof ${r}`).toBeCloseTo(1 + 1.6 * (r - 0.5), 6);
      expect(over(r, {}, []), `the player's game ${r}`).toBeCloseTo(1, 6);
      const ground = toonPixel({ defines: ["MAP_GROUND", "UV2", PAINTED], pattern: () => [r, 0.5], with: { ...far, vNormal: [0, 1, 0], vUV2: [1, 0], cameraPosition: [0, 5, 6] } });
      expect(ground[2]! / 0.15, `ground ${r}`).toBeCloseTo(1, 6);
    }
  });
});

describe("the patterns", () => {
  it("lie on the wall and on the roof and not on the picture: the camera goes by, they stay; another place has others", () => {
    // Every texel its own, slowly turning.
    const texels = (u: number, v: number) => [0.5 + 0.3 * Math.sin(5 * u + 3 * v), 0.5 + 0.3 * Math.sin(7 * v - 4 * u + 1)] as const;
    const at = (place: readonly number[], eye: readonly number[], surface: Record<string, Value>) => {
      const looks: string[] = [];
      const color = toonPixel({
        defines: ["FACADE", PAINTED],
        pattern: (u, v) => (looks.push(`${u.toFixed(6)} ${v.toFixed(6)}`), texels(u, v)),
        with: { sunColor: [0, 0, 0], rimStrength: 0, vUV: [0.1, 12], vWorldPos: [...place], cameraPosition: place.map((x, i) => x + eye[i]!), ...surface },
      });
      return { looks, color };
    };
    const wallAt = { vUV2: [...META], vNormal: [0, 0, 1] };
    const roofAt = { vUV2: [...roofMeta(SEED)], vNormal: [0, 1, 0] };
    for (const [name, surface] of [["wall", wallAt], ["roof", roofAt]] as const) {
      const here = at([3, 12, -7], [0, 3, 6], surface);
      const moved = at([3, 12, -7], [4, 1, 9], surface);
      expect(here.looks.length, name).toBeGreaterThan(1);
      expect(moved.looks, name).toEqual(here.looks);
      moved.color.forEach((x, i) => expect(x, name).toBeCloseTo(here.color[i]!, 9));
      // Along it and across it, each of its patterns.
      for (const place of [[8, 12, -7], ...(name === "roof" ? [[3, 12, -2]] : [[3, 14, -7]])]) {
        const there = at(place, [0, 3, 6], surface);
        there.looks.forEach((x, i) => expect(x, `${name} ${place} ${i}`).not.toBe(here.looks[i]));
        expect(Math.abs(there.color[0]! / here.color[0]! - 1), `${name} ${place}`).toBeGreaterThan(0.01);
      }
    }
  });
});

describe("the paint between day and night", () => {
  it("is the night's at dusk's full light, the day's at half of it, and half of each between them", () => {
    // Lit well over the shade, the patch alone: 0.2 of the colour at night, 1.7 times as much by day.
    const patch = (selfLit: number) => {
      const at = { ambientColor: [1.5, 1.5, 1.5], selfLit };
      return 1 - (pixel([0, 0.5], at)[0]! / pixel([0.5, 0.5], at)[0]!) ** FILM.gamma;
    };
    expect(patch(1)).toBeCloseTo(0.2, 4);
    expect(patch(0.75)).toBeCloseTo(0.2 * 1.35, 4);
    expect(patch(0.5)).toBeCloseTo(0.2 * 1.7, 4);
  });
});

describe("how well the setts can be seen", () => {
  const clear = (x: number, z: number) => {
    const { out } = glslProgram(WALL_PAINT_GLSL, [PAINTED], { texture2D: () => [0, 0, 0, 1], fwidth: () => [x, z] }).call("settsClear", [[0, 0]]);
    return { setts: out["settsSeen"] as number, courses: out["coursesSeen"] as number, half: out["courseHalf"] as number };
  };

  it("goes by the worse of the two ways across them, whichever it is", () => {
    // 12 cm in half a pixel: gone; in 1.8: all there.
    expect(clear(0.01, 0.01).setts).toBe(1);
    expect(clear(0.12 / 0.49, 0.01).setts).toBe(0);
    expect(clear(0.01, 0.12 / 0.49).setts).toBe(0);
    expect(clear(0.12 / 1.15, 0.01).setts).toBeCloseTo(0.5, 6);
    expect(clear(0.01, 0.12 / 1.15).setts).toBeCloseTo(0.5, 6);
  });

  it("leaves the courses alone while the stones between them are drawn, and by their own way across after that", () => {
    expect(clear(0.01, 0.01).courses).toBe(0);
    expect(clear(0.12 / 1.15, 0.01).courses).toBeCloseTo(0.5, 6);
    expect(clear(0.4, 0.01).courses).toBe(1);
    expect(clear(0.01, 0.96 / 1.9).courses).toBe(0);
    expect(clear(0.01, 0.96 / 4).courses).toBeCloseTo(0.5, 6);
    expect([clear(0.4, 0.01).half, clear(0.01, 0.4).half]).toEqual([0.03, 0.2]);
    // Under the player's feet a course is a row of stones like any other.
    const at = (defines: readonly string[]) => Array.from({ length: 12 }, (_, i) => toonPixel({ defines: ["MAP_GROUND", "UV2", ...defines], fwidth: 0.01, with: { vNormal: [0, 1, 0], vWorldPos: [0.55 + 1.1 * i, 0, 0.96], vUV: [0.55 + 1.1 * i, 0.96], vUV2: [4, 0], cameraPosition: [0.55 + 1.1 * i, 5, 0.96] } })[0] as number);
    at([PAINTED]).forEach((x, i) => expect(x).toBeCloseTo(at([])[i]!, 9));
  });
});
