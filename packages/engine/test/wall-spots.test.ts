import { describe, expect, it } from "vitest";
import { WORN_SPOTS } from "../src/npr/worn-mark";
import { type WallAt, wall, wear } from "./worn-wall";

/** The broad places without plaster of the houses that are to be read from the street, and the edge of every place on a kept wall (ADR-0143 P3a-3, `npr/wall-spots.ts`). */

type Pair = readonly [number, number];
type At = { bays: number; bay: number; ground: number; storey: number; floors: number; pipe: number; seed: number; sill: number; head: number };
const A: At = { bays: 3, bay: 3, ground: 3.75, storey: 3, floors: 3, pipe: 1, seed: 102, sill: 0.72, head: 2.4 };
/** How far inside a place a point is (m), its y over the ground floor. */
const inside = ([x, y]: Pair, o: Partial<At> = {}, state = 0.75, ragged = 0.5): number => {
  const a = { ...A, ...o };
  return wear("wearSpots", [[x, a.ground + y], ragged, state, a.bays, a.bay, a.ground, a.storey, a.floors, a.pipe, a.seed, 0.9, a.sill, a.head]).value as number;
};
/** A broad place: its middle, its halves, how far it leans. */
interface Broad { readonly mid: Pair; readonly half: Pair; readonly lean: number }
/** A point of it in its own halves; one that leans back is the mirror of the rest. */
const of = ({ mid, half, lean }: Broad, [x, y]: Pair): Pair => [mid[0] + lean * y * half[1] + (lean < 0 ? -x : x) * half[0], mid[1] + y * half[1]];
/** Where its edge is the oval's own, by no bay and no flake. */
const EDGE: readonly Pair[] = [[1, 0], [0.989, -0.15], [-0.989, -0.15], [0.31, -0.951], [-0.3, 0.954], [-0.7, 0.714]];
const expectEdge = (b: Broad, o: Partial<At> = {}, edge = EDGE, name = ""): void => {
  for (const [x, y] of edge) {
    expect(inside(of(b, [0.96 * x, 0.96 * y]), o), `${name} in ${x}, ${y}`).toBeGreaterThan(0);
    expect(inside(of(b, [1.04 * x, 1.04 * y]), o), `${name} out ${x}, ${y}`).toBeLessThan(0);
  }
};

const SIDE: Broad = { mid: [0.46, 1.45], half: [0.31, 0.75], lean: 0.12 };

