import { describe, expect, it } from "vitest";
import { SHEET_LOOK } from "../src/npr/toon-shader-light";
import { SHEET_FILM, SHEET_TONES, type SheetTone } from "../src/npr/sheet-tones";
import { toonPixel } from "./toon-pixel";

/** The light of the sheet shading on a character (ADR-0142 C1, `?shading=sheet`), worked out on the CPU: where each patch ends and what it does to the paint. */

type V3 = readonly number[];
const unit = (v: V3): number[] => v.map((x) => x / Math.hypot(...v));
/** The key's way with the eye along z and the sun behind it: over the eye, to no side. */
const KEY = unit([0, SHEET_LOOK.key.up, SHEET_LOOK.key.eye]);
/** A surface turned so far to the key (the cosine). */
const turned = (t: number): number[] => [Math.sqrt(1 - t * t), KEY[1]! * t, KEY[2]! * t];

interface Spot {
  readonly tone?: SheetTone;
  readonly defines?: readonly string[];
  readonly with?: Readonly<Record<string, unknown>>;
  readonly texel?: V3;
  readonly drawn?: number;
}
const paint = ({ tone = "cloth", defines = [], with: more = {}, texel, drawn }: Spot): number[] => {
  const t = SHEET_TONES[tone];
  const own = { fill: 1, sheetLight: [...t.light], sheetShade: [...t.shade], sheetDeep: [...t.deep], sheetEdge: 0, sheetGamma: 0, sheetFilm: 0, sheetKind: [...t.kind], baseColor: [0.4, 0.4, 0.4], world: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]] };
  return toonPixel({ defines: ["SHEET", ...defines], with: { ...own, ...more } as never, ...(texel ? { texel: [...texel, 1] } : {}), ...(drawn === undefined ? {} : { drawn }) }).slice(0, 3);
};
/** A paint's brightness as the shading draws it: the brights up, the darks down. */
const curve = (v: number, by: number = SHEET_LOOK.contrast.by): number => v * (1 + by * (1 - v) * (v - SHEET_LOOK.contrast.at));
/** What a spot is of another one, by channel. */
const of = (a: readonly number[], b: readonly number[]): number[] => a.map((v, i) => Math.round((v / b[i]!) * 1000) / 1000);
const share = (a: V3, b: V3): number[] => of([...a], [...b]);

describe("the patches of light and shade", () => {
  it("of a cloth end at 0.36 turned to the key and at 0.62 from it, and are flat between", () => {
    const at = (t: number) => paint({ with: { vNormal: turned(t) } });
    const { light, shade, deep } = SHEET_TONES.cloth;
    for (const t of [0.385, 0.7, 1]) expect(at(t)).toEqual(at(0.999));
    for (const t of [0.335, 0, -0.595]) expect(of(at(t), at(1))).toEqual(share(shade, light));
    for (const t of [-0.645, -1]) expect(of(at(t), at(1))).toEqual(share(deep, light));
  });

  it("of skin and of hair end later, at 0.1", () => {
    for (const tone of ["skin", "face", "hair"] as const) {
      const at = (t: number) => paint({ tone, with: { vNormal: turned(t) } });
      expect(of(at(0.125), at(1))).toEqual([1, 1, 1]);
      expect(of(at(0.075), at(1))).toEqual(share(SHEET_TONES[tone].shade, SHEET_TONES[tone].light));
    }
  });

  it("stand on the sun's side of the eye, and go over as it crosses the line of sight", () => {
    const side = (x: number, sun: V3) => paint({ with: { vNormal: [x, 0, 0], sunDir: unit(sun) } });
    const [lit, shaded] = [side(1, [1, 0, 0]), side(-1, [1, 0, 0])];
    expect(lit[0]).toBeGreaterThan(shaded[0]!);
    expect([side(-1, [-1, 0, 0]), side(1, [-1, 0, 0])]).toEqual([lit, shaded]);
    // A little to the one side it is hardly there yet: no jump.
    expect(side(1, [0.02, 0, 1])).toEqual(shaded);
    expect(side(1, [0.5, 0, 1])).toEqual(lit);
  });

  it("on the crowd's boxes end upright: how high the sun stands moves nothing, and a roof is lit", () => {
    const at = (n: V3) => paint({ defines: ["SHEET_VERTEX_TONE"], with: { vNormal: unit(n) } });
    expect(at([1, 0, 0.5])).toEqual(at([1, 0.2, 0.5]));
    expect(at([1, 0, 0.5])[0]).toBeGreaterThan(at([1, 0, 0.3])[0]!);
    expect(at([0, 1, 0])).toEqual(at([0, 0, 1]));
  });
});

