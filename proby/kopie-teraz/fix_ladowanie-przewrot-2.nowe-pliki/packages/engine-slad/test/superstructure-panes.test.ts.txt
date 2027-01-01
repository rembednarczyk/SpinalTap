import { mulberry32 } from "@seki/core";
import { describe, expect, it } from "vitest";
import { FACADE_GLSL } from "../src/npr/toon-city";
import { SUPER_SKIN, plateMark } from "../src/npr/super-skin";
import { GREEN_STEP, PANES, PANES_GLSL, PANE_LOOK, PANE_MARK, PANE_ROOM, PANE_SHAPE, PANE_STEP, type PaneCode, SUPER_MARK, paneMeta } from "../src/npr/toon-panes";
import { ROOMS, ROOMS_GLSL, ROOM_LOOK } from "../src/npr/toon-rooms";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { DRESS_FLAG } from "../src/renderer/mesh-sink";
import { roofMeta, trimMeta, wallMeta } from "../src/renderer/mapcity/facade-frame";
import { type Value, functionText, glslProgram, preprocess } from "./glsl-functions";
import { toonPixel } from "./toon-pixel";

/** The panes of the superstructures of 2077 (ADR-0143 P3b-2), their shader run on the CPU (`glsl-functions.ts`): the hole, its frame and the room behind it. */

type V3 = readonly [number, number, number];
const helpers = ["float hash(", "float vnoise(", "float gridLine("].map((s) => functionText(TOON_FRAGMENT, s)).join("\n");
const facade = ["float facadeMaterial(", "void facadeDecode("].map((s) => functionText(FACADE_GLSL, s)).join("\n");
const glsl = glslProgram(facade + helpers + ROOMS_GLSL + PANES_GLSL, ["FACADE", ROOMS, PANES]);
const fogColor = [0.08, 0.11, 0.15];
const WALL = [0.075, 0.075, 0.1];
const LAMP: V3 = [1, 0.77, 0.38];
const HOME: PaneCode = { half: 0.8, high: 1.7, shape: "rect", room: "home", lit: true, seed: 12, left: 1.6, right: 1.6, under: 0.64 };
const luma = (c: readonly number[]): number => 0.3 * c[0]! + 0.59 * c[1]! + 0.11 * c[2]!;
const far = (a: readonly number[], b: readonly number[]): number => Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));

interface From { readonly eye?: V3; readonly night?: number; readonly light?: V3; readonly n?: V3 }
/** What a pane in the plane z = 0 shows at q (m) to an eye at `eye`, the middle of the pane's foot at the origin. */
const seen = (code: PaneCode, q: readonly [number, number], { eye = [0, 1.2, 6], night = 1, light = LAMP }: From = {}): number[] => {
  const d = [eye[0] - q[0], eye[1] - q[1], eye[2]];
  const l = Math.hypot(...d);
  const { meta, alpha } = paneMeta(code);
  return glsl.call("superPane", [[...q], [...meta], [...light, alpha], WALL, [0, 0, 1], d.map((x) => x / l), [1, 0, 0], l, night], { fogColor }).value as number[];
};
/** The middle of a pane, off its bars. */
const inside = (code: PaneCode): [number, number] => [code.half * 0.12, code.high * 0.47];

/** Where along `wide` metres a thing shows, straight in: from and to of every run. */
const runsOf = (wide: number, on: (x: number) => boolean, by = 0.02): (readonly [number, number])[] => {
  const row = Array.from({ length: Math.round(wide / by) }, (_, i) => on((i + 0.5) * by));
  return row.flatMap((o, i) => (o && !row[i - 1] ? [[i * by, (i + (row.slice(i).findIndex((x) => !x) + 1 || row.length - i + 1) - 1) * by] as const] : []));
};
/** Where the glare of a greenhouse's lamps shows, straight in or up or aside by so much for a metre in: every run along the house at y over its floor, in the plane of its front. */

