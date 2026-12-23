import { mulberry32 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { ROOMS, ROOMS_GLSL, ROOMS_MAIN_GLSL, ROOM_LOOK } from "../src/npr/toon-rooms";
import { SHOP_KINDS, SHOP_LOOK, type ShopKind } from "../src/npr/toon-shops";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { functionText, glslProgram, preprocess } from "./glsl-functions";

/**
 * The rooms behind the facades' glass (ADR-0143, `?look=okna`), run on the CPU (`glsl-functions.ts`) beside today's
 * `facadeGlass` they paint over.
 */

type V3 = [number, number, number];
const FOG: V3 = [0.1, 0.085, 0.15];
const WALL: V3 = [0.3, 0.32, 0.36];
const N: V3 = [0, 0, 1];
const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
const glsl = glslProgram(functionText(FACADE_GLSL, "float facadeMaterial(") + functionText(FACADE_GLSL, "void facadeDecode(") + functionText(FACADE_GLSL, "float facadeWindow(") + functionText(FACADE_GLSL, "vec4 facadeGlass(") + helpers + ROOMS_GLSL, ["FACADE", ROOMS]);

const unit = (v: V3): V3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
interface Look {
  readonly today: readonly number[];
  readonly todayGlow: number;
  readonly mask: number;
  readonly now: readonly number[];
  readonly glow: number;
}
/** What the pane shows at q (m) of a wall from `dist` metres, the eye off to `side` and `up` (metres across and up per metre away). */
const at = (q: readonly [number, number], meta: readonly number[], dist = 6, side = 0, up = 0, night = 1, fogColor = FOG): Look => {
  const v = unit([-side, -up, 1]);
  const glass = glsl.call("facadeGlass", [[...q], [...meta], N, v, dist, night, 0]);
  const g = glass.value as number[];
  const todayGlow = glass.out["glow"] as number;
  const room = glsl.call("facadeRoom", [g, WALL, [...q], [...meta], N, v, [1, 0, 0], dist, night, todayGlow], { fogColor });
  return { today: g.slice(0, 3), todayGlow, mask: g[3] as number, now: room.value as number[], glow: room.out["glow"] as number };
};
const luma = (c: readonly number[]): number => 0.299 * c[0]! + 0.587 * c[1]! + 0.114 * c[2]!;
const mean = (list: readonly (readonly number[])[]): number[] => [0, 1, 2].map((i) => list.reduce((s, c) => s + c[i]!, 0) / list.length);
const SHOP = 8;
/** A seed whose first front is a lit shop one bay wide. */
const LIT = 0.3;
/** A wall's panes seen head on, on a grid over `w` × `h` metres from (0, y0). */
const panes = (meta: readonly number[], w: number, y0: number, h: number, dist = 6, side = 0, night = 1, grain = 0.11): Look[] => {
  const out: Look[] = [];
  for (let x = 0.03; x < w; x += grain) for (let y = y0 + 0.02; y < y0 + h; y += grain) out.push(at([x, y], meta, dist, side, 0, night));
  return out.filter((l) => l.mask > 0.5);
};

describe("rooms behind the windows (ADR-0143)", () => {
  it("are out of the player's program: only the define brings them in", () => {
    const today = preprocess(TOON_FRAGMENT, ["FACADE", "DETAIL"]);
    expect(today).not.toMatch(/facadeRoom|homeRoom|shopRoom|wallward/);
    expect(preprocess(TOON_FRAGMENT, ["FACADE", "DETAIL", ROOMS])).toMatch(/glass\.rgb = facadeRoom\(/);
  });

  it("paint inside today's panes only, and leave the wall and the far city as they are", () => {
    const rand = mulberry32(7);
    let painted = 0;
    for (let k = 0; k < 600; k++) {
      const meta = wallMeta(3 + rand(), 2 + rand() * 2, 1 + Math.floor(rand() * 6) + (rand() > 0.5 ? SHOP : 0), rand());
      const q = [rand() * 30, rand() * 14] as const;
      const [side, up] = [rand() * 2 - 1, rand() - 0.5];
      const near = at(q, meta, 5 + rand() * 20, side, up);
      if (near.mask < 0.5) expect(near.now).toEqual(near.today);
      else if (near.now.some((c, i) => Math.abs(c - near.today[i]!) > 0.02)) painted++;
      expect(at(q, meta, ROOM_LOOK.far + 0.01, side, up).now).toEqual(at(q, meta, ROOM_LOOK.far + 0.01, side, up).today);
      // The panes glow no more than today's: the bloom and the haze see the same windows.
      expect(near.glow).toBeLessThanOrEqual(near.todayGlow + 1e-9);
      for (const c of near.now) expect(Number.isFinite(c) && c >= 0 && c < 1.5).toBe(true);
    }
    expect(painted).toBeGreaterThan(60);
  });

  it("fade over into today's panes between the near and the far distance, with no jump", () => {
    const meta = wallMeta(3.2, 3, 1 + SHOP, LIT);
    const off = (dist: number) => Math.max(...[0.5, 0.9, 1.3, 1.9, 2.3, 2.7].flatMap((x) => [0.9, 1.5, 2.1].flatMap((y) => {
      const l = at([x, y], meta, dist);
      return l.now.map((c, i) => Math.abs(c - l.today[i]!));
    })));
    const whole = off(ROOM_LOOK.near - 1);
    expect(whole).toBeGreaterThan(0.2);
    // Whole up to the near distance, a remnant just before the far one, nothing from there on.
    expect(off(ROOM_LOOK.near + 2)).toBeGreaterThan(0.8 * whole);
    expect(off(ROOM_LOOK.far - 8)).toBeGreaterThan(0);
    expect(off(ROOM_LOOK.far - 8)).toBeLessThan(0.3 * whole);
    expect(off(ROOM_LOOK.far)).toBe(0);
    // In metres: the frame's edge, dark in the room and lit in today's pane, says how far the change has gone.
    const gone = (dist: number) => at([3.2 * 0.05 + 0.005, 1.5], meta, dist).glow;
    expect(gone(27)).toBe(0);
    expect(gone(31)).toBeGreaterThan(0);
    expect(gone(31)).toBeLessThan(0.1);
    expect(gone(60)).toBeGreaterThan(0.9);
    expect(gone(60)).toBeLessThan(1);
    expect(gone(65)).toBe(1);
  });

  it("keep every shop front in its own colour and nearly as bright as today", () => {
    // One front of each of the four lights: warm, lime, pink, cyan.
    const fronts = new Map<string, number>();
    for (let s = 1; s < 256 && fronts.size < 4; s++) {
      const l = at([0.9, 2.35], wallMeta(3.2, 3, 1 + SHOP, s / 256));
      if (l.todayGlow < 0.5) continue;
      const key = l.today.map((c) => (c / Math.max(...l.today)).toFixed(1)).join();
      if (!fronts.has(key)) fronts.set(key, s / 256);
    }
    expect(fronts.size).toBe(4);
    for (const [key, seed] of fronts) {
      const looks = panes(wallMeta(3.2, 3, 1 + SHOP, seed), 3.1, 0.4, 2.8, 6, 0, 1, 0.19);
      const today = mean(looks.map((l) => l.today));
      const now = mean(looks.map((l) => l.now));
      const [a, b] = [today, now].map((c) => c.map((x) => x / Math.hypot(...c))) as [number[], number[]];
      expect(a.reduce((sum, x, i) => sum + x * b[i]!, 0), `${key}: ${today.join()} → ${now.join()}`).toBeGreaterThan(0.985);
      expect(luma(now) / luma(today), key).toBeGreaterThan(0.75);
      expect(luma(now) / luma(today), key).toBeLessThan(1.1);
    }
  });

  it("give off at least 95 hundredths of today's light on the whole, shops and homes, from in front and at a slant", () => {
    const bright = (shop: boolean, side: number) => {
      const [now, today]: number[][][] = [[], []];
      for (let s = 3; s < 256; s += 37) {
        const list = shop ? panes(wallMeta(3.2, 3, 1 + SHOP, s / 256), 6, 0.4, 2.8, 8, side, 1, 0.31) : panes(wallMeta(3.2, 3, 1, s / 256), 12, 4, 9.6, 10, side, 1, 0.31);
        for (const l of list) {
          if (l.todayGlow === 0 || (shop && l.today[0]! < 0.12)) continue;
          now!.push([...l.now]);
          today!.push([...l.today]);
        }
      }
      expect(now!.length).toBeGreaterThan(90);
      return luma(mean(now!)) / luma(mean(today!));
    };
    expect(bright(true, 0)).toBeGreaterThan(0.95);
    expect(bright(true, 0.7)).toBeGreaterThan(0.95);
    // Homes go over today's, for the frame and the reveal take a fifth of a small window.
    expect(bright(false, 0)).toBeGreaterThan(1.03);
    expect(bright(false, 0)).toBeLessThan(1.25);
  });

  it("are six kinds of place, each its own, and the story's fronts by the clinic what their boards say", () => {
    const kind = (bin: number): ShopKind => SHOP_KINDS[glsl.call("shopKind", [bin]).value as number]!;
    // The seeds' bins of the buildings of the map: the clinic, Ramen, Neon Koi, Pachinko.
    expect([60, 209, 7, 255].map(kind)).toEqual(["clinic", "bar", "bar", "machines"]);
    const share = SHOP_KINDS.map((k) => Array.from({ length: 256 }, (_, i) => kind(i)).filter((x) => x === k).length / 256);
    for (const s of share) expect(s).toBeGreaterThan(0.13);
    // Seen head on the back walls differ, pair by pair, over a good part of the picture.
    const wall = (k: number) => Array.from({ length: 30 }, (_, i) => Array.from({ length: 24 }, (_, j) => luma(glsl.call("shopWall", [[1, 0.8, 0.5], [1, 0.8, 0.5], [i * 0.11, 0.2 + j * 0.11], [0.01, 0.01], 5, k, false]).value as number[]))).flat();
    const walls = SHOP_KINDS.map((_, k) => wall(k));
    walls.forEach((a, i) => walls.slice(i + 1).forEach((b, j) => {
      expect(a.filter((x, k) => Math.abs(x - b[k]!) > 0.1).length / a.length, `${SHOP_KINDS[i]} and ${SHOP_KINDS[i + 1 + j]}`).toBeGreaterThan(0.12);
    }));
  });

  it("have somebody in about every third shop at most, in three poses, and a bookcase in one home of four", () => {
    const rolls = (k: number, over: number) => Array.from({ length: 900 }, (_, id) => glsl.call("hash", [[id, k]]).value as number).filter((h) => h > over).length / 900;
    expect(rolls(3, 1 - SHOP_LOOK.somebody)).toBeGreaterThan(0.26);
    expect(rolls(3, 1 - SHOP_LOOK.somebody)).toBeLessThan(0.38);
    expect(rolls(7, 1 - ROOM_LOOK.books)).toBeGreaterThan(0.19);
    expect(rolls(7, 1 - ROOM_LOOK.books)).toBeLessThan(0.31);
    const pose = (k: number) => Array.from({ length: 400 }, (_, i) => (glsl.call("shopper", [[(i % 20) * 0.08 - 0.8, Math.floor(i / 20) * 0.095], k, 0.01]).value as number[])[0]!);
    const [a, b, c] = [0, 1, 2].map(pose) as [number[], number[], number[]];
    for (const [x, y] of [[a, b], [b, c], [a, c]] as const) expect(x.filter((v, i) => Math.abs(v - y[i]!) > 0.5).length).toBeGreaterThan(8);
  });

  it("draw what repeats finer than the picture as its mean, along a side wall by how deep a pixel is there", () => {
    // Narrower than two pixels it is the mean, from four on it is all there.
    const calm = (narrow: number) => glsl.call("calm", [1, 0.4, narrow]).value as number;
    expect(calm(2)).toBeCloseTo(0.4, 9);
    expect(calm(2.3)).toBeGreaterThan(0.41);
    expect(calm(3.7)).toBeLessThan(0.99);
    expect(calm(4)).toBeCloseTo(1, 9);
    // Goods on the shop's side wall, a step of a centimetre along it at a steep look and at a shallow one.
    const jump = (deep: number) => {
      const row = Array.from({ length: 200 }, (_, i) => luma(glsl.call("shopWall", [[1, 0.8, 0.5], [1, 0.8, 0.5], [i * 0.01, 1.5], [deep, 0.01], 5, SHOP_KINDS.indexOf("goods"), true]).value as number[]));
      return Math.max(...row.slice(1).map((v, i) => Math.abs(v - row[i]!)));
    };
    expect(jump(0.01)).toBeGreaterThan(0.15);
    expect(jump(0.2)).toBeLessThan(0.02);
  });

  it("know how wide a pixel is across a wall seen at a slant", () => {
    const leaning = (side: number) => glsl.call("leaning", [[side, 0]]).value as number;
    expect(leaning(0)).toBeCloseTo(1, 9);
    for (const side of [0.5, 1.5, 3]) {
      const facing = 1 / Math.hypot(side, 1);
      // `facadeRoom`'s own px, on the wall, is a pixel over this; leaning makes it the pixel's true width.
      expect(leaning(side) / (1 - ROOM_LOOK.slant + ROOM_LOOK.slant * facing)).toBeCloseTo(1 / facing, 6);
    }
  });

  it("lay a curtain's folds and a shelf's goods to rest where they are finer than the picture", () => {
    const light: V3 = [1, 0.72, 0.42];
    const id = Array.from({ length: 200 }, (_, i) => i).find((i) => {
      const [hang, who] = [glsl.call("hash", [[i, 23]]).value as number, glsl.call("hash", [[i, 13]]).value as number];
      return hang > ROOM_LOOK.blind && hang < ROOM_LOOK.blind + ROOM_LOOK.curtains && who < 1 - ROOM_LOOK.somebody;
    })!;
    // The two tones of a drape 0.26 m wide at the pane's edge, a pixel so many metres wide, from in front and at a slant.
    const tones = (px: number, side = 0) => {
      const row = Array.from({ length: 26 }, (_, k) => luma(glsl.call("homeRoom", [[0.905 + k * 0.01 - side * 0.09, 1.6], [side, 0], [3, 3.2], [0.9, 0.77, 2.1, 2.56], light, id, px, 200]).value as number[]));
      return Math.max(...row) - Math.min(...row);
    };
    const near = tones(0.002);
    expect(near).toBeGreaterThan(0.1);
    // A fold's dark half is 58 mm: all there at four pixels to it, gone at two; at a slant the pixels are wider.
    expect(tones(0.0145)).toBeGreaterThan(0.9 * near);
    expect(tones(0.03)).toBeLessThan(0.05 * near);
    expect(tones(0.0145, 3)).toBeLessThan(0.6 * near);
  });

  it("hang round lamps in the bar that stay round at a slant", () => {
    // Rays past a lamp's middle: how far across it covers, from in front and from the side, measured square to the look.
    const light = [0.4, 0.3, 0.2];
    const width = (side: number) => {
      let hits = 0;
      for (let x = -0.9; x < 0.9; x += 0.01) {
        const at = [5 * 1.15 + 0.575 - side * 1.5 + x, 4 - 1.35] as const;
        const c = glsl.call("shopRoom", [[...at], [side, 0], [12, 4], [0.6, 0.45, 11.4, 3.15], light, 5, SHOP_KINDS.indexOf("bar"), 0.002, 6]).value as number[];
        if (luma(c) > 0.72) hits++;
      }
      return (hits * 0.01) / Math.hypot(side, 1);
    };
    expect(width(0)).toBeCloseTo(0.32, 1);
    expect(width(0)).toBeGreaterThan(0.25);
    // The crossing plane is `Math.hypot(side, 1)` times as wide for the same sphere, as the look falls on it at a slant.
    expect(width(1)).toBeGreaterThan(0.25);
    expect(width(1)).toBeLessThan(0.4);
  });

  it("draw the wall's edge round every opening, and lay the gate and a pulled shutter back into the wall", () => {
    const edge = 3.2 * 0.05 + 0.008;
    const meta = wallMeta(3.2, 3, 1 + SHOP, LIT);
    expect(luma(at([edge, 1.5], meta).now)).toBeLessThan(0.1);
    expect(luma(at([edge, 1.5], meta).today)).toBeGreaterThan(0.3);
    // A tenement with the courtyard's gate in its second bay: at a slant its jamb shows, a tone of the wall; the passage stays dark.
    const seed = [...Array(256).keys()].map((i) => (i + 0.5) / 256).find((x) => at([4.5, 0.4], wallMeta(3.2, 3, 1, x)).mask > 0.5 && at([1.5, 0.4], wallMeta(3.2, 3, 1, x)).mask < 0.5)!;
    const gate = wallMeta(3.2, 3, 1, seed);
    const jamb = at([3 + 0.16 * 3 + 0.12, 1.5], gate, 6, -0.9);
    expect(luma(jamb.now)).toBeGreaterThan(1.05 * luma(jamb.today));
    // Looked at from the other side that jamb is out of sight: the passage is there, dark.
    expect(luma(at([3 + 0.16 * 3 + 0.12, 1.5], gate, 6, 0.9).now)).toBeLessThan(0.9 * luma(jamb.now));
    // The jamb is as wide as the wall is deep there: at this look 23 cm of it, then the passage.
    expect(luma(at([3 + 0.16 * 3 + 0.4, 1.5], gate, 6, -0.9).now)).toBeLessThan(0.9 * luma(jamb.now));
    // Its outer edge has a line of ink, darker than the jamb it runs along.
    expect(luma(at([3 + 0.16 * 3 + 0.008, 1.5], gate, 6, -0.9).now)).toBeLessThan(0.8 * luma(jamb.now));
    const [low, high] = [at([4.2, 1.5], gate), at([4.2, 0.8 * 1.25 * 3.2 - 0.1], gate)];
    expect(luma(high.now)).toBeLessThan(0.9 * luma(low.now));
  });

  it("have curtains the light comes through: as bright as the lamp's own colour, in folds of two tones", () => {
    const light: V3 = [1, 0.72, 0.42];
    const ids = Array.from({ length: 200 }, (_, id) => id).filter((id) => {
      const hang = glsl.call("hash", [[id, 23]]).value as number;
      return hang > ROOM_LOOK.blind && hang < ROOM_LOOK.blind + ROOM_LOOK.curtains;
    });
    const cloth = ids.flatMap((id) => [0.03, 0.09, 0.15, 0.21].map((x) => luma(glsl.call("homeRoom", [[0.9 + x, 1.6], [0, 0], [3, 3.2], [0.9, 0.77, 2.1, 2.56], light, id, 0.002, 6]).value as number[]) / luma(light)));
    const whole = cloth.reduce((a, b) => a + b, 0) / cloth.length;
    expect(whole).toBeGreaterThan(0.9);
    expect(whole).toBeLessThan(1.15);
    expect(Math.max(...cloth) - Math.min(...cloth)).toBeGreaterThan(0.15);
  });

  it("shine out onto the reveal of a lit window, and not onto that of a dark one", () => {
    // The jamb on the right of a home's window seen from the left; the pane lies 20 cm deep, so 14 cm of it show at this look.
    const jambs = (lit: boolean) => {
      const out: number[] = [];
      for (let s = 1; s < 256; s += 5) for (let c = 0; c < 6; c++) {
        const l = at([(c + 0.7) * 3 - 0.05, 5.6], wallMeta(3.2, 3, 1, s / 256), 6, 0.7);
        if (l.mask > 0.5 && l.glow === 0 && l.todayGlow > 0.5 === lit) out.push(luma(l.now) / luma(WALL));
      }
      expect(out.length).toBeGreaterThan(20);
      return out.reduce((a, b) => a + b, 0) / out.length;
    };
    expect(jambs(true)).toBeGreaterThan(0.8);
    expect(jambs(true)).toBeLessThan(1.6);
    expect(jambs(false)).toBeLessThan(0.5);
  });

  it("take the way along the wall from the picture, whichever end the wall starts at", () => {
    const text = `void wallAlong(vec3 n, out vec3 got) { ${/vec3 wallward[\s\S]*?1e-12\);/.exec(ROOMS_MAIN_GLSL)![0]} got = wallward; }`;
    // The picture's x runs along the world's x, its y up the wall; uv.x grows with the world's x or against it.
    for (const way of [1, -1]) {
      const px = (v: unknown) => (Array.isArray(v) ? (v.length === 3 ? [0.01, 0, 0] : [0.01 * way, 0]) : 0.01 * way);
      const py = (v: unknown) => (Array.isArray(v) ? (v.length === 3 ? [0, 0.01, 0] : [0, 0.01]) : 0);
      const run = glslProgram(text, [], { dFdx: px, dFdy: py });
      const got = run.call("wallAlong", [[0, 0, -1], [0, 0, 0]], { vWorldPos: [3, 2, 1], vUV: [4, 2] }).out["got"] as number[];
      expect(got.map((c) => Math.round(c) + 0)).toEqual([way, 0, 0]);
    }
  });

  it("set the pane back in the wall: a slanting look meets the jamb, a level one the room", () => {
    const meta = wallMeta(3.2, 3, 1 + SHOP, LIT);
    // 30 cm in from the front's left edge (0.05 of its 3.2 m), looking to the left: the pane lies 14 cm deep, so the jamb
    // covers it once the look goes over 2.1 m across per metre in.
    const q = [3.2 * 0.05 + 0.3, 1.5] as const;
    expect(at(q, meta).glow).toBe(1);
    expect(at(q, meta, 6, -1.5).glow).toBe(1);
    expect(at(q, meta, 6, -2.4).glow).toBe(0);
    // Another way to look and it is a pane still.
    expect(at(q, meta, 6, 2.4).glow).toBe(1);
  });

  it("have depth: the same spot of a pane shows another part of the room from the side", () => {
    let moved = 0;
    let all = 0;
    for (const seed of [0.1, 0.3, 0.6, 0.8]) {
      const meta = wallMeta(3.2, 3, 1, seed);
      for (let x = 0.03; x < 24; x += 0.17) {
        for (const y of [5.4, 6]) {
          const [left, right] = [at([x, y], meta, 6, -0.5), at([x, y], meta, 6, 0.5)];
          if (left.todayGlow < 0.5 || left.glow === 0 || right.glow === 0) continue;
          all++;
          if (Math.abs(luma(left.now) - luma(right.now)) > 0.04) moved++;
          expect(left.today).toEqual(right.today);
        }
      }
    }
    expect(all).toBeGreaterThan(30);
    expect(moved / all).toBeGreaterThan(0.4);
  });

  it("turn a dark window from a black hole into a pane with the sky in it, still a dark one at night", () => {
    const dark: number[][] = [];
    const today: number[][] = [];
    for (const seed of [0.1, 0.3, 0.6]) {
      for (const l of panes(wallMeta(3.2, 3, 1, seed), 12.8, 4, 6, 9, 0.2, 1, 0.23)) {
        if (l.todayGlow > 0) continue;
        dark.push([...l.now]);
        today.push([...l.today]);
      }
    }
    const spread = (list: number[][]) => {
      const m = luma(mean(list));
      return Math.sqrt(list.reduce((s, c) => s + (luma(c) - m) ** 2, 0) / list.length);
    };
    expect(spread(dark)).toBeGreaterThan(1.5 * spread(today));
    // No lighter than the black it was: the night keeps its shadow.
    expect(luma(mean(dark))).toBeLessThan(1.05 * luma(mean(today)));
    expect(luma(mean(dark))).toBeGreaterThan(0.4 * luma(mean(today)));
    // The sky over the street is in it: another evening's haze shows in the pane.
    const upper = Array.from({ length: 60 }, (_, i) => [0.1 + i * 0.21, 5.6] as const);
    const under = (fog: V3) => mean(upper.map((q) => at(q, wallMeta(3.2, 3, 1, 0.1), 9, 0.2, 0.4, 1, fog)).filter((l) => l.mask > 0.5 && l.todayGlow === 0).map((l) => l.now));
    expect(luma(under([0.2, 0.17, 0.3])) / luma(under(FOG))).toBeGreaterThan(1.2);
    // By day it is a grey one, a good deal darker than the haze in the street and no hole.
    const haze: V3 = [0.4, 0.44, 0.5];
    const byDay = luma(mean(upper.map((q) => at(q, wallMeta(3.2, 3, 1, 0.1), 9, 0.2, 0.4, 0, haze)).filter((l) => l.mask > 0.5 && l.glow === 0 && l.todayGlow === 0).map((l) => l.now)));
    expect(byDay / luma(haze)).toBeGreaterThan(0.45);
    expect(byDay / luma(haze)).toBeLessThan(0.9);
  });
});
