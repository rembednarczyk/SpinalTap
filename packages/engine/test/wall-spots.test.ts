import { describe, expect, it } from "vitest";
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
/** A window of the shader's styles, in shares of its bay and its storey: half its width, its foot and its head (`wallWear`). */
const PANE: Readonly<Record<number, readonly [number, number, number]>> = { 1: [0.2, 0.24, 0.8], 2: [0.4, 0.25, 0.84], 3: [0.22, 0.2, 0.86] };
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

  it("goes from plaster to brick over a pixel and a fifth, not at a step", () => {
    const bare = (d: number, px: number) => at(d, { px }).bare;
    for (const px of [0.015, 0.03]) {
      expect(bare(-0.25 * px, px), `${px} out`).toBeGreaterThan(0.15);
      expect(bare(0.25 * px, px), `${px} in`).toBeLessThan(0.85);
      expect([bare(-0.65 * px, px), bare(0.65 * px, px)], String(px)).toEqual([0, 1]);
    }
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

  it("keeps 12 cm off a field of the net, on a phone too, and 4 off a frame, on a phone 19", () => {
    // The place under the sill at the other end, at its most ragged, by a field whose edge is at 6.486.
    const field = (x: number, lite = false) => wall({ q: [x, 10.42], pipe: 1, code: { state: 0.5, rows: 4 }, lite, drawn: { coarse: 1, fine: 1 } }).bare > 0.5;
    for (const lite of [false, true]) expect([field(6.59, lite), field(6.62, lite)], String(lite)).toEqual([false, true]);
    // Under the sill at 10.47, at its most ragged.
    const sill = (y: number, lite = false) => wall({ q: [7, y], pipe: 1, code: { state: 0.5 }, lite, drawn: { coarse: 1, fine: 1 } }).bare > 0.5;
    expect([sill(10.42), sill(10.44), sill(10.27, true), sill(10.29, true)]).toEqual([true, false, true, false]);
  });

  it("ends 4 mm over the ledge at the least, however ragged", () => {
    // A house of one storey with a low sill: the place under it goes down past the ledge, which is 31 cm over the ground floor.
    const low = (over: number, ragged: number) => inside([6.92, 0.31 + over], { floors: 1, sill: 0.62 }, 0.5, ragged) > 0;
    expect([low(-0.004, 0.5), low(0.004, 0.5)]).toEqual([false, true]);
    // Two fifths of the edge's noise move that line: 4 cm up at 0.25 of it, as much down at 0.75.
    expect([low(0.038, 0.25), low(0.046, 0.25), low(-0.046, 0.75), low(-0.038, 0.75)]).toEqual([false, true, false, true]);
  });
});

describe("the places on the wall itself", () => {
  /** Houses whose windows, storeys, pipes and seeds are not alike. */
  const HOUSES: readonly { state: number; style: number; pipe: 0 | 1 | 2; seed: number; floors: number }[] = [
    { state: 0.75, style: 1, pipe: 1, seed: 102, floors: 3 }, { state: 0.75, style: 3, pipe: 2, seed: 102, floors: 2 }, { state: 0.75, style: 2, pipe: 0, seed: 103, floors: 1 },
    { state: 0.5, style: 1, pipe: 2, seed: 102, floors: 3 }, { state: 0.5, style: 3, pipe: 0, seed: 103, floors: 2 }, { state: 0.5, style: 2, pipe: 0, seed: 102, floors: 1 },
  ];
  /** Every edge of a place met on the way up a house, a column each 21 cm: `see` is called at it, y over the ground floor. */
  const edges = (h: (typeof HOUSES)[number], see: (x: number, y: number, spot: (y: number) => number) => void): void => {
    const [half, foot, head] = PANE[h.style]!;
    for (let x = 0.05; x < 9; x += 0.21) {
      const spot = (y: number) => wear("wearSpots", [[x, 3.75 + y], 0.5, h.state, 3, 3, 3.75, 3, h.floors, h.pipe, h.seed, (0.5 - half) * 3, foot * 3, head * 3]).value as number;
      const beside = Math.abs((x / 3) % 1 - 0.5) > half + 0.03;
      let was = spot(0.2);
      for (let y = 0.3; y < 3 * h.floors + 0.2; y += 0.1) {
        const now = spot(y);
        if (was > 0 !== now > 0) {
          let [a, b] = [y - 0.1, y];
          for (let i = 0; i < 8; i++) [a, b] = spot((a + b) / 2) > 0 === was > 0 ? [(a + b) / 2, b] : [a, (a + b) / 2];
          // Off the frames, whose own margin is another test's: 5 cm, and the hood over a window.
          const up = (a / 3) % 1;
          if (beside || (up < foot - 0.04 && up > 0.04)) see(x, a, spot);
        }
        was = now;
      }
    }
  };
  const at = (h: (typeof HOUSES)[number], x: number, y: number, lite = false) => wall({ q: [x, 3.75 + y], style: h.style, pipe: h.pipe, seed: (h.seed + 0.5) / 256, code: { state: h.state, floors: h.floors }, lite });

  it("are where they are by its own windows, storeys, pipe and seed", () => {
    for (const h of HOUSES) {
      let n = 0;
      edges(h, (x, y, spot) => {
        for (const v of [y - 0.02, y + 0.02]) {
          if (Math.abs(spot(v)) < 0.002) continue;
          expect(at(h, x, v).bare > 0.5, `${JSON.stringify(h)} ${x.toFixed(2)}, ${v.toFixed(3)}`).toBe(spot(v) > 0);
          n++;
        }
      });
      expect(n, JSON.stringify(h)).toBeGreaterThan(10);
    }
  });

  it("have 4.5 cm of shade on their brick under the plaster's upper edge, all along it, and none lower", () => {
    for (const h of HOUSES) {
      let n = 0;
      edges(h, (x, y, spot) => {
        // The upper edges: brick under it, whole plaster over it. A phone's brick has no shade.
        if (!(spot(y - 0.08) > 0.002 && spot(y - 0.03) > 0.002 && spot(y + 0.015) < -0.002)) return;
        const shade = (v: number) => { const [full, lite] = [at(h, x, v), at(h, x, v, true)]; return lite.bare > 0.99 ? full.paint[0]! / lite.paint[0]! : null; };
        const [near, off] = [shade(y - 0.03), shade(y - 0.08)];
        if (near === null || off === null) return;
        expect([near, off].map((k) => Number(k.toFixed(2))), `${JSON.stringify(h)} ${x.toFixed(2)}, ${y.toFixed(3)}`).toEqual([0.55, 1]);
        n++;
      });
      expect(n, JSON.stringify(h)).toBeGreaterThan(0);
    }
  });

  it("are no wall for the hues of the night, their plaster's edge is", () => {
    expect(wall({ q: [0.6, 4.67], pipe: 1, code: { state: 0.5 } }).out["wearWall"]).toBe(0);
    expect(wall({ q: [0.6, 4.67 + 0.45], pipe: 1, code: { state: 0.5 } }).out["wearWall"]).toBe(1);
  });
});