describe("the broad places of a bare house", () => {
  it("are one by the pipe, one on the first pier between the upper storeys, one on the second a storey lower", () => {
    expectEdge(SIDE, {}, EDGE, "side");
    // Between the frames: from 20 cm over a window's head to 19 under the next one's sill.
    expectEdge({ mid: [3.1, (5.6 + 6.53) / 2], half: [0.78, (6.53 - 5.6) / 2], lean: 0.55 }, {}, EDGE, "high");
    expectEdge({ mid: [5.75, (2.6 + 3.53) / 2], half: [0.42, (3.53 - 2.6) / 2], lean: -0.8 }, {}, EDGE, "low");
    // On a house of two storeys the same, a storey down.
    expect([inside([3.1, 3.065], { floors: 2 }) > 0, inside([3.1, 6.065], { floors: 2 }) > 0]).toEqual([true, false]);
  });

  it("on a house of one storey are under the cornice and over the ledge, the one by the pipe along it", () => {
    const one = { floors: 1, sill: 1.2 };
    expectEdge({ mid: [3.1, (2.6 + 3.03) / 2], half: [0.78, (3.03 - 2.6) / 2], lean: 0.55 }, one, EDGE, "high");
    const foot = { y: (0.31 + 1.01) / 2, half: (1.01 - 0.31) / 2 };
    expectEdge({ mid: [5.75, foot.y], half: [0.42, foot.half], lean: -0.8 }, one, [[1, 0], [0.989, -0.15], [-0.989, -0.15], [-0.3, 0.954]], "low");
    expectEdge({ mid: [1, foot.y - 0.3 * foot.half], half: [0.8, 1.5 * foot.half], lean: 0.5 }, one, [[1, 0], [0.989, -0.15], [-0.3, 0.954], [0.848, 0.53]], "run");
    expect(inside([1.6, 0.555], { ...one, floors: 2 })).toBeLessThan(0);
    // None is lower than the ledge.
    expect([inside([1, 0.3], one), inside([1, 0.32], one)].map((d) => d > 0)).toEqual([false, true]);
  });

  it("begin 20 cm in from a pipe and at the corner without one, at the end the pipe or the house's seed says", () => {
    const middle = (o: Partial<At>, x: number) => inside([x, 1.45], o);
    const deep = middle({}, 0.46);
    expect(deep).toBeGreaterThan(0.1);
    for (const [o, x] of [[{ pipe: 2 }, 8.54], [{ pipe: 0 }, 0.26], [{ pipe: 0, seed: 103 }, 8.74]] as const) expect(middle(o, x)).toBeCloseTo(deep, 6);
  });

  it("are left out where the frames leave less than 25 cm of wall", () => {
    // The band is the storey and the sill less the head and 39 cm; its middle.
    const high = (band: number) => inside([3.1, 5.6 + 0.93 - band / 2], { head: 2.4 + 0.93 - band }) > 0;
    const low = (band: number) => inside([5.75, 2.6 + 0.93 - band / 2], { head: 2.4 + 0.93 - band }) > 0;
    expect([high(0.24), high(0.26), low(0.24), low(0.26)]).toEqual([false, true, false, true]);
    const run = (band: number) => inside([1, 0.31 + 0.35 * band], { floors: 1, sill: 0.5 + band }) > 0;
    expect([run(0.24), run(0.26)]).toEqual([false, true]);
  });

  it("have three bays bitten out of their edge and three flakes off beside it", () => {
    for (const p of [[0.4, 0.9], [-0.5, -0.8], [-0.9, 0.3]] as const) expect(inside(of(SIDE, p)), `bay ${p.join()}`).toBeLessThan(0);
    for (const [[x, y], dx] of [[[1, 0.55], 0.09], [[-0.95, 0.75], -0.05], [[1, -0.6], 0.05]] as const) {
      const [u, v] = of(SIDE, [x, y]);
      expect(inside([u + dx, v]), `flake ${x}`).toBeGreaterThan(0.03);
    }
  });

  it("have an edge by its real distance, at an end as at a side, ragged by 21 cm at the most", () => {
    const up = inside([0.46 - 0.12 * 0.73, 1.45 - 0.73]);
    expect(up).toBeCloseTo(0.02, 2);
    expect(up).toBeGreaterThan(0.0175);
    expect(inside(SIDE.mid, {}, 0.75, 1) - inside(SIDE.mid)).toBeCloseTo(0.21, 6);
  });

  it("are a bare house's alone: from 0.7 of the vision's state on", () => {
    const [mine, theirs] = [[3.1, 6.065], [0.62, 8.5]] as const;
    expect([inside(mine, {}, 0.69) > 0, inside(theirs, {}, 0.69) > 0]).toEqual([false, true]);
    expect([inside(mine, {}, 0.71) > 0, inside(theirs, {}, 0.71) > 0]).toEqual([true, false]);
  });
});