describe("the shadows thrown", () => {
  /** The maps hold 0.5 everywhere: a place behind it is in the shadow of both, the figures' own 0.0012 later. */
  const at = (depth: number, n: V3 = [0, 0, 1]) => paint({ with: { vShadowPos: [0, 0, depth * 2 - 1, 1], shadowParams: [0, 0.001, 1], vNormal: [...n] } });
  const lit = at(0.4), city = at(0.5008), own = at(0.5016);

  it("of the city dim a figure and lay no patch on it, and its own falls as the shade", () => {
    const of1 = of(city, lit);
    expect(Math.max(...of1)).toBeLessThan(0.97);
    expect(Math.min(...of1)).toBeGreaterThan(0.6);
    expect(of(own, city)).toEqual(share(SHEET_TONES.cloth.shade, SHEET_TONES.cloth.light));
  });

  it.each([[2048, 0.12], [1024, 0.22]])("of its own on a map of %i is not the surface's that the sun falls on flat, and is of what stands %f m off it", (size, off) => {
    // The map's texel is 2.7 cm on a computer and 5.5 cm in the lower qualities, its depth 199 m; its bias is the sun's, and the sun stands straight up.
    const [texel, range, bias] = [56 / size, 199, 0.0012];
    const shadowMatrix = [[1 / 28, 0, 0, 0], [0, 0, 2 / range, 0], [0, 1 / 28, 0, 0], [0, 0, 0, 1]];
    /** Whether what casts so far before it (m, along the sun) lays a shadow on a surface turned so far to the sun. */
    const casts = (up: number, before: number) => {
      const w = { vNormal: unit([0, up, Math.sqrt(1 - up * up)]), sunDir: [0, 1, 0], shadowParams: [bias, 1 / size, 1], shadowMatrix };
      const [free, own] = [0, before / range].map((d) => paint({ with: { ...w, vShadowPos: [0, 0, (0.5 + d) * 2 - 1, 1] } })[0]!) as [number, number];
      return own < free * 0.7;
    };
    for (const up of [0.13, 0.16, 0.2]) {
      const over = (texels: number) => texels * texel * (Math.sqrt(1 - up * up) / up);
      // The depth the surface itself has over the texels the filter reads, and past it.
      expect([casts(up, over(3.9)), casts(up, over(4.1))]).toEqual([false, true]);
      expect(casts(up, off / up)).toBe(true);
    }
    // Turned more to the sun it is as it was: 0.0012 of the depth past the bias.
    for (const up of size === 2048 ? [0.3, 0.6, 1] : [0.6, 1]) expect([casts(up, 2 * bias * range * 0.98), casts(up, 2 * bias * range * 1.02)]).toEqual([false, true]);
  });

  it("of its own count only where it is turned to the sun, by 0.1 and more", () => {
    // Both lit by the key; the sun straight up.
    const t = (up: number) => { const n = unit([0, up, Math.sqrt(1 - up * up)]), w = { vNormal: n, sunDir: [0, 1, 0], shadowParams: [0, 0.001, 1] }; return [0.5008, 0.5016].map((d) => paint({ with: { ...w, vShadowPos: [0, 0, d * 2 - 1, 1] } })[0]!); };
    const [before, after] = [t(0.08), t(0.12)];
    expect(before[0]).toBe(before[1]);
    expect(after[1]).toBeLessThan(after[0]! * 0.7);
  });
});

