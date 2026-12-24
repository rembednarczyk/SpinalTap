import { describe, expect, it } from "vitest";
import { DOOR_MARK, DUSK, DUSK_GLSL, DUSK_NEON_GLSL, DUSK_WALL_GLSL, MONUMENT_MARK, duskLamp, duskRig } from "../src/npr/dusk-look";
import { DAY_RIG, NIGHT_RIG } from "../src/npr/lighting";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { SKY_FRAGMENT } from "../src/renderer/atmosphere";
import { functionText, glslProgram } from "./glsl-functions";

/** The dusk of the trial look (ADR-0143 P1b, `?look=mrok`): its GLSL run on the CPU, night `[1, 0, …]`, day `[0, 1, …]`, a room `[0, 0, …]`. */

const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
const FACADE_PARTS = ["float facadeMaterial(", "void facadeDecode(", "float facadeWindow(", "vec4 facadeGlass("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
const glsl = glslProgram(helpers + DUSK_GLSL + FACADE_PARTS + DUSK_WALL_GLSL, [DUSK, "FACADE"]);
const today = glslProgram(helpers + FACADE_PARTS, ["FACADE"]);
type Dusk = readonly [number, number, number, number];
const NIGHT: Dusk = [1, 0, 0, 0];
const DAY: Dusk = [0, 1, 0, 0];
const ROOM: Dusk = [0, 0, 0, 0];
const FLICKER = (time: number): Dusk => [1, 0, 1, time];
const run = (name: string, args: Parameters<typeof glsl.call>[1], dusk: Dusk): number[] => {
  const v = glsl.call(name, args, { duskNow: [...dusk] }).value;
  return Array.isArray(v) ? v : [Number(v)];
};
const one = (name: string, args: Parameters<typeof glsl.call>[1], dusk: Dusk): number => run(name, args, dusk)[0]!;
const luma = (c: readonly number[]): number => 0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!;
const WALL = [0, 0, 1];
const SHOP = 8;

describe("the light of the dusk", () => {
  it("leaves a room as it is: with no dusk every part of it does nothing", () => {
    expect(run("duskLight", [1, 0], ROOM)).toEqual([1, 1]);
    expect(run("duskPaint", [[0.9, 0.7, 0.8]], ROOM)).toEqual([0.9, 0.7, 0.8]);
    expect(run("duskCold", [[0.05, 0.02, 0.01]], ROOM)).toEqual([0.05, 0.02, 0.01]);
    expect(one("duskRim", [0.1, 5], ROOM)).toBe(0);
    expect(one("duskGlass", [0], ROOM)).toBe(1);
    for (let c = 0; c < 40; c++) expect(one("homeDim", [c, 3, 0.4, 5], ROOM)).toBe(1);
  });

  it("keeps the street in reach of the eye and takes the floors over it down to near black", () => {
    const [street] = run("duskLight", [0, 0], NIGHT);
    const [high] = run("duskLight", [1, 0], NIGHT);
    expect(street).toBeGreaterThan(0.5);
    expect(street).toBeLessThan(0.7);
    expect(high).toBeGreaterThan(0.2);
    expect(high).toBeLessThan(0.36);
  });

  it("leaves a door its light, and nothing else with an alpha of its own", () => {
    const door = (alpha: number) => one("duskDoor", [alpha], NIGHT);
    // The mark survives the packing of the colours in bytes; plain paint, glass, wet stone and the self-lit do not have it.
    expect([DOOR_MARK, Math.floor(DOOR_MARK * 255) / 255, Math.ceil(DOOR_MARK * 255) / 255].map(door)).toEqual([1, 1, 1]);
    expect([1, 0.66, 0.5, 0].map(door)).toEqual([0, 0, 0, 0]);
    expect(run("duskLight", [0, door(DOOR_MARK)], NIGHT)).toEqual([1, 1]);
    const fragment = TOON_FRAGMENT.replace(/\s+/g, " ");
    expect(fragment).toContain("float monument = 0.0; #if defined(VERTEXCOLOR) && !defined(CITYKIT) monument = duskDoor(vColor.a); #endif");
  });

  it("draws the pools of the lamps in and burns them brighter on the street than up the wall", () => {
    const strength = glslProgram(`uniform vec4 duskNow;\nfloat lampAt(float up) { return ${duskLamp("up")}; }`, []);
    const lamp = (up: number, dusk: Dusk) => strength.call("lampAt", [up], { duskNow: [...dusk] }).value as number;
    expect(lamp(0, NIGHT)).toBeGreaterThan(1.2);
    expect(lamp(0, NIGHT)).toBeLessThan(1.7);
    expect(lamp(1, NIGHT)).toBeGreaterThan(0.4);
    expect(lamp(1, NIGHT)).toBeLessThan(0.75);
    expect([lamp(0, ROOM), lamp(1, ROOM), lamp(0, DAY)]).toEqual([1, 1, 1]);
    expect(one("duskPool", [1], NIGHT)).toBeGreaterThan(0.3);
    expect(one("duskPool", [1], NIGHT)).toBeLessThan(0.55);
    expect(one("duskPool", [1], ROOM)).toBe(1);
  });

  it("ends the street's light over the ground floor and has none of it left from the third floor on", () => {
    const up = (y: number) => one("duskUp", [[4, y], WALL], NIGHT);
    expect([up(0), up(3)]).toEqual([0, 0]);
    expect(up(4)).toBeGreaterThan(0.02);
    expect(up(9)).toBeLessThan(0.99);
    expect([up(10), up(30)]).toEqual([1, 1]);
    // A roof is high whatever its own coordinates say.
    expect(one("duskUp", [[4, 0], [0, 1, 0]], NIGHT)).toBe(1);
  });

  it("keeps the night's light on a monument, whose mark changes nothing else of its wall, and dims it by day as the rest", () => {
    expect(run("duskLight", [1, 1], NIGHT)).toEqual([1, 1]);
    expect(run("duskLight", [1, 1], DAY)).toEqual(run("duskLight", [1, 0], DAY));
    for (const style of [0, 1, 4, 7 + SHOP, 16]) {
      const [x, y] = wallMeta(3.2, 3, style, 0.41);
      expect([one("duskMonument", [[x, y]], NIGHT), one("duskMonument", [[x, y + MONUMENT_MARK]], NIGHT)]).toEqual([0, 1]);
      const args = (mark: number) => [[4.3, 6.1], [x, y + mark], WALL, WALL, 10, 1, 0] as Parameters<typeof glsl.call>[1];
      const pane = (mark: number) => glsl.call("facadeGlass", args(mark), { duskNow: [...NIGHT] }).value;
      expect(pane(MONUMENT_MARK)).toEqual(pane(0));
    }
  });

  it("dims the day's sky and its sun under a lid of cloud, and the day stays a day", () => {
    const [sky, sun] = run("duskLight", [0, 0], DAY) as [number, number];
    expect(sky).toBeGreaterThan(0.55);
    expect(sky).toBeLessThan(0.8);
    expect(sun).toBeGreaterThan(0.56);
    expect(sun).toBeLessThan(0.76);
    expect(run("duskLight", [1, 0], DAY)).toEqual([sky, sun]);
  });

  it("brings a pastel wall down at night and leaves a dark one", () => {
    const pastel = run("duskPaint", [[0.8, 0.6, 0.7]], NIGHT);
    expect(luma(pastel)).toBeGreaterThan(0.33);
    expect(luma(pastel)).toBeLessThan(0.43);
    expect(pastel[0]! / pastel[1]!).toBeCloseTo(0.8 / 0.6, 9);
    expect(run("duskPaint", [[0.2, 0.25, 0.3]], NIGHT)).toEqual([0.2, 0.25, 0.3]);
    expect(luma(run("duskPaint", [[0.36, 0.36, 0.36]], NIGHT))).toBeLessThan(0.34);
    const byDay = luma(run("duskPaint", [[0.8, 0.6, 0.7]], DAY)) / luma([0.8, 0.6, 0.7]);
    expect(byDay).toBeGreaterThan(0.7);
    expect(byDay).toBeLessThan(0.88);
  });

  it("greys and cools the dark between the lights and keeps the colour of what a lamp lights", () => {
    const sat = (c: readonly number[]) => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
    const dark = [0.12, 0.05, 0.05];
    const cold = run("duskCold", [dark], NIGHT);
    expect(sat(cold)).toBeLessThan(0.8 * sat(dark));
    expect(sat(cold)).toBeGreaterThan(0.45 * sat(dark));
    expect(cold[2]!).toBeGreaterThan(cold[1]!);
    expect(run("duskCold", [[0.9, 0.3, 0.3]], NIGHT)).toEqual([0.9, 0.3, 0.3]);
    // Where the greying starts to let go and where it has let go.
    const kept = (l: number) => sat(run("duskCold", [[l * 1.6, l * 0.72, l * 0.77]], NIGHT)) / sat([1.6, 0.72, 0.77]);
    expect(kept(0.3)).toBeGreaterThan(kept(0.15) + 0.1);
    expect(kept(0.15)).toBeGreaterThan(kept(0.09));
    expect(kept(0.09)).toBeCloseTo(kept(0.02), 6);
    expect(kept(0.36)).toBeCloseTo(1, 6);
    expect(kept(0.32)).toBeLessThan(0.999);
    const day = run("duskCold", [[0.9, 0.3, 0.3]], DAY);
    expect(sat(day)).toBeLessThan(0.85 * sat([0.9, 0.3, 0.3]));
    expect(sat(day)).toBeGreaterThan(0.5 * sat([0.9, 0.3, 0.3]));
  });
});

describe("the rim on a character", () => {
  it("lies on the edge turned from the eye and nowhere on the face of it", () => {
    const rim = (turned: number, dist = 5) => one("duskRim", [1 - turned, dist], NIGHT);
    expect([rim(0.3), rim(0.49)]).toEqual([0, 0]);
    expect(rim(0.6)).toBeGreaterThan(0.75);
    expect(rim(0.6)).toBeLessThan(1.6);
    // From afar it is wider and brighter, or the ink's line would cover it; the middle of the figure stays its own.
    const far = rim(0.6, 30);
    expect(far / rim(0.6)).toBeGreaterThan(1.1);
    expect(far / rim(0.6)).toBeLessThan(1.5);
    expect([rim(0.18, 30), rim(0.34, 30), rim(0.34, 15)]).toEqual([0, far, far]);
    expect(rim(0.26, 30) / far).toBeCloseTo(0.5, 1);
    expect([rim(0.45, 3.9), rim(0.4, 5.5)]).toEqual([0, 0]);
    expect(rim(0.4, 9)).toBeGreaterThan(0);
    expect(rim(0.4, 9)).toBeLessThan(0.8 * far);
    expect(rim(0.28, 11)).toBeLessThan(0.5 * rim(0.28, 15));
    expect(one("duskRim", [0.1, 5], DAY)).toBe(0);
  });

  it("does not flood a cloth whose normals look away from the eye (the jacket of the man on the Rynek)", () => {
    for (const dist of [5, 30]) expect([one("duskRim", [-0.3, dist], NIGHT), one("duskRim", [-1, dist], NIGHT)]).toEqual([0, 0]);
    // A round edge's normals run a little past it.
    expect(one("duskRim", [-0.15, 5], NIGHT)).toBeGreaterThan(0.75);
  });
});

describe("the homes and the shop fronts", () => {
  const homes = Array.from({ length: 3000 }, (_, i) => ({ c: i % 60, row: 1 + Math.floor(i / 60), seed: 0.37 }));
  const dim = (h: (typeof homes)[number], dusk: Dusk, dist = 5) => one("homeDim", [h.c, h.row, h.seed, dist], dusk);

  it("draws heavy curtains over some of the lit homes", () => {
    const covered = homes.filter((h) => dim(h, NIGHT) < 0.99);
    expect(covered.length / homes.length).toBeGreaterThan(0.24);
    expect(covered.length / homes.length).toBeLessThan(0.36);
    for (const h of covered) expect(dim(h, NIGHT)).toBeCloseTo(0.3, 1);
  });

  it("has a failing lamp in one home of many: it dips a little, slowly, each on its own", () => {
    const times = Array.from({ length: 80 }, (_, i) => i * 0.5);
    // Every other home's lamp, looked at a dozen times: each look is the shader run on the CPU.
    const some = homes.filter((_, i) => i % 2 === 0);
    const failing = some.filter((h) => times.filter((_, i) => i % 7 === 3).some((t) => Math.abs(dim(h, FLICKER(t)) - dim(h, NIGHT)) > 0.02));
    expect(failing.length / some.length).toBeGreaterThan(0.03);
    expect(failing.length / some.length).toBeLessThan(0.1);
    let deepest = 1;
    let fastest = 0;
    for (const h of failing.slice(0, 20)) {
      for (const t of times) {
        deepest = Math.min(deepest, dim(h, FLICKER(t)));
        // Three flashes a second is the limit (ADR-0028); a tenth of a second of this one is a shade.
        fastest = Math.max(fastest, Math.abs(dim(h, FLICKER(t + 0.1)) - dim(h, FLICKER(t))));
      }
    }
    expect(deepest).toBeGreaterThan(0.65);
    expect(deepest).toBeLessThan(0.8);
    expect(fastest).toBeLessThan(0.06);
    expect(fastest).toBeGreaterThan(0.015);
    // No wall flickers as one: at any moment the failing lamps stand at all heights.
    const now = failing.map((h) => dim(h, FLICKER(7)));
    expect(Math.max(...now) - Math.min(...now)).toBeGreaterThan(0.2);
    // Far off none is seen to.
    const moved = (dist: number) => Math.max(...failing.slice(0, 40).map((h) => 1 - dim(h, FLICKER(7), dist)));
    expect(moved(39)).toBeCloseTo(moved(5), 9);
    expect(moved(50)).toBeLessThan(0.7 * moved(5));
    expect(moved(50)).toBeGreaterThan(0.3 * moved(5));
    expect(moved(58)).toBeGreaterThan(0);
    expect(moved(61)).toBe(0);
  });

  const lit = (dusk: Dusk | null, style: number, night = 1): number => {
    let n = 0;
    for (let c = 0; c < 400; c++) {
      const args = [[c * 3 + 1.2, style > 3.5 && style < 4.5 ? 2 : 5.6 + 3.2 * (c % 5)], wallMeta(3.2, 3, style, 0.41), WALL, WALL, 10, night, 0] as Parameters<typeof glsl.call>[1];
      const out = dusk ? glsl.call("facadeGlass", args, { duskNow: [...dusk] }) : today.call("facadeGlass", args);
      if ((out.out["glow"] as number) > 0.5) n++;
    }
    return n;
  };

  it("lights about half of the homes the player's game lights, and none that is dark there", () => {
    const [then, now] = [lit(null, 1), lit(NIGHT, 1)];
    expect(then).toBeGreaterThan(80);
    expect(now / then).toBeGreaterThan(0.38);
    expect(now / then).toBeLessThan(0.66);
    expect(lit(ROOM, 1)).toBe(then);
  });

  it("leaves a church's windows alone: neither fewer nor behind curtains nor with a failing lamp", () => {
    for (let c = 0; c < 60; c++) {
      const args = [[c * 3 + 1.5, 2], wallMeta(3.2, 3, 4, 0.41), WALL, WALL, 10, 1, 0] as Parameters<typeof glsl.call>[1];
      expect(glsl.call("facadeGlass", args, { duskNow: [...FLICKER(3)] }).value).toEqual(today.call("facadeGlass", args).value);
    }
  });

  it("keeps the panes where they are: the mask the doors are checked against does not move", () => {
    for (let i = 0; i < 1500; i++) {
      const q = [(i * 0.37) % 30, (i * 0.113) % 14];
      const args = [q, wallMeta(3.2, 2.6, (i % 7) + (i % 2 ? SHOP : 0), 0.3 + (i % 9) * 0.07), WALL, WALL, 10, 1, 0] as Parameters<typeof glsl.call>[1];
      expect((glsl.call("facadeGlass", args, { duskNow: [...NIGHT] }).value as number[])[3]).toBe((today.call("facadeGlass", args).value as number[])[3]);
    }
  });

  it("throws the light of the shop fronts on the wall round them, gone a floor higher", () => {
    const spill = (x: number, y: number, style = 1 + SHOP) => run("shopSpill", [[x, y], [...wallMeta(3.2, 3, style, 0.3)]], NIGHT);
    // The ground floor of a wall of 3.2 m storeys is 4 m high.
    const mean = (y: number, style?: number) => Array.from({ length: 200 }, (_, i) => luma(spill(i * 0.31, y, style))).reduce((a, b) => a + b, 0) / 200;
    expect(mean(1)).toBeGreaterThan(0.3);
    expect(mean(1)).toBeLessThan(0.8);
    expect(mean(3.3)).toBeCloseTo(mean(1), 9);
    expect(mean(5)).toBeGreaterThan(0.2 * mean(1));
    expect(mean(6.9)).toBeGreaterThan(0);
    expect(mean(7.3)).toBe(0);
    expect(mean(1, 1)).toBe(0);
    // One bay's light runs over into the next one's: no seam between them.
    for (let x = 0; x < 30; x += 0.05) expect(Math.abs(luma(spill(x + 0.05, 1)) - luma(spill(x, 1)))).toBeLessThan(0.08);
  });

  it("makes dark holes of the day's panes and gates, and not of what is lit", () => {
    expect(one("duskGlass", [0], DAY)).toBeGreaterThan(0.2);
    expect(one("duskGlass", [0], DAY)).toBeLessThan(0.4);
    expect(one("duskGlass", [1], DAY)).toBe(1);
  });
});

describe("the sky and the neon", () => {
  const sky = (rise: number, dusk: number | null) => {
    const d = Math.sqrt(1 - rise * rise);
    const out = glslProgram(SKY_FRAGMENT, dusk === null ? [] : [DUSK]).call("main", [], {
      vDir: [d, rise, 0], zenith: [0.012, 0.024, 0.043], horizon: [0.1, 0.086, 0.153], cityGlow: [0.17, 0.16, 0.2], cloudLit: [0.23, 0.2, 0.26], flash: 0, coverLo: 0.42, coverHi: 0.62, duskNow: dusk ?? 0, gl_FragColor: [0, 0, 0, 0],
    }).out["gl_FragColor"] as number[];
    return luma(out);
  };
  it("glows some 1.7 times as bright over the roofs and falls to near black overhead", () => {
    const over = (rise: number) => sky(rise, 1) / sky(rise, null);
    // The roofs of a street from the pavement end 5 to 15 degrees up along it.
    expect((over(0.09) + over(0.17) + over(0.26)) / 3).toBeGreaterThan(1.3);
    expect((over(0.09) + over(0.17) + over(0.26)) / 3).toBeLessThan(1.9);
    expect(over(0.95)).toBeLessThan(0.4);
    expect(over(0.95)).toBeGreaterThan(0.2);
    for (const rise of [0.05, 0.3, 0.9]) expect(sky(rise, 0)).toBe(sky(rise, null));
  });

  const neon = glslProgram(DUSK_NEON_GLSL, [DUSK]);
  const tint = (c: readonly number[], share = 0.7) => neon.call("districtNeon", [[...c]], { neonA: [1, 0.3, 0.66], neonB: [0.6, 0.4, 1], neonShare: share }).value as number[];
  it("leans a tube towards the nearer of its district's two colours, as bright as it was", () => {
    const pink = tint([1, 0.18, 0.53]);
    expect(pink[0]).toBeCloseTo(1, 9);
    expect(pink[2]!).toBeGreaterThan(0.6);
    const violet = tint([0.5, 0.42, 1]);
    expect(violet[2]).toBeCloseTo(1, 9);
    expect(violet[0]!).toBeGreaterThan(0.55);
    expect(Math.max(...tint([0.25, 0.05, 0.13]))).toBeCloseTo(0.25, 9);
    expect(tint([0, 0, 0])).toEqual([0, 0, 0]);
    expect(tint([0, 1, 0.5], 0)).toEqual([0, 1, 0.5]);
  });

  it("puts the day's haze a tone down and leaves the night's", () => {
    expect(duskRig(NIGHT_RIG, 0)).toBe(NIGHT_RIG);
    const haze = luma([1, 3, 5].map((i) => parseInt(duskRig(DAY_RIG, 1).fogColor.slice(i, i + 2), 16)));
    const was = luma([1, 3, 5].map((i) => parseInt(DAY_RIG.fogColor.slice(i, i + 2), 16)));
    expect(haze / was).toBeGreaterThan(0.78);
    expect(haze / was).toBeLessThan(0.94);
    expect({ ...duskRig(DAY_RIG, 1), fogColor: DAY_RIG.fogColor }).toEqual(DAY_RIG);
  });
});