describe("the edge of a place on a kept wall", () => {
  /** The place by the pipe of a house half worn: 0.6 m along, 0.92 over the ledge, 42 cm high each way; `d` metres inside it as it measures, over its lesser half. */
  const at = (d: number, o: Partial<WallAt> = {}) => wall({ q: [0.6, 3.75 + 0.92 + 0.42 * (1 - d / 0.3)], pipe: 1, code: { state: 0.5 }, ...o });

  it("is a pale line 2 cm wide, 1.6 as light as the wall", () => {
    const k = (d: number) => at(d).k[0]! / 1.55;
    expect([k(-0.005), k(-0.0195)].map((x) => Number(x.toFixed(2)))).toEqual([1.6, 1.6]);
    expect(k(-0.0285)).toBeCloseTo(1, 3);
    // No thinner than nine tenths of a pixel.
    expect(at(-0.034, { px: 0.04 }).k[0]! / at(-0.06, { px: 0.04 }).k[0]!).toBeCloseTo(1.6, 2);
  });

  it("wanders by three noises: half of it by that of 67 cm, a quarter by that of 19 and by that of 6", () => {
    // How high over its middle it ends, by a noise at its most.
    const top = (drawn: WallAt["drawn"]) => {
      let [lo, hi] = [0.3, 0.9];
      for (let i = 0; i < 12; i++) {
        const y = (lo + hi) / 2;
        if (wall({ q: [0.6, 4.67 + y], pipe: 1, code: { state: 0.5 }, drawn: drawn ?? {} }).bare > 0.5) lo = y;
        else hi = y;
      }
      return lo;
    };
    const by = (rag: number) => 0.42 * (1 + (0.42 * rag) / 0.3);
    // The greater tile of 2.7 m is read about 16, that of 0.9 about 20.
    expect(top({})).toBeCloseTo(by(0), 2);
    expect(top((_, v) => (v < 18 ? { coarse: 1 } : {}))).toBeCloseTo(by(0.25), 2);
    expect(top((_, v) => (v < 18 ? { fine: 1 } : {}))).toBeCloseTo(by(0.125), 2);
    expect(top((_, v) => (v >= 18 ? { fine: 1 } : {}))).toBeCloseTo(by(0.125), 2);
  });

  it("keeps 12 cm off a field of the net and 4 off a frame, on a phone 19", () => {
    // The place under the sill at the other end, at its most ragged, by a field whose edge is at 6.486.
    const field = (x: number) => wall({ q: [x, 10.42], pipe: 1, code: { state: 0.5, rows: 4 }, drawn: { coarse: 1, fine: 1 } }).bare > 0.5;
    expect([field(6.59), field(6.62)]).toEqual([false, true]);
    // Under the sill at 10.47, at its most ragged.
    const sill = (y: number, lite = false) => wall({ q: [7, y], pipe: 1, code: { state: 0.5 }, lite, drawn: { coarse: 1, fine: 1 } }).bare > 0.5;
    expect([sill(10.42), sill(10.44), sill(10.27, true), sill(10.29, true)]).toEqual([true, false, true, false]);
  });
});

describe("what a kept wall reads", () => {
  const looks = (q: Pair, o: Partial<WallAt> = {}): number => wall({ q, pipe: 1, code: { state: 0.5 }, ...o }).looks.length;

  it("is only what is seen: the coat and what gathers it on the open wall, two noises on the blocks, all of it by a place without plaster", () => {
    for (const lite of [false, true]) {
      expect(looks([3, 7], { lite }), "open").toBe(3);
      expect(looks([3, 1], { lite }), "blocks").toBe(2);
      expect(looks([3, 3.2], { lite }), "blocks over the damp").toBe(1);
      expect(looks([3, 7], { lite, px: 0.076 }), "afar").toBe(0);
      expect(looks([3, 7], { lite, px: 0.074 }), "less far").toBe(3);
      expect(looks([3, 5.31], { lite, code: { state: 0.5, rows: 1 }, px: 0.003 }), "a field").toBe(lite ? 2 : 4);
      expect(looks([3, 5.31], { lite, code: { state: 0.5, rows: 1 }, px: 0.11 }), "a field from afar").toBe(0);
    }
    // Beside a field the coat is as anywhere.
    expect(looks([3.7, 5.31], { code: { state: 0.5, rows: 1 } })).toBe(3);
    expect(looks([0.6, 4.67])).toBeGreaterThan(5);
  });

  it("goes 51 cm out from a place, as far as its cracks do where it is most ragged, and up to 2.71 m for the damp", () => {
    // Straight down the wall past the place by the pipe: 0.3 of the way it measures to 0.42 of it.
    const off = (d: number) => looks([0.6, 4.67 + 0.42 * (1 + d / 0.3)]);
    expect([off(0.5), off(0.525)]).toEqual([6, 3]);
    expect([looks([3, 2.7]), looks([3, 2.72])]).toEqual([2, 1]);
    expect(WORN_SPOTS.rag / 2 + 0.3).toBeCloseTo(0.51, 9);
  });

  it("leaves the rest of the city alone under the neons: a wall without a mark comes out as it went in", () => {
    const lit = (globals: Record<string, number>) => wear("wearLit", [[0.4, 0.3, 0.2], [0.5, 0.5, 0.5], 1], { neon: true, globals: { wearTone: [0.5, 0.5, 0.5] as never, ...globals } }).value as number[];
    // A trim has a tone of its own and nothing else.
    expect(lit({})).toEqual([0.2, 0.15, 0.1]);
    expect(lit({ wearWall: 1 })[2]! / lit({ wearWall: 1 })[0]!).toBeLessThan(0.4);
  });
});