describe("a pane of a superstructure (ADR-0143 P3b-2)", () => {
  it("is in the full look's fronts alone: neither today's program nor the rooms' of the facades has it", () => {
    for (const defines of [["FACADE"], ["FACADE", "DETAIL", ROOMS]]) expect(preprocess(TOON_FRAGMENT, defines)).not.toMatch(/superPane|superSkin|pane2077/);
    expect(preprocess(TOON_FRAGMENT, ["FACADE", PANES])).toMatch(/superPane\(/);
    // On its own it brings the facades' room with it, the one source of the rays and the homes.
    expect(preprocess(TOON_FRAGMENT, ["FACADE", PANES])).toMatch(/vec2 roomHit\(/);
    expect(preprocess(TOON_FRAGMENT, ["FACADE", PANES])).not.toMatch(/facadeRoom\(/);
  });

  it("is told from every wall, trim and roof by its number, and its alpha from a painted face's", () => {
    const all = [wallMeta(9.9, 9.9, 15, 0.999, 9), trimMeta(0.999), roofMeta(0.999, 9)].map((m) => m[1] + 32);
    const least = paneMeta({ half: 0, high: 0, shape: "rect", room: "home", lit: false, seed: 0, left: 0, right: 0, under: 0 });
    expect(least.meta[1]).toBe(PANE_MARK);
    expect(glsl.call("isPane", [[...least.meta]]).value).toBe(true);
    for (const y of all) expect(glsl.call("isPane", [[0, y]]).value).toBe(false);
    const most = paneMeta({ half: 99, high: 99, shape: "tooth", room: "shaft", lit: true, seed: 31, bars: 3, transom: true, rail: true, left: 99, right: 99, under: 99 });
    expect(most.alpha).toBeLessThan(0.25);
    expect(DRESS_FLAG.lit).toBeLessThan(0.25);
    // Seventeen bits a number: a float keeps twenty-four.
    for (const x of [most.meta[0], most.meta[1] / 64, most.alpha * 262144]) expect([Number.isInteger(x), x < 2 ** 17]).toEqual([true, true]);
  });

  it("reads back what was written, whatever the card loses in its last bits", () => {
    const rand = mulberry32(5);
    for (let k = 0; k < 40; k++) {
      const code: PaneCode = { ...HOME, half: 0.3 + rand() * 2, high: 0.5 + rand() * 4, shape: (Object.keys(PANE_SHAPE) as PaneCode["shape"][])[k % 4]!, room: (Object.keys(PANE_ROOM) as PaneCode["room"][])[k % 8]!, seed: k % 32, bars: (k % 4) as 0, left: 3 + rand(), right: 3 + rand(), under: rand() };
      const { meta, alpha } = paneMeta(code);
      const q = inside(code);
      const at = (e: number): Value => glsl.call("superPane", [q, meta.map((x) => x * (1 + e)), [...LAMP, alpha * (1 + e)], WALL, [0, 0, 1], [0, 0, 1], [1, 0, 0], 6, 1], { fogColor }).value;
      for (const e of [-3e-7, 3e-7]) expect(far(at(e) as number[], at(0) as number[])).toBeLessThan(1e-6);
    }
  });

  it("keeps to its outline, and to its size on both sides of each edge", () => {
    const deep = (shape: keyof typeof PANE_SHAPE, x: number, y: number): number => glsl.call("paneInside", [[x, y], 0.8, 2, PANE_SHAPE[shape]]).value as number;
    for (const [shape, x, y] of [["rect", 0.8, 1], ["rect", 0, 2], ["rect", 0, 0], ["arch", 0.8, 0.6], ["arch", 0, 2], ["arch", 0.8 * Math.SQRT1_2, 1.2 + 0.8 * Math.SQRT1_2], ["round", 0.8, 1], ["round", 0, 2], ["round", 0, 0], ["tooth", 0.8, 0.7], ["tooth", 0, 0], ["tooth", 0, 1]] as const) {
      const [ix, iy] = [x * 0.96 + (shape === "tooth" ? 0.03 : 0), 1 + (y - 1) * 0.96 - (shape === "tooth" && y === 1 ? 0.05 : 0)];
      expect(deep(shape, x, y), `${shape} ${x} ${y}`).toBeCloseTo(0, 6);
      expect(deep(shape, ix, iy), shape).toBeGreaterThan(0.0015);
      expect(deep(shape, x + (x - ix), y + (y - iy)), shape).toBeLessThan(-0.0015);
    }
    // A corner of the square is out of the arch, the ellipse and the tooth.
    expect(["arch", "round", "tooth"].map((s) => deep(s as "arch", -0.78, 1.98) < 0)).toEqual([true, true, true]);
    expect(deep("rect", -0.78, 1.98)).toBeGreaterThan(0);
  });

  /**
   * How far the back wall of a room moves along its pane when the eye steps 0.5 m to the side: the shift at which the two
   * pictures fit best. `at` gives the pane's colour x metres along it for an eye off to the side.
   */
  const shift = (at: (x: number, eye: number) => readonly number[], reach: number): number => {
    const [step, n] = [0.004, Math.floor((2 * reach) / 0.004)];
    const [still, aside] = [0, 0.5].map((eye) => Array.from({ length: n }, (_, i) => at(-reach + i * step, eye))) as [(readonly number[])[], (readonly number[])[]];
    let [found, least] = [0, Infinity];
    for (let s = 0; s <= 100; s++) {
      let sum = 0;
      for (let i = 0; i < n - 100; i++) sum += far(still[i]!, aside[i + s]!);
      if (sum < least - 1e-9) [found, least] = [s, sum];
    }
    return found * step;
  };
  const EYE = 5;
  /** Where geometry puts it: a point `deep` metres behind the wall. */
  const due = (deep: number): number => (0.5 * deep) / (EYE + deep);
  const depthOf = (id: number): number => ROOM_LOOK.depth * (0.75 + 0.5 * (glsl.call("hash", [[id, 2]]).value as number));

  it("moves the back wall against its frame as a facade's window does, when the eye steps half a metre aside", () => {
    // A home without a person, a blind, curtains or a bookcase before the back wall, and a facade's home of the same number.
    const h = (id: number, k: number): number => glsl.call("hash", [[id, k]]).value as number;
    const plain = (id: number): boolean => h(id, 13) < 1 - ROOM_LOOK.somebody && h(id, 23) > ROOM_LOOK.blind + ROOM_LOOK.curtains && h(id, 7) < 1 - ROOM_LOOK.books;
    const bare = Array.from({ length: 32 }, (_, i) => i).filter((s) => plain(s * 7 + 3));
    expect(bare.length).toBeGreaterThan(1);
    for (const seed of bare.slice(0, 2)) {
      const code: PaneCode = { ...HOME, half: 1.6, left: 1.8, right: 1.8, high: 1.7, under: 0.32, seed };
      const moved = shift((x, e) => seen(code, [x, 0.9], { eye: [e, 0.9, EYE] }), 1.45);
      const want = due(PANE_LOOK.reveal + depthOf(seed * 7 + 3));
      expect(moved / want, `${seed}: ${moved} for ${want}`).toBeGreaterThan(0.93);
      expect(moved / want, `${seed}: ${moved} for ${want}`).toBeLessThan(1.07);
    }
    // The facade's own window, by the same measure.
    const glassOf = (q: [number, number], eye: number, meta: readonly number[]): number[] => {
      const d = [eye - q[0], 0, EYE];
      const l = Math.hypot(...d);
      return glsl.call("facadeRoom", [[0.5, 0.4, 0.2, 1], WALL, q, [...meta], [0, 0, 1], d.map((x) => x / l), [1, 0, 0], l, 1, 1], { fogColor, vWorldPos: [0, 0, 0] }).value as number[];
    };
    for (let bin = 0, done = 0; bin < 256 && done < 1; bin++) {
      const id = bin + 61;
      if (!plain(id)) continue;
      done++;
      const meta = wallMeta(3, 4, 2, (bin + 0.5) / 256);
      const moved = shift((x, e) => glassOf([2 + x, 3.75 + 1.5], 2 + e, meta), 1.45);
      expect(Math.abs(moved / due(ROOM_LOOK.reveal[0] + depthOf(id)) - 1), `facade ${bin}`).toBeLessThan(0.07);
    }
  });

  it("sits in its wall: the reveal shows on the side the eye is off to, the lintel darker than the sill", () => {
    const code: PaneCode = { ...HOME, lit: false };
    const [aside, over] = [3, 3.4];
    const jamb = (x: number, e: number) => luma(seen(HOME, [x, 0.9], { eye: [e, 0.9, 5] }));
    // Eleven centimetres in from the hole's edge, its surround ten wide, there is lit glass from in front and from the far side, and the dim reveal from its own.
    for (const s of [-1, 1]) {
      expect(jamb(s * 0.59, 0)).toBeGreaterThan(0.6);
      expect(jamb(s * 0.59, s * aside)).toBeGreaterThan(0.6);
      expect(jamb(s * 0.59, -s * aside)).toBeLessThan(jamb(s * 0.59, 0) * 0.85);
    }
    const [sill, lintel] = [seen(code, [0.1, 0.13], { eye: [0.1, over, 5] }), seen(code, [0.1, 1.55], { eye: [0.1, -over + 1.7, 5] })];
    expect(luma(sill)).toBeGreaterThan(luma(lintel) * 2.2);
    // No face of it is a black hole: a third of the wall's light on the darkest.
    for (const [q, eye] of [[[0.1, 1.55], [0.1, -over + 1.7, 5]], [[0.59, 0.9], [-aside, 0.9, 5]], [[-0.59, 0.9], [aside, 0.9, 5]]] as const) expect(luma(seen(code, q, { eye }))).toBeGreaterThan(luma(WALL) * 0.3);
    // A lamp shines out onto it.
    const [on, out] = [HOME, code].map((c) => luma(seen(c, [0.1, 0.16], { eye: [0.1, over, 5] }))) as [number, number];
    expect(on).toBeGreaterThan(out * 2);
    // By the glass the reveal has seven tenths of the lamp's light.
    const byGlass = luma(seen(HOME, [-0.588, 0.9], { eye: [3, 0.9, 5] })) / luma(LAMP);
    expect(byGlass).toBeGreaterThan(0.55);
    expect(byGlass).toBeLessThan(0.8);
  });

  it("is one room behind neighbouring panes: the same point of it is the same colour through either", () => {
    let told = 0;
    for (const room of ["bar", "works", "office", "goods", "green"] as const) for (const x of [-0.31, 0.13, 0.32]) for (const y of [0.5, 1, 1.4]) {
      const pane = (mid: number): PaneCode => ({ ...HOME, room, half: 1, high: 2, seed: 9, left: 2 + mid, right: 3.4 - mid, under: 0, behind: 0 });
      const [a, b] = [seen(pane(0), [x, y], { eye: [0.4, 1.2, 6] }), seen(pane(0.4), [x - 0.4, y], { eye: [0, 1.2, 6] })];
      expect(far(a, b), `${room} ${x} ${y}`).toBeLessThan(0.02);
      const other = seen({ ...pane(0), left: 2.8 }, [x, y], { eye: [0.4, 1.2, 6] });
      if (far(a, other) > 0.05) told++;
    }
    expect(told).toBeGreaterThan(12);
  });

  it("tells one width of a hall through every pane of it, also a width that lies between two of its steps", () => {
    for (const wide of [9.3, 9.24, 5.8, 6.1, 7.7]) {
      const told = Array.from({ length: 40 }, (_, i) => {
        const left = 0.31 + (i * (wide - 0.6)) / 40;
        const room = Math.round(paneMeta({ ...HOME, room: "bar", left, right: wide - left }).alpha * 262144);
        return (room >> 10) + ((room >> 4) & 63);
      });
      expect(new Set(told).size, `${wide}`).toBe(1);
      expect(Math.abs(told[0]! * PANE_STEP.side - wide), `${wide}`).toBeLessThanOrEqual(PANE_STEP.side / 2 + 1e-6);
    }
  });

  it("leans with a greenhouse's vault: a pane higher up and further in looks into the same greenhouse", () => {
    // An upright pane at the front, and one 45° over it: both are asked for the point of the room their ray meets first.
    const code = (behind: number, under: number): PaneCode => ({ ...HOME, room: "green", half: 1, high: 1.4, left: 2.1, right: 3.5, under, behind });
    const up = Math.SQRT1_2;
    const eye: V3 = [0.2, 1.5, 6];
    for (const t of [0.3, 0.6, 0.9]) {
      const at = [0.5, 2.1 + t * up, -t * up] as const;
      const d = [eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]];
      const l = Math.hypot(...d);
      const v = d.map((x) => x / l);
      const call = (c: PaneCode, q: readonly number[], n: V3, dist: number) => {
        const { meta, alpha } = paneMeta(c);
        return glsl.call("superPane", [[...q], [...meta], [...LAMP, alpha], WALL, [...n], v, [1, 0, 0], dist, 1], { fogColor }).value as number[];
      };
      const leaning = call(code(0, 2.1), [at[0], t], [0, up, up], l);
      // The same ray through an upright pane in the plane of the front.
      const k = -at[2] / v[2]!;
      const front = [at[0] + v[0]! * k, at[1] + v[1]! * k];
      const upright = call({ ...code(0, front[1]! - 0.7), left: 2.1 }, [front[0]!, 0.7], [0, 0, 1], l - k);
      expect(Math.abs(luma(leaning) - luma(upright)), `${t}`).toBeLessThan(0.09);
      const wrong = call(code(1.4, 0.4), [at[0], t], [0, up, up], l);
      expect(far(wrong, leaning)).toBeGreaterThan(0.02);
    }
    // 0.65 m in and as much over its foot, at 1.05 m: the vault begins over the back wall for a ray that climbs (4.7 - 1.05) / (5.3 - 0.65) of its way in, through an upright pane that stands there too.
    const vaultAt = (c: PaneCode, y: number, n: V3) => {
      const { meta, alpha } = paneMeta({ ...c, seed: 5, left: 3.1, right: 6 });
      const tone = Array.from({ length: 50 }, (_, i) => { const v = [0, -(0.45 + i * 0.01), 1]; const l = Math.hypot(...v); return luma(glsl.call("superPane", [[0, y], [...meta], [...LAMP, alpha], WALL, [...n], v.map((w) => w / l), [1, 0, 0], 4, 1], { fogColor }).value as number[]); });
      const steps = tone.slice(1).map((t, i) => Math.abs(t - tone[i]!));
      // Darker the higher up the back wall, one tone on the vault.
      return 0.45 + (steps.map((d) => d > steps[0]! * 0.6).lastIndexOf(true) + 1) * 0.01;
    };
    expect(vaultAt(code(0.65, 0.4), 0.65, [0, 0, 1])).toBeCloseTo(0.785, 1.5);
    expect(vaultAt({ ...code(0, 0.4), high: 4 }, 0.65 / up, [0, up, up])).toBeCloseTo(0.785, 1.5);
    expect(paneMeta(code(3.1, 5)).meta[1]).not.toBe(paneMeta(code(3.1, 4.6)).meta[1]);
    expect(paneMeta(code(3.1, 5)).alpha).not.toBe(paneMeta(code(3, 5)).alpha);
    expect([GREEN_STEP.wide, GREEN_STEP.side, GREEN_STEP.under, GREEN_STEP.behind, PANE_STEP.size]).toEqual([0.4, 0.1, 0.02, 0.05, 0.02]);
  });

  it("draws nothing of a greenhouse before the pane it is seen through: a pane further in passes the rows of beds it is over", () => {
    const at = (z0: number, x: number) => glsl.call("greenRoom", [[x, 0.75], [0, 0], [40, PANE_LOOK.roof], [...LAMP], 38, z0, 0.002, 6, 1]).value as number[];
    // Straight in over the beds: from the front the first row's leaves, from between the rows the next one's.
    const differ = (a: number, b: number) => Array.from({ length: 300 }, (_, i) => far(at(a, i * 0.11), at(b, i * 0.11))).filter((d) => d > 0.004).length;
    expect(differ(0, 0.5)).toBe(0);
    expect(differ(0, 0.6)).toBeGreaterThan(5);
    expect(differ(0.6, 1.9)).toBe(0);
    expect(differ(0.6, 2.1)).toBeGreaterThan(5);
    // And the pane tells it so: a vault's pane two metres in stands behind the first row, whichever way it leans.
    const v: V3 = [0, 0, 1];
    const pane = (behind: number) => Array.from({ length: 300 }, (_, i) => {
      const { meta, alpha } = paneMeta({ ...HOME, room: "green", half: 1, high: 1.4, left: 2 + 2 * Math.floor(i / 60), right: 6, under: 0, behind });
      return glsl.call("superPane", [[-0.9 + (i % 60) * 0.03, 0.75], [...meta], [...LAMP, alpha], WALL, [0, 0, 1], [...v], [1, 0, 0], 6, 1], { fogColor }).value as number[];
    });
    const [front, first, second] = [pane(0), pane(0.4), pane(1)];
    expect(Math.max(...front.map((c, i) => far(c, first[i]!)))).toBeLessThan(0.004);
    expect(Math.max(...front.map((c, i) => far(c, second[i]!)))).toBeGreaterThan(0.01);
  });

  it("fades from its room to a flat light over the facades' own distances, its frame staying, with no jump", () => {
    const strip = (dist: number, code = HOME) => [-0.6, -0.3, 0.2, 0.5].map((x) => seen(code, [x, 0.8], { eye: [0, 0.8, dist] }));
    const flat = strip(ROOM_LOOK.far + 4);
    const off = (dist: number) => Math.max(...strip(dist).map((c, i) => far(c, flat[i]!)));
    expect(off(ROOM_LOOK.near - 1)).toBeGreaterThan(0.12);
    expect(off(ROOM_LOOK.far + 1)).toBeLessThan(0.015);
    // Every distance there is, from the glass itself to the end of the street: each twentieth of the way on it is next to the one before, with no stretch left out.
    for (const code of [HOME, { ...HOME, lit: false }, { ...HOME, room: "bar" as const }]) {
      // Straight before each point, so that nothing behind the glass moves past it.
      const still = (dist: number) => [-0.3, 0.5].map((x) => seen(code, [x, 0.8], { eye: [x, 0.8, dist] }));
      let before = still(4);
      for (let d = 4; d < 130; ) {
        d += Math.max(0.05, d * 0.009);
        const now = still(d);
        expect(Math.max(...now.map((c, i) => far(c, before[i]!))), `${code.room} ${d.toFixed(2)} m`).toBeLessThan(0.07);
        before = now;
      }
    }
    for (const d of [8, 40, 90]) expect(luma(seen(HOME, [0.79, 0.8], { eye: [0.79, 0.8, d] })), `${d} m`).toBeLessThan(luma(seen(HOME, [0.4, 0.8], { eye: [0.4, 0.8, d] })) * 0.4);
  });

  it("is lit by its lamps at night, by less of them in the day, and dark without them", () => {
    for (const room of Object.keys(PANE_ROOM).filter((r) => r !== "shaft") as PaneCode["room"][]) {
      const mean = (lit: boolean, night: number): number => {
        let [sum, n] = [0, 0];
        for (let x = -0.65; x < 0.7; x += 0.13) for (let y = 0.2; y < 1.6; y += 0.17) [sum, n] = [sum + luma(seen({ ...HOME, room, lit, under: 0.32 }, [x, y], { night })), n + 1];
        return sum / n;
      };
      const [night, day, out] = [mean(true, 1), mean(true, 0), mean(false, 1)];
      expect(night, room).toBeGreaterThan(0.2);
      expect(night, room).toBeLessThan(1);
      expect(day / night, room).toBeGreaterThan(0.2);
      expect(day / night, room).toBeLessThan(0.75);
      expect(out, room).toBeLessThan(0.12);
      expect(out, room).toBeGreaterThan(0.015);
    }
  });

  it("keeps a hall's lamps, a capsule's bed and a greenhouse's leaves in it, each in its own room", () => {
    const tones = (room: PaneCode["room"]) => {
      const all = new Set<string>();
      let green = 0;
      for (const left of room === "green" ? [2, 6, 10] : [2]) for (let x = -0.95; x < 1; x += 0.1) for (let y = 0.1; y < 1.9; y += 0.1) {
        const c = seen({ ...HOME, room, half: 1, high: 2, left, right: left === 2 ? 2 : 10, under: 0, seed: 9 }, [x, y]);
        all.add(c.map((v) => v.toFixed(1)).join());
        if (c[1]! > c[0]! * 1.15) green++;
      }
      return { all: all.size, green };
    };
    const [green, bar] = [tones("green"), tones("bar")];
    expect(green.green).toBeGreaterThan(20);
    expect(bar.green).toBeLessThan(3);
    for (const room of ["bar", "works", "office", "goods", "capsule", "green"] as const) expect((room === "bar" ? bar : room === "green" ? green : tones(room)).all, room).toBeGreaterThan(8);
  });

  it("carries its bars, a rose's stains and a balustrade before the glass", () => {
    const at = (more: Partial<PaneCode>, x: number, y: number) => luma(seen({ ...HOME, ...more }, [x, y], { eye: [x, y, 7] }));
    const glassy = at({}, 0.0, 0.8);
    expect(at({ bars: 1 }, 0, 0.8)).toBeLessThan(glassy * 0.5);
    expect(at({ bars: 2 }, 0.8 / 3, 0.8)).toBeLessThan(at({}, 0.8 / 3, 0.8) * 0.5);
    expect(at({ bars: 2 }, 0.05, 0.8)).toBeCloseTo(at({}, 0.05, 0.8), 6);
    expect(at({ transom: true }, 0.1, 1.7 * 0.7)).toBeLessThan(at({}, 0.1, 1.7 * 0.7) * 0.5);
    const rail = 0.925;
    expect(at({ rail: true }, 0.12, rail)).toBeLessThan(at({}, 0.12, rail) * 0.5);
    expect(at({ rail: true }, 0.12, rail + 0.1)).toBeCloseTo(at({}, 0.12, rail + 0.1), 6);
    const rose: Partial<PaneCode> = { shape: "round", room: "office", half: 2, high: 4, bars: 3 };
    const ring = [0.4, 1.2, 2, 2.8, 3.6, 4.4].map((a) => seen({ ...HOME, ...rose }, [Math.cos(a) * 1.4, 2 + Math.sin(a) * 1.4], { light: [0.6, 0.15, 0.4], eye: [0, 2, 9] }));
    for (const c of ring) expect(c[0]!).toBeGreaterThan(c[1]!);
    const heart = seen({ ...HOME, ...rose }, [0.3, 2.2], { light: [0.6, 0.15, 0.4], eye: [0, 2, 9] });
    expect(heart[1]! / heart[2]!).toBeGreaterThan(1.3);
    expect(at({ ...rose }, 0.88, 2.0)).toBeLessThan(0.15);
  });

  it("has the design's measures: a reveal of 16 cm, a frame of 5, bars 45 mm wide and 6 cm thick, a rail at 95 cm on pickets 24 cm apart", () => {
    const at = (more: Partial<PaneCode>, x: number, y: number, e = x, dist = 3) => luma(seen({ ...HOME, ...more }, [x, y], { eye: [e, y, dist] }));
    const lit = at({}, 0.4, 0.9);
    // From three metres off to the left, five away: the right jamb is 0.16 m × 3.7 / 5 deep in sight, and the frame before the glass.
    expect(at({}, 0.55, 0.9, -3, 5)).toBeLessThan(lit * 0.75);
    expect(at({}, 0.48, 0.9, -3, 5)).toBeGreaterThan(lit * 0.8);
    for (const s of [-1, 1]) {
      expect(at({}, s * (0.7 - 0.043), 0.9)).toBeLessThan(lit * 0.4);
      expect(at({}, s * (0.7 - 0.06), 0.9)).toBeGreaterThan(lit * 0.8);
      expect(at({ bars: 1 }, s * 0.018, 0.9)).toBeLessThan(lit * 0.4);
      expect(at({ bars: 1 }, s * 0.03, 0.9)).toBeGreaterThan(lit * 0.8);
    }
    // The bar's far side from the left: its front is seen at 0.16 × slope, its flank 0.06 × slope before that.
    const slope = 3 / 5;
    const flank = (off: number) => at({ bars: 1 }, -0.16 * slope - 0.0225 - off * slope, 0.9, -3 - 0.16 * slope, 5);
    expect(flank(0.045)).toBeLessThan(lit * 0.45);
    expect(flank(0.085)).toBeGreaterThan(lit * 0.7);
    // They are told apart as far as the opposite side of the street.
    const apart = (dist: number) => at({ rail: true }, 0.24, 0.5, 0.24, dist) - at({ rail: true }, 0.12, 0.5, 0.12, dist);
    expect(apart(20)).toBeGreaterThan(lit * 0.35);
    expect(Math.abs(apart(80))).toBeLessThan(lit * 0.1);
    for (const x of [-0.6, -0.12, 0.12, 0.36]) expect(at({ rail: true }, x, 0.5), `${x}`).toBeLessThan(at({}, x, 0.5) * 0.7);
    for (const x of [-0.48, 0.24, 0.48, 0.19]) expect(at({ rail: true }, x, 0.5), `${x}`).toBeCloseTo(at({}, x, 0.5), 2);
    for (const y of [0.91, 0.94]) expect(at({ rail: true }, 0.24, y)).toBeLessThan(0.05);
    // The sky on the handrail's top, and nothing of it over that or under it.
    expect(at({ rail: true }, 0.24, 0.961)).toBeCloseTo(luma(WALL) * 1.5, 2);
    for (const y of [0.885, 0.99]) expect(at({ rail: true }, 0.24, y)).toBeCloseTo(at({}, 0.24, y), 2);
  });

  it("has a capsule 1.7 m deep, a greenhouse 5.3 deep and 4.7 high, a tenth of the lamps by day, a hall's people a metre and a half apart", () => {
    const light = [1, 1, 1];
    /** A ray that goes a metre aside for a metre in, from `off` before the side wall. */
    const capsule = (off: number) => glsl.call("capsuleRoom", [[4 - off, 0.75], [1, 0], [4, 2.2], light, 3, 0.002, 4]).value as number[];
    const [side, back] = [capsule(1.6), capsule(1.8)];
    expect(side[0]!).toBeLessThan(0.95);
    expect(back).not.toEqual(side);
    expect(far(capsule(1.3), side)).toBeLessThan(0.01);
    expect(luma(back)).toBeGreaterThan(luma(side) + 0.03);
    // Up into a greenhouse from a metre over its floor: steep, the ceiling's one tone; less steep, the back's.
    const green = (slope: number) => glsl.call("greenRoom", [[3.1, 1], [0, slope], [9, PANE_LOOK.roof], light, 38, 5, 0.002, 4]).value as number[];
    const vault = green(3);
    expect(far(green(0.72), vault)).toBeLessThan(0.002);
    expect(far(green(0.67), vault)).toBeGreaterThan(0.005);
    // Far off by day a pane is a flat light: a tenth of its lamp over the sky's grey.
    const r = 1.2 / HOME.high;
    const flat = ((0.03 + 0.14 * r * r) * 2.6 * 0.9 + (0.62 + 0.33 * r) * 0.1) * 0.97;
    expect(seen(HOME, [0.3, 1.2], { eye: [0.3, 1.2, 120], night: 0 })[0]!).toBeCloseTo(flat, 2);
    // The glass of a wall is a little blue by day, or it was grey: a tenth more of blue and three hundredths less of red. By night it is its lamp's.
    const noon = seen(HOME, [0.3, 1.2], { eye: [0.3, 1.2, 120], night: 0 });
    expect(noon[1]!).toBeCloseTo((0.034 + 0.156 * r * r) * 2.6 * 0.9 + (0.62 + 0.33 * r) * 0.1 * LAMP[1], 2);
    expect(noon[2]!).toBeCloseTo(((0.055 + 0.225 * r * r) * 2.6 * 0.9 + (0.62 + 0.33 * r) * 0.1 * LAMP[2]) * 1.1, 2);
    // Not a greenhouse's, which has its sky, nor any by night.
    const vaulted = seen({ ...HOME, room: "green", left: 2.1, right: 3.5, under: 0, behind: 0.6 }, [0.3, 1.2], { eye: [0.3, 1.2, 120], night: 0 });
    expect(vaulted[2]!).toBeCloseTo(noon[2]! / 1.1, 3);
    expect(vaulted[0]!).toBeCloseTo(noon[0]! / 0.97, 3);
    seen(HOME, [0.3, 1.2], { eye: [0.3, 1.2, 120] }).forEach((x, k) => expect(x).toBeCloseTo((0.62 + 0.33 * r) * LAMP[k]!, 2));
    // A place each metre and a half, two in five of them taken; a person may reach a hand into the next one, not its middle.
    let taken = 0;
    for (let id = 0; id < 10; id++) for (let n = 0; n < 30; n++) {
      const any = Array.from({ length: 19 }, (_, i) => (glsl.call("paneCrowd", [[(n + 0.25 + i * 0.027) * 1.5, 1.2], [0, 0], 1.7, id, 0.002]).value as number[])[0]!);
      if (Math.max(...any) > 0.5) taken++;
    }
    expect(taken / 300).toBeGreaterThan(0.32);
    expect(taken / 300).toBeLessThan(0.5);
  });

  it("has a surround ten centimetres wide in a cold lilac, lighter than its wall, over a sill lighter still, a line round the hole and round the surround", () => {
    const at = (x: number, y: number, more: Partial<PaneCode> = {}) => seen({ ...HOME, ...more }, [x, y], { eye: [x, y, 3] }).map((c, k) => c / WALL[k]!);
    // The wall's steel by the lilac's own three shares: more blue and red, less green.
    const lilac = (times: number) => [1.12, 0.96, 1.22].map((c) => c * times);
    const [ROUND, SILL] = [lilac(1.8), lilac(2.45)];
    for (const s of [-1, 1]) {
      expect(far(at(s * 0.75, 0.9), ROUND)).toBeLessThan(0.01);
      expect(far(at(s * 0.715, 0.9), ROUND)).toBeLessThan(0.1);
      // The hole's line, then its lit reveal's far end: the glass's frame.
      expect(Math.max(...at(s * 0.7, 0.9))).toBeLessThan(0.8);
      expect(Math.max(...at(s * 0.8, 0.9))).toBeLessThan(1.3);
    }
    expect(far(at(0.1, 1.65), ROUND)).toBeLessThan(0.01);
    for (const y of [0.05, 0.08]) expect(far(at(0.1, y), SILL)).toBeLessThan(0.1);
    // A capsule's ring has no sill; a small pane's surround is narrower; a greenhouse's and a rose's glass goes out to the outline.
    expect(far(at(0, 0.05, { shape: "round", room: "capsule", high: 1.6 }), ROUND)).toBeLessThan(0.01);
    expect(far(at(0.27, 0.5, { half: 0.3, high: 1 }), ROUND)).toBeLessThan(0.1);
    expect(far(at(0.235, 0.5, { half: 0.3, high: 1 }), ROUND)).toBeGreaterThan(0.3);
    for (const more of [{ room: "green" }, { shape: "round", room: "office", bars: 3, half: 1, high: 2 }] as const) expect(far(at(more.room === "green" ? 0.72 : 0.92, more.room === "green" ? 0.9 : 1, more), ROUND), more.room).toBeGreaterThan(0.3);
  });

  it("draws the frame and the bars of a dark pane twice as light as a lit one's, in the surround's lilac, so an empty window reads", () => {
    const bar = (lit: boolean) => seen({ ...HOME, lit, bars: 1, room: "shaft" }, [0, 0.8], { eye: [0, 0.8, 3] }).map((c, k) => c / WALL[k]!);
    expect(far(bar(true), [0.55, 0.55, 0.55])).toBeLessThan(0.01);
    expect(far(bar(false), [1.12 * 1.5, 0.96 * 1.5, 1.22 * 1.5])).toBeLessThan(0.01);
    const frame = seen({ ...HOME, lit: false, room: "shaft" }, [0.68, 0.8], { eye: [0.68, 0.8, 3] }).map((c, k) => c / WALL[k]!);
    expect(far(frame, bar(false))).toBeLessThan(0.15);
  });

  it("keeps by day three quarters of a surround's and of a dark window's bars' light, and half of their lilac", () => {
    const at = (more: Partial<PaneCode>, q: [number, number]) => seen({ ...HOME, lit: false, room: "shaft", ...more }, q, { eye: [...q, 3], night: 0 }).map((c, k) => c / WALL[k]!);
    const noon = (times: number) => [1.06, 0.98, 1.11].map((c) => c * times * 0.75);
    expect(far(at({}, [0.75, 0.9]), noon(1.8))).toBeLessThan(0.01);
    expect(far(at({ bars: 1 }, [0, 0.8]), noon(1.5))).toBeLessThan(0.01);
  });

  it("stands an iron balustrade before a greenhouse on the edge of its deck: pickets 24 cm apart up to 90 cm, 0.56 m before the glass", () => {
    const green = (rail: boolean): PaneCode => ({ ...HOME, room: "green", half: 0.5, high: 1.7, left: 1.5, right: 4.5, under: 0, behind: 0, rail });
    const iron = (x: number, y: number, eye: V3 = [x, y, 5]) => luma(seen(green(true), [x, y], { eye })) / luma(seen(green(false), [x, y], { eye }));
    const row = (y: number, e?: V3) => runsOf(0.96, (x) => iron(x - 0.48, y, e) < 0.4, 0.008).map(([a, b]) => ({ mid: (a + b) / 2 - 0.48, wide: b - a }));
    const pickets = row(0.6);
    expect(pickets).toHaveLength(4);
    pickets.slice(1).forEach((p, i) => expect(p.mid - pickets[i]!.mid).toBeCloseTo(0.24, 1.7));
    for (const p of pickets) expect(Math.abs(p.wide - 0.032)).toBeLessThan(0.017);
    // As high as the handrail over the deck: seen level, and from below, where it stands before a higher part of the glass.
    const x = pickets[1]!.mid;
    const top = (slope: number) => Math.max(...Array.from({ length: 80 }, (_, i) => 0.7 + i * 0.01).filter((y) => iron(x, y, [x, y - slope * 5, 5]) < 0.4));
    expect(top(0)).toBeCloseTo(0.9, 1);
    expect(top(0.6) - top(0)).toBeCloseTo(0.6 * 0.56, 1);
    // None on a pane that is told of none.
    expect(paneMeta(green(true)).meta[1]).toBe(paneMeta(green(false)).meta[1] + 2 ** 21);
  });

  it("shows at most one person close by the glass of a hall, 0.9 m in, the head a little over half the pane from the street", () => {
    // Against a white hall the one by the glass is the darkest thing in it.
    const light = [1, 1, 1];
    const [size, pane] = [[9, 2.8], [3, 0.1, 5, 2.5]];
    const hall = (x: number, y: number, slope: number, id: number, aside = 0) => luma(glsl.call("paneRoom", [[x, y], [aside, slope], size, pane, light, PANE_ROOM.works, id, 0, 0.002, 6, 1]).value as number[]);
    let some = 0;
    for (let id = 0; id < 14; id++) {
      const row = Array.from({ length: 225 }, (_, i) => hall(i * 0.04, 0.75, 0.45, id) < 0.17);
      const runs = row.map((on, i) => (on && !row[i - 1] ? row.slice(i).findIndex((o) => !o) : 0));
      const wide = runs.filter((n) => n * 0.04 > 0.2);
      expect(wide.length, `${id}`).toBeLessThan(2);
      if (!wide.length) continue;
      some++;
      const x = (runs.indexOf(wide[0]!) + wide[0]! / 2) * 0.04;
      // Up the pane where the eye in the street looks through it: nothing of the person over seven tenths of it.
      const head = Math.max(...Array.from({ length: 24 }, (_, i) => 0.1 + i * 0.1).filter((y) => Array.from({ length: 5 }, (_, k) => hall(x - 0.14 + k * 0.07, y, 0.45, id)).some((l) => l < 0.17)));
      expect((head - 0.1) / 2.4, `${id}`).toBeGreaterThan(0.36);
      expect((head - 0.1) / 2.4, `${id}`).toBeLessThan(0.72);
      // 0.9 m in: seen half a metre aside for a metre in, 0.45 m aside of where it stands.
      if (some > 1) continue;
      const near = (u: number, aside: number) => { const [r, , b] = glsl.call("paneRoom", [[u, 0.75], [aside, 0.45], size, pane, light, PANE_ROOM.works, id, 0, 0.002, 6, 1]).value as [number, number, number]; return Math.abs(r - 0.2) < 0.01 && Math.abs(b - 0.15) < 0.01; };
      const from = (aside: number) => Array.from({ length: 90 }, (_, i) => x - 1.2 + i * 0.02).findIndex((u) => near(u, aside)) * 0.02;
      expect(from(0.5) - from(0), `${id}`).toBeCloseTo(-0.45, 1);
    }
    expect(some).toBeGreaterThan(5);
    expect(some).toBeLessThan(14);
  });

  it("keeps a greenhouse's upper glass clear: a plant in a quarter of its places, none of its iron darker than an eighth", () => {
    const light = [1, 0.8, 0.5];
    const at = (x: number, y: number, id: number) => glsl.call("greenRoom", [[x, y], [0, 0], [40, PANE_LOOK.roof], light, id, 0, 0.002, 6, 1]).value as number[];
    let [plants, places] = [0, 0];
    for (const id of [38, 5, 12]) for (let n = 1; n < 40; n++) {
      places++;
      const column = Array.from({ length: 17 }, (_, i) => at((n + 0.1 + i * 0.05) * 0.95, 0.75, id));
      if (column.some((c) => c[1]! > c[0]! * 1.05)) plants++;
    }
    expect(plants / places).toBeGreaterThan(0.12);
    expect(plants / places).toBeLessThan(0.4);
    for (let y = 3.2; y < 4.6; y += 0.2) {
      const tones = Array.from({ length: 200 }, (_, i) => luma(at(i * 0.11, y, 38)));
      expect(Math.min(...tones) / Math.max(...tones), `${y}`).toBeGreaterThan(0.85);
    }
  });

  interface Look { readonly wide?: number; readonly z0?: number; readonly aside?: number; readonly up?: number; readonly by?: number }
  const glare = (at: readonly number[], { wide = 6, z0 = 0, aside = 0, up = 0 }: Look): boolean => {
    const c = glsl.call("greenRoom", [[...at], [aside, up], [wide, PANE_LOOK.roof], [0.5, 0.36, 0.2], 38, z0, 0.002, 6, 1]).value as number[];
    return c[0]! > 0.95 && c[2]! > 0.8;
  };
  const globe = (wide: number, y: number, look: Look = {}) => runsOf(wide, (x) => glare([x, y], { ...look, wide }), look.by ?? 0.04);

  it("hangs a greenhouse's round lamps whole: from the street, from the roofs' height and from across, none cut by a rib, an end wall or the row's own rails", () => {
    // The clinic's own six metres. Its upright panes end 1.7 m up; the row over them leans in 0.13 m by its head, 0.94 m higher: rails and lead of three centimetres round each.
    const [foot, head, lean] = [1.73, 2.61, 0.133];
    const slopes = [-0.5, 0, 0.4, 0.9];
    // And from fifty degrees aside, a little from above: the roof past the gable.
    const looks = [...slopes.flatMap((up) => [-0.4, 0, 0.4].map((aside) => [up, aside] as const)), [-0.2, -1.2], [-0.2, 1.2]] as const;
    for (const [up, aside] of looks) {
      const name = `${up} ${aside}`;
      // Up through the middle of the first one: as high as it is wide, nothing of the ball is missing.
      const column = Array.from({ length: 41 }, (_, i) => 1.5 + i * 0.03).filter((y) => glare([0.5 - 0.2 * aside, y], { aside, up }));
      expect(column.length * 0.03, name).toBeGreaterThan(0.32);
      expect(column.length * 0.03, name).toBeLessThan(0.44);
      expect(column[0]!, name).toBeGreaterThan(foot);
      expect(column.at(-1)! + up * lean, name).toBeLessThan(head);
      const runs = globe(6, column[column.length >> 1]!, { aside, up });
      expect(runs, name).toHaveLength(3);
      for (const [a, b] of runs) {
        expect(b - a, name).toBeGreaterThan(0.31);
        for (const rib of [0, 1, 2, 3, 4, 5, 6]) expect(a > rib + 0.05 || b < rib - 0.05, `${name} ${a} ${b}`).toBe(true);
      }
    }
    // Behind the middle of every other pane, 0.2 m in: from 22 degrees aside so much further along.
    const mids = (aside: number) => globe(6, 2.3, { aside, by: 0.02 }).map(([a, b]) => (a + b) / 2);
    mids(0).forEach((x, i) => expect(x).toBeCloseTo(1 / 2 + 2 * i, 1));
    mids(0.4).forEach((x, i) => expect(mids(0)[i]! - x).toBeCloseTo(0.08, 1.7));
    // A pane further in than they hang does not show them again; one just before them does.
    expect(globe(6, 2.3, { z0: 0.21 })).toEqual([]);
    expect(globe(6, 2.3, { z0: 0.19 })).toHaveLength(3);
    for (const wide of [2.4, 3, 3.4, 3.5, 4.6, 5.4, 5.7, 5.8, 6.2, 7.3, 8.1, 9]) {
      const runs = globe(wide, 2.3);
      expect(runs.length, `${wide}`).toBe(Math.max(1, Math.round(wide / 2.3)));
      for (const [a, b] of runs) {
        expect(a, `${wide}`).toBeGreaterThan(0.05);
        expect(wide - b, `${wide}`).toBeGreaterThan(0.05);
        expect(b - a, `${wide}`).toBeGreaterThan(0.31);
      }
    }
  });

  it("holds a greenhouse's glass in lead of 8 mm, for its ribs are the bars: black 5 mm from the pane's edge, light 4 cm from it", () => {
    const green: PaneCode = { ...HOME, room: "green", half: 0.5, high: 0.9, left: 0.6, right: 5.6, under: 1.7, behind: 0 };
    const at = (off: number) => luma(seen(green, [0.5 - off, 0.5], { eye: [0.5 - off, 0.5, 2] }));
    // The lead is all but black, the glass by it at least three times as light though its line lies on it.
    expect(at(0.005) / at(0.04)).toBeLessThan(0.05);
    expect(at(0.013) / at(0.005)).toBeGreaterThan(3);
    expect(at(0.04)).toBeGreaterThan(0.6);
  });

  it("gives every point of a greenhouse a colour, at twice a plant's height too, where its leaves have no length", () => {
    for (const high of [0.7, 0.9, 1.6]) for (const k of [0.5, 1, 2, 2.5]) {
      expect(glsl.call("leafy", [[0.1, high * k], high, 0.4, 0.002]).value, `${high} ${k}`).toSatisfy(Number.isFinite);
      if (k > 1) expect(glsl.call("leafy", [[0.1, high * k], high, 0.4, 0.002]).value).toBe(0);
    }
    expect(glsl.call("greenRoom", [[0.8, 1.72], [0, 0], [6, PANE_LOOK.roof], [0.5, 0.36, 0.2], 38, 0, 0.0028, 2, 1]).value).toSatisfy((c: number[]) => c.every(Number.isFinite));
  });

  it("puts a greenhouse's lamps out by day: balls of white glass no lighter than its light", () => {
    const at = (burn: number) => glsl.call("greenRoom", [[0.5, 2.15], [0, 0], [6, PANE_LOOK.roof], [0.5, 0.36, 0.2], 38, 0, 0.002, 6, burn]).value as number[];
    expect(luma(at(1))).toBeGreaterThan(0.9);
    expect(luma(at(0))).toBeLessThan(luma([0.5, 0.36, 0.2]));
    // The pane says so: at noon nothing in it is as white as its lamp at night.
    const green: PaneCode = { ...HOME, room: "green", half: 0.5, high: 0.9, left: 0.6, right: 5.6, under: 1.7, behind: 0 };
    const most = (night: number) => Math.max(...Array.from({ length: 120 }, (_, i) => seen(green, [-0.35 + (i % 12) * 0.06, 0.1 + Math.floor(i / 12) * 0.075], { eye: [0, 0.5, 5], night, light: [0.5, 0.36, 0.2] })[2]!));
    expect(most(1)).toBeGreaterThan(0.75);
    expect(most(0)).toBeLessThan(most(1) - 0.25);
    // Along a line through its lamp the ball stands out at night, and by day is as light as the glass round it.
    const line = (night: number) => Array.from({ length: 41 }, (_, i) => luma(seen(green, [-0.4 + i * 0.02, 0.45], { eye: [0, 0.5, 5], night, light: [0.5, 0.36, 0.2] })));
    // [the glass at the end of the line, the ball in its middle]
    const [night, noon] = [1, 0].map(line).map((l) => [l[0]!, l[20]!] as const);
    expect(night![1] - night![0]).toBeGreaterThan(0.6);
    expect(noon![1] - noon![0]).toBeLessThan(0.05);
  });

  it("reads as one hall: its ribs behind the glass's, a trough of green along the back at one height, two people in it", () => {
    const light = [1, 0.8, 0.5];
    const at = (x: number, y: number, wide = 6) => glsl.call("greenRoom", [[x, y], [0, 0], [wide, PANE_LOOK.roof], light, 38, 0, 0.002, 6, 1]).value as number[];
    // Ribs a metre apart, on the ribs between the panes, up to where the vault's glass is clear.
    const ribs = runsOf(6, (x) => luma(at(x, 1.2)) < 0.62 && at(x, 1.2)[0]! > at(x, 1.2)[1]! && luma(at(x, 1.2)) > 0.3);
    for (const x of [1, 3, 5]) expect(ribs.some(([a, b]) => a < x && b > x && b - a < 0.12), `${x}`).toBe(true);
    expect(luma(at(1, 3.2)) / luma(at(1.1, 3.2))).toBeGreaterThan(0.97);
    // The trough through every pane at one height: dark at 1.6 m, its lip lighter at 1.83, green over it, bare wall at 2.45.
    for (const x of [0.25, 1.9, 2.3, 3.3, 4.7, 5.7]) {
      expect(luma(at(x, 1.6)), `${x}`).toBeLessThan(0.3);
      expect(luma(at(x, 1.83)) / luma(at(x, 1.6)), `${x}`).toBeGreaterThan(1.8);
      expect(luma(at(x, 1.5)), `${x}`).toBeGreaterThan(0.5);
      expect(luma(at(x, 2.45)), `${x}`).toBeGreaterThan(0.5);
    }
    const green = Array.from({ length: 120 }, (_, i) => at(i * 0.05, 1.93)).filter((c) => c[1]! > c[0]!).length;
    expect(green).toBeGreaterThan(50);
    // Two people, one by the near bed a quarter along, one further in at seven tenths: their heads over the trough's dark.
    const who = runsOf(6, (x) => [1.3, 1.35, 1.4].some((y) => { const c = at(x, y); return c[0]! > c[1]! * 1.2 && luma(c) < 0.25; }), 0.02).filter(([a, b]) => b - a > 0.15).map(([a, b]) => (a + b) / 2);
    expect(who).toHaveLength(2);
    expect(Math.abs(who[0]! - 0.24 * 6)).toBeLessThan(0.25);
    expect(Math.abs(who[1]! - 0.7 * 6)).toBeLessThan(0.25);
    // How far in each stands: an eye half a metre aside for a metre in sees it so much aside.
    const seenAt = (aside: number) => runsOf(6, (x) => { const c = glsl.call("greenRoom", [[x, 1.35], [aside, 0], [6, PANE_LOOK.roof], light, 38, 0, 0.002, 6, 1]).value as number[]; return c[0]! > c[1]! * 1.2 && luma(c) < 0.25; }).filter(([a, b]) => b - a > 0.12).map(([a, b]) => (a + b) / 2);
    const [front, aside] = [seenAt(0), seenAt(0.2)];
    expect(front[0]! - aside[0]!).toBeCloseTo(0.25, 1);
    expect(front[1]! - aside[1]!).toBeCloseTo(0.54, 1);
  });

  it("lays a greenhouse's trough along its back alone: an end wall is bare, with no beam and no leaves down through its panes", () => {
    const light = [1, 0.8, 0.5];
    // Off to either end from a metre before it, at every height of the trough and of its leaves.
    for (const s of [-1, 1]) for (const slope of [0, 0.3]) {
      const wall = Array.from({ length: 40 }, (_, i) => glsl.call("greenRoom", [[s > 0 ? 5 : 1, 1.5 + (i % 5) * 0.2], [s * (0.35 + 0.05 * Math.floor(i / 5)), slope], [6, PANE_LOOK.roof], light, 38, 2.1, 0.002, 6, 1]).value as number[]);
      expect(Math.min(...wall.map(luma)), `${s} ${slope}`).toBeGreaterThan(0.38);
      expect(wall.filter((c) => c[1]! > c[0]! * 0.95), `${s} ${slope}`).toEqual([]);
      // Nor the vault's faint rib 2.1 m up, that ran down through them aslant: between two of its upright ribs the wall is one even shade.
      const up = (y: number) => luma(glsl.call("greenRoom", [[s > 0 ? 5 : 1, y - 1.5 * slope], [s / 1.5, slope], [6, PANE_LOOK.roof], light, 38, 2.1, 0.002, 6, 1]).value as number[]);
      expect(up(2.1) / ((up(2) + up(2.2)) / 2), `${s} ${slope}`).toBeCloseTo(1, 2);
    }
  });

  it("puts nothing before those who tend a greenhouse but its beds, wherever one looks from, and turns the second one to the first", () => {
    const light = [1, 0.8, 0.5];
    const seen2 = [0, 0];
    let green = 0;
    for (const k of [0, 1]) for (let a = -4; a <= 4; a++) for (const slope of [0, 0.4]) for (let i = 0; i < 7; i++) for (const y of [1.15, 1.45, 1.75]) {
      // Through the middle of the body and of the face, whichever way the ray goes in.
      const z = PANE_LOOK.gardeners[k ? 3 : 1];
      const at = [6 * PANE_LOOK.gardeners[k ? 2 : 0] + (i - 3) * 0.07 - a * 0.1 * z, y - slope * z];
      if ((glsl.call("gardener", [at, [a * 0.1, slope], 6, k, 0.002, 6]).value as number[])[0]! < 0.99) continue;
      seen2[k]!++;
      const c = glsl.call("greenRoom", [at, [a * 0.1, slope], [6, PANE_LOOK.roof], light, 38, 0, 0.002, 6, 1]).value as number[];
      if (c[1]! > c[0]!) green++;
    }
    expect(Math.min(...seen2)).toBeGreaterThan(100);
    expect(green).toBe(0);
    // The second one bends over the bed with an arm out to the left, towards the first.
    const arm = (s: number) => Math.max(...Array.from({ length: 20 }, (_, i) => i * 0.03).filter((d) => [1.25, 1.3, 1.35].some((y) => (glsl.call("gardener", [[4.2 + s * d, y], [0, 0], 6, 1, 0.002, 6]).value as number[])[0]! > 0.5)));
    expect(arm(-1)).toBeGreaterThan(0.42);
    expect(arm(1)).toBeLessThan(0.36);
  });

  it("hangs a hall's lamps whole as well, its last one no nearer to an end wall than half a step", () => {
    for (const wide of [3, 3.9, 4.3, 5, 6.1, 7.4, 9]) {
      // Just over a shade's rim: a metre ninety in, three metres up or over half a metre under a lower ceiling.
      const row = (y: number) => runsOf(wide, (x) => (glsl.call("paneRoom", [[x, y], [0, 0], [wide, 3.6], [1, 0, 2, 2.4], [0.5, 0.36, 0.2], PANE_ROOM.bar, 5, 0, 0.002, 6, 1]).value as number[])[2]! > 0.8);
      const lamps = row(2.95).filter(([a, b]) => b - a > 0.4);
      const step = wide / Math.max(1, Math.round(wide / 1.65));
      expect(lamps, `${wide}`).toHaveLength(Math.round(wide / step));
      lamps.forEach(([a, b], i) => {
        expect((a + b) / 2, `${wide}`).toBeCloseTo((i + 0.5) * step, 1);
        expect(b - a, `${wide}`).toBeCloseTo(lamps[0]![1] - lamps[0]![0], 1);
      });
      expect(step).toBeGreaterThan(1.3);
      expect(step).toBeLessThan(2.3);
    }
  });

  it("puts each kind of room behind its own panes: a capsule's is the capsule, through the pane as well", () => {
    const [from, s, size, light] = [[0.7, 0.9], [0.1, 0.05], [1.8, 1.7], [0.9, 0.7, 0.4]];
    const pane = [0.2, 0.1, 1.6, 1.6];
    const room = (kind: number, y: number) => glsl.call("paneRoom", [[0.7, y], s!, size!, pane, light!, kind, 38, 0, 0.002, 6, 1]).value as number[];
    const own: Record<string, (y: number) => number[]> = {
      home: (y) => glsl.call("homeRoom", [[0.7, y], s!, size!, pane, light!, 38, 0.002, 6]).value as number[],
      capsule: (y) => glsl.call("capsuleRoom", [[0.7, y], s!, size!, light!, 38, 0.002, 6]).value as number[],
      green: (y) => glsl.call("greenRoom", [[0.7, y], s!, size!, light!, 38, 0, 0.002, 6, 1]).value as number[],
    };
    expect(from).toHaveLength(2);
    for (const kind of ["home", "capsule", "green"] as const) for (const y of [0.2, 0.5, 0.9, 1.3, 1.6]) expect(room(PANE_ROOM[kind], y), `${kind} ${y}`).toEqual(own[kind]!(y));
    // Through a capsule's pane, from straight before it: that very room behind a thin even reflection.
    const code: PaneCode = { ...HOME, shape: "round", room: "capsule", half: 0.8, high: 1.6, seed: 5, left: 1, right: 1, under: 0.32 };
    const gaps = Array.from({ length: 49 }, (_, i) => [-0.36 + (i % 7) * 0.12, 0.45 + Math.floor(i / 7) * 0.11] as const).map(([x, y]) => {
      const c = seen(code, [x, y], { eye: [x, y, 4] });
      const r = glsl.call("capsuleRoom", [[x + 1, y + 0.32], [0, 0], [2, 1.6 + 0.32 + 0.32], [...LAMP], 38, 0.0056, 4]).value as number[];
      return Math.max(...c.map((v, k) => v - r[k]!));
    });
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.02);
  });

  it("casts the lintel's shadow on a dark pane, a little under half of what it mirrors, and none on a lit one", () => {
    const pane = (under: number, lit: number) => luma(glsl.call("glazed", [[0.4, 0.3, 0.2], [0.2, 0.25, 0.4], 0.2, under, lit, 0]).value as number[]);
    expect(pane(1, 0) / pane(0, 0)).toBeCloseTo(0.55, 9);
    expect(pane(1, 1)).toBeCloseTo(pane(0, 1), 9);
  });

  it("lies flat in its wall from afar: no reveal shows past the rooms' own distance, and all of it does nearby", () => {
    // Seen at a slant, a hand in from the surround on either side: near, one of them is the reveal and the other the glass.
    const code: PaneCode = { ...HOME, half: 2.5, high: 3, room: "shaft", lit: false, left: 3, right: 3 };
    const sides = (d: number) => far(seen(code, [-2.33, 1.5], { eye: [-2.33 + d, 1.5, d] }), seen(code, [2.33, 1.5], { eye: [2.33 + d, 1.5, d] }));
    expect(sides(4)).toBeGreaterThan(0.03);
    expect(sides(ROOM_LOOK.far)).toBeLessThan(0.002);
  });

  it("keeps the sky's glint off two panes of three and halves it on the third", () => {
    const mirror = (glint: number) => Array.from({ length: 60 }, (_, i) => luma(glsl.call("paneSky", [[i * 0.05, 0.3], [0, 0.6, 0.8], 5, 0.002, 0, glint], { fogColor }).value as number[]));
    const spread = (l: number[]) => Math.max(...l) / Math.min(...l) - 1;
    expect(spread(mirror(0))).toBeCloseTo(0, 6);
    expect(spread(mirror(0.5))).toBeCloseTo(spread(mirror(1)) / 2, 2);
    // A dark pane from above, mirrors the sky alone: its glint, or none of it.
    const streaked = Array.from({ length: 32 }, (_, seed) => {
      const grid = Array.from({ length: 80 }, (_, i) => [0.15 + (i % 8) * 0.06, 0.2 + Math.floor(i / 8) * 0.1] as const).map((q) => luma(seen({ ...HOME, lit: false, seed, room: "shaft" }, q, { eye: [q[0], q[1] - 4, 5] })));
      return Math.max(...Array.from({ length: 10 }, (_, k) => grid.slice(k * 8, k * 8 + 8)).map((row) => Math.max(...row) / Math.min(...row)));
    });
    expect(Math.max(...streaked)).toBeGreaterThan(1.15);
    expect(Math.max(...streaked)).toBeLessThan(1.35);
    const share = streaked.filter((s) => s > 1.06).length / 32;
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.5);
  });

  it("gives a superstructure a light of its own at night: its front the most, a side less, an underside the least, and none by day", () => {
    const flags = ["FACADE", "UV1", "UV2", "VERTEXCOLOR", "DRESS_FLAGS", PANES];
    const paint = [0.4, 0.3, 0.35];
    const dark = { ambientColor: [0, 0, 0], sunColor: [0, 0, 0], rimStrength: 0, vUV: [2.2, 17.8], vUV2: [0, 0.3], cameraPosition: [0, 1, 5] };
    const of = (alpha: number, more = {}) => toonPixel({ defines: flags, with: { ...dark, vColor: [...paint, alpha], ...more } });
    const front = of(SUPER_MARK);
    // As light as three eighths of its paint, its colour seven tenths stronger: the night over it is grey.
    const strong = (c: readonly number[]) => c.map((x) => luma(c) + (x - luma(c)) * 1.7);
    strong(paint).forEach((c, i) => expect(front[i]!).toBeCloseTo(c * 0.36, 3));
    expect(luma(front)).toBeCloseTo(luma(paint) * 0.36, 3);
    // The street's own light over it wins where it is stronger, it does not add up.
    expect(luma(of(SUPER_MARK, { ambientColor: [2, 2, 2] }))).toBeCloseTo(luma(of(1, { ambientColor: [2, 2, 2] })), 6);
    const [side, top, under] = [[1, 0, 0], [0, 1, 0], [0, -1, 0]].map((vNormal) => luma(of(SUPER_MARK, { vNormal })) / luma(front)) as [number, number, number];
    expect([side, top, under].map((x) => +x.toFixed(2))).toEqual([0.74, 0.85, 0.4]);
    expect(luma(of(1))).toBeLessThan(0.03);
    expect(luma(of(SUPER_MARK, { selfLit: 0.5 }))).toBeLessThan(0.03);
    // The mark is between the dressing's glass and its plain paint, whatever the card's interpolation loses.
    for (const a of [-0.03, 0.03]) expect(of(SUPER_MARK + a)).toEqual(front);
    expect([SUPER_MARK - 0.05 > 0.75, SUPER_MARK + 0.05 < DRESS_FLAG.solid]).toEqual([true, true]);
    // The steel round a pane has it as well.
    const { meta, alpha } = paneMeta(HOME);
    expect(luma(toonPixel({ defines: flags, with: { ...dark, vUV: [0.75, 0.9], vUV2: [...meta], vColor: [...LAMP, alpha] } }))).toBeCloseTo(luma(strong([0.33, 0.36, 0.43]).map((c, k) => c * [1.12, 0.96, 1.22][k]!)) * 0.36 * 1.8, 2);
  });

  it("is no landmark to the dusk, whose number is under its own: what is round it keeps no light of the day's look", () => {
    const flags = ["FACADE", "UV1", "UV2", "VERTEXCOLOR", "DRESS_FLAGS", "DUSK", PANES];
    const { meta, alpha } = paneMeta({ ...HOME, lit: false });
    const strong = { ambientColor: [1.6, 1.6, 1.6], duskNow: [1, 0, 0, 0], vUV: [0.75, 0.9], vUV2: [...meta], vColor: [...LAMP, alpha], rimStrength: 0 };
    const round = luma(toonPixel({ defines: flags, with: strong }));
    const text = preprocess(TOON_FRAGMENT, flags);
    expect(text.indexOf("if (isPane(vUV2)) kept = 0.0;")).toBeGreaterThan(text.indexOf("float kept = duskMonument(vUV2);"));
    // A wall of the same steel that is a landmark's keeps its light: brighter than the pane's surround by far, for all its band.
    expect(glsl.call("isPane", [[...meta]]).value).toBe(true);
    expect(round).toBeLessThan(luma(PANE_LOOK.steel) * 1.4 * 1.8 * 1.05);
  });

  it("stands high over the street whatever its own height says: its surround takes no more of the street's lamps by its foot than by its head", () => {
    const { meta, alpha } = paneMeta({ ...HOME, high: 9 });
    const at = (y: number) => luma(toonPixel({ defines: ["FACADE", "UV1", "UV2", "VERTEXCOLOR", "DRESS_FLAGS", "DUSK", PANES], with: { duskNow: [1, 0, 0, 0], ambientColor: [1.5, 1.5, 1.5], vUV: [0.75, y], vUV2: [...meta], vColor: [...LAMP, alpha], rimStrength: 0 } }));
    expect(at(0.5)).toBeCloseTo(at(8), 6);
  });

  it("looks along its wall whatever way the wall leans: the room behind a vault's pane is as wide as behind an upright one", () => {
    // Straight at a pane of a wall that leans back, half a metre to the right of its middle: the ray goes in along the normal.
    const { meta, alpha } = paneMeta({ ...HOME, half: 1.6, left: 1.8, right: 1.8 });
    const flags = ["FACADE", "UV1", "UV2", "VERTEXCOLOR", "DRESS_FLAGS", PANES];
    const lean = (tilt: number, x: number) => {
      const n = [0, Math.sin(tilt), Math.cos(tilt)];
      const eye = [3, 1 + n[1]! * 5, n[2]! * 5];
      // Along the wall five metres before it, three to the right: the reveal on the left is 0.16 × 3 / 5 deep in sight, however the wall leans.
      return luma(toonPixel({ defines: flags, with: { vNormal: n, vWorldPos: [x, 1, 0], cameraPosition: [x + eye[0]!, eye[1]!, eye[2]!], vUV: [x, 0.85], vUV2: [...meta], vColor: [...LAMP, alpha], rimStrength: 0, dxWorld: [1, 0, 0] } }));
    };
    const depth = (tilt: number) => {
      const row = Array.from({ length: 60 }, (_, i) => lean(tilt, -1.499 + i * 0.004));
      // To the end of the glass's frame.
      return row.map((l) => l < 0.15).lastIndexOf(true) * 0.004;
    };
    expect(depth(0)).toBeGreaterThan(0.1);
    expect(depth(1.1)).toBeCloseTo(depth(0), 2);
  });

  it("plates the walls: seams a metre and fifteen apart, whole tones and rust between them, and an even wall from afar", () => {
    const [wide, high, seam] = SUPER_SKIN.plate;
    const paint = [0.24, 0.27, 0.4];
    const k = (x: number, y: number, dist = 2, top = 31): number => luma(glsl.call("superSkin", [paint, [x, y], [plateMark(top), 0.3], dist, 1]).value as number[]) / luma(paint);
    const y = high * 10 + 0.8;
    for (const n of [2, 5, 9]) {
      expect(k(n * wide, y)).toBeLessThan(0.75 * k(n * wide + seam * 2.2, y));
      // The next row is laid half a plate off.
      expect(k((n + 0.5) * wide, y + high)).toBeLessThan(0.75 * k((n + 0.5) * wide + seam * 2.2, y + high));
    }
    const afar = Array.from({ length: 60 }, (_, i) => k(i * 0.071, y, 700));
    expect(Math.max(...afar) - Math.min(...afar)).toBeLessThan(0.05);
    // What is marked as no wall of plates is as it was.
    expect(glsl.call("superSkin", [paint, [2, y], [0, 0.3], 2, 1]).value).toEqual(paint);
  });

  it("goes through the program: a pane shows its room, a wall's plates its seams, and today's lit face stays as it is", () => {
    const { meta, alpha } = paneMeta(HOME);
    const pane = { vUV: inside(HOME), vUV2: [...meta], vColor: [...LAMP, alpha], vWorldPos: [0, 1, 0], cameraPosition: [0, 1, 5] };
    const flags = ["FACADE", "UV1", "UV2", "VERTEXCOLOR", "DRESS_FLAGS"];
    expect(luma(toonPixel({ defines: [...flags, PANES], with: pane }))).toBeGreaterThan(0.25);
    for (const more of [[ROOMS], ["DUSK"], ["DUSK", ROOMS]]) expect(far(toonPixel({ defines: [...flags, ...more, PANES], with: { ...pane, duskNow: [1, 0, 0, 0] } }), toonPixel({ defines: [...flags, PANES], with: pane })), more.join()).toBeLessThan(0.05);
    const wall = (x: number, defines: string[]) => luma(toonPixel({ defines, with: { vUV: [x, 17.8], vUV2: [plateMark(), 0.3], vColor: [0.5, 0.5, 0.5, SUPER_MARK] } }));
    const wide = SUPER_SKIN.plate[0];
    expect(wall(3 * wide, [...flags, PANES])).toBeLessThan(wall(3.4 * wide, [...flags, PANES]) * 0.75);
    expect(wall(3 * wide, flags)).toBeCloseTo(wall(3.4 * wide, flags), 6);
    // What is lit and no pane, a neon's line or a lamp, is painted as without the panes.
    const lit = { vUV: [2, 14], vUV2: [0, 0.3], vColor: [0.4, 0.8, 0.9, 0] };
    expect(toonPixel({ defines: [...flags, PANES], with: lit })).toEqual(toonPixel({ defines: flags, with: lit }));
  });
});