describe("the paint", () => {
  it("in the sun's full day is the colour of the catalogue, and keeps under white in any light", () => {
    const day = { ambientColor: [0.75, 0.8, 0.9], sunColor: [1, 0.96, 0.88], fillColor: [0.2, 0.2, 0.2] };
    // Dyed over a cloth whose own brightness leaves the dye as it is (0.3 + 0.85 of it).
    const c = paint({ defines: ["TEXTURE", "TINT"], texel: [0.8235, 0.8235, 0.8235], with: { ...day, baseColor: [0.85, 0.42, 0.42] } });
    expect(c.map((v, i) => Math.abs(v - [0.85, 0.42, 0.42][i]!) * 255).every((d) => d < 8)).toBe(true);
    expect(Math.max(...paint({ with: { ...day, ambientColor: [9, 9, 9], baseColor: [1, 1, 1] } }))).toBeLessThanOrEqual(1);
  });

  it("has a dark cloth lifted, none of a light one, and no hair", () => {
    const grey = (v: number, tone: SheetTone = "cloth") => { const k = SHEET_TONES[tone].kind; const [a, b] = [k, [k[0], 0]].map((sheetKind) => paint({ tone, with: { sheetKind, vNormal: [0, 0, 1], baseColor: [v, v, v] } })[1]!); return a! - b!; };
    expect(grey(0.03)).toBeCloseTo(grey(0.04), 3);
    expect(grey(0.03)).toBeGreaterThan(0.02);
    expect(grey(0.17)).toBeLessThan(grey(0.03) * 0.7);
    expect(grey(0.14)).toBeGreaterThan(0.003);
    expect(grey(0.3)).toBe(0);
    expect(grey(0.03, "hair")).toBe(0);
  });

  it("of a texture is mixed as it was painted when the file is decoded from sRGB", () => {
    // The tests' texture holds 0.5; decoded that is 0.7354 of the screen's.
    const c = (sheetGamma: number) => paint({ tone: "skin", defines: ["TEXTURE"], with: { sheetGamma, baseColor: [1, 1, 1] } })[1]!;
    expect(c(1) / c(0)).toBeCloseTo(curve(0.7354, SHEET_LOOK.contrast.skin) / curve(0.5, SHEET_LOOK.contrast.skin), 2);
  });

  it("of dyed hair is half of its colour at the black roots of its file and none brighter for it; of dyed cloth it goes down to 0.3", () => {
    const dyed = (v: number, tone: SheetTone) => paint({ tone, defines: ["TEXTURE", "TINT"], texel: [v, v, v], with: { baseColor: [0.4, 0.4, 0.4], sheetKind: tone === "hair" ? [0, 0] : [0, 0.000001] } })[1]!;
    const whole = curve(0.4 * (0.3 + 0.85 * 0.9));
    expect(dyed(0, "hair") / dyed(0.9, "hair")).toBeCloseTo(curve(0.4 * 0.5) / whole, 4);
    expect(dyed(0.25, "hair") / dyed(0.9, "hair")).toBeCloseTo(curve(0.4 * (0.3 + 0.85 * 0.25)) / whole, 4);
    expect(dyed(0, "cloth") / dyed(0.9, "cloth")).toBeCloseTo(0.3 / (0.3 + 0.85 * 0.9), 3);
  });

  it("of a file painted for today's shading goes back to its drawing's hue and is darker, but for what is bright", () => {
    const at = (texel: V3, sheetFilm: number) => paint({ defines: ["TEXTURE"], texel, with: { sheetFilm, baseColor: [1, 1, 1] } });
    const back = (texel: V3) => of(at(texel, 1), at(texel, 0));
    expect(SHEET_FILM.drawn.every((row) => row.length === SHEET_FILM.file.length)).toBe(true);
    // The file's violet: darker, and its channels farther apart.
    const violet = back([0.45, 0.35, 0.5]);
    expect(violet[1]).toBeLessThan(0.8);
    expect(violet[2]! / violet[1]!).toBeGreaterThan(1.1);
    // White and skin, over 0.78 as bright, as they are; part of it in between.
    expect(back([0.8, 0.79, 0.79])).toEqual([1, 1, 1]);
    const pink = (more: number) => back([0.86 + more, 0.66 + more, 0.72 + more]);
    expect(pink(0.02)[1]).toBeLessThan(1);
    expect(pink(0.06)[1]).toBe(1);
    expect(back([0.6, 0.6, 0.6])[1]).toBeLessThan(back([0.7, 0.7, 0.7])[1]!);
  });

  /** How far apart a colour's channels are, by its greatest. */
  const clear = (c: readonly number[]): number => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
  const NAVY = [0.08, 0.1, 0.2], PLUM = [0.5, 0.3, 0.4];

  it("of cloth and hair is clearer than in the file, of skin as it is, of a dyed garment the dye's own", () => {
    for (const tone of ["cloth", "hair"] as const) expect(clear(paint({ tone, with: { baseColor: PLUM } }))).toBeGreaterThan(clear(PLUM) * 1.2);
    const skin = paint({ tone: "skin", with: { baseColor: PLUM, sheetLight: [1, 1, 1] } }), plain = paint({ tone: "skin", with: { baseColor: [0.4, 0.4, 0.4], sheetLight: [1, 1, 1] } });
    expect(clear(of(skin, plain))).toBeCloseTo(clear(PLUM), 2);
    const dyed = (c: V3) => paint({ defines: ["TEXTURE", "TINT"], texel: [0.8235, 0.8235, 0.8235], with: { baseColor: [...c] } });
    expect(clear(of(dyed(PLUM), dyed([0.4, 0.4, 0.4])))).toBeCloseTo(clear(PLUM), 2);
  });

  it("has its brights drawn up and its darks down, skin's by less", () => {
    const at = (v: number, tone: SheetTone) => paint({ tone, with: { baseColor: [v, v, v] } })[1]!;
    for (const [v, tone, by] of [[0.45, "hair", SHEET_LOOK.contrast.by], [0.1, "hair", SHEET_LOOK.contrast.by], [0.6, "skin", SHEET_LOOK.contrast.skin]] as const)
      expect(at(v, tone) / at(SHEET_LOOK.contrast.at, tone)).toBeCloseTo(curve(v, by) / SHEET_LOOK.contrast.at, 2);
  });

  it("of a navy cloth stays navy when it is lifted, in the light and in the shade", () => {
    for (const t of [1, 0]) {
      const c = paint({ with: { vNormal: turned(t), baseColor: NAVY } });
      expect(clear(c)).toBeGreaterThan(0.6);
      expect(c[2]).toBeGreaterThan(c[1]!);
    }
  });

  it("of white keeps white in the light and a light shade, of half as bright a deep one", () => {
    const white = (t: number, v = 0.85) => paint({ with: { vNormal: turned(t), baseColor: [v, v, v] } });
    expect(Math.min(...of(white(1), paint({ with: { baseColor: [1, 1, 1] } })))).toBeGreaterThan(0.97);
    expect(of(white(0), white(1))).toEqual(share(SHEET_TONES.cloth.shade.map((s) => s + (1 - s) * SHEET_LOOK.pale.shade), SHEET_TONES.cloth.light));
    expect(of(white(0, 0.4), white(1, 0.4))).toEqual(share(SHEET_TONES.cloth.shade, SHEET_TONES.cloth.light));
  });

  it("takes the shade painted into the file: 80 levels move the edge by a whole turn, and under 4 there is a drawn line, whole from 14", () => {
    const t = (drawn: number, v: number) => paint({ defines: ["TEXTURE", "SHEET_MAP"], drawn, with: { vNormal: turned(v) } });
    expect(t(128, 0.39)).toEqual(t(128, 1));
    for (const [levels, from] of [[-16, 0.56], [16, 0.16]] as const) {
      expect(t(128 + levels, from + 0.025)).toEqual(t(128, 1));
      expect(t(128 + levels, from - 0.025)).toEqual(t(128, 0));
    }
    // A line is the same in the light and in the shade, two fifths of the paint.
    expect(t(3, 1)).toEqual(t(3, -1));
    expect(of(t(3, 1), t(128, 1))).toEqual([...SHEET_LOOK.drawn.left]);
    expect(t(15, 1)).toEqual(t(30, 1));
    expect(t(13, 1)[0]).toBeLessThan(t(15, 1)[0]!);
  });
});

describe("the street's lamps", () => {
  const lamp = (x: number, more = {}) => ({ pointPos: [[x, 1, 2, 6]], pointColor: [[1, 0.8, 0.6, 1]], pointClip: [[-99, -99, 99, 99]], pointClipY: [[-99, 99]], pointCount: 1, ...more });
  it("light a figure as a whole, the same on both its sides, and one farther than 1.2 m from its middle by itself", () => {
    const at = (x: number) => paint({ with: { ...lamp(2), vWorldPos: [x, 1, 0], cameraPosition: [x, 1, 5] } });
    expect(at(0.5)).toEqual(at(-0.5));
    expect(at(1.15)).toEqual(at(0));
    expect(at(1.25)[0]).toBeGreaterThan(at(0)[0]!);
    expect(at(0)[0]).toBeGreaterThan(paint({})[0]!);
  });
});
