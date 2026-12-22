import { mulberry32 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { ROOMS, ROOMS_GLSL, ROOM_LOOK } from "../src/npr/toon-rooms";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { wallMeta } from "../src/renderer/mapcity/facade-frame";
import { functionText, glslProgram, preprocess } from "./glsl-run";

/**
 * The rooms behind the facades' glass (ADR-0143, `?look=okna`), run on the CPU (`glsl-run.ts`) beside today's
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
      expect(luma(now) / luma(today)).toBeGreaterThan(0.6);
      expect(luma(now) / luma(today)).toBeLessThan(1.05);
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
    expect(spread(dark)).toBeGreaterThan(2 * spread(today));
    expect(luma(mean(dark))).toBeGreaterThan(luma(mean(today)));
    expect(luma(mean(dark))).toBeLessThan(0.13);
    // The sky over the street is in it: another evening's haze shows in the pane.
    const upper = Array.from({ length: 60 }, (_, i) => [0.1 + i * 0.21, 5.6] as const);
    const under = (fog: V3) => mean(upper.map((q) => at(q, wallMeta(3.2, 3, 1, 0.1), 9, 0.2, 0.4, 1, fog)).filter((l) => l.mask > 0.5 && l.todayGlow === 0).map((l) => l.now));
    expect(luma(under([0.2, 0.17, 0.3])) / luma(under(FOG))).toBeGreaterThan(1.2);
  });
});
