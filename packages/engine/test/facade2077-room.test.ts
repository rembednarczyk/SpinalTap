import { describe, expect, it } from "vitest";
import { WINDOW_RECT } from "../src/renderer/mapcity/door-slots";
import { isFront } from "../src/renderer/mapcity/facade2077/assigned";
import { frontColors } from "../src/renderer/mapcity/facade2077/family";
import { fieldsOn } from "../src/renderer/mapcity/facade2077/fields";
import { type Block, Front } from "../src/renderer/mapcity/facade2077/front";
import { inserts } from "../src/renderer/mapcity/facade2077/inserts";
import { type Held, Taken } from "../src/renderer/mapcity/facade2077/taken";
import { hood } from "../src/renderer/mapcity/facade2077/parts";
import { LEDGE } from "../src/renderer/mapcity/facade2077/trim";
import { type WallGrid, wallGrid } from "../src/renderer/mapcity/facade2077/window-grid";
import { MeshSink } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";

/** How the electronics of a front of 2077 look for their room (ADR-0143 P3a-3): on a wall with nothing on it but what the test hangs there. */

type Grid = NonNullable<ReturnType<typeof wallGrid>>;
const house = (id: string) => {
  const { d, f } = clinicCell().fronts.find((c) => c.d.id === id)!;
  const w = f.walls.filter((x) => isFront(f, x)).reduce((a, b) => (b.length > a.length ? b : a));
  return { d, f, w, g: wallGrid(f, w)! };
};
/** Something 20 cm deep on the wall, unless it hangs farther out. */
const held = (u0: number, u1: number, y0: number, y1: number, o: Partial<Held> = {}): Held => ({ what: "board", u0, u1, y0, y1, from: 0, to: 0.2, ...o });
const planned = (id: string, there: readonly Held[] = [], grid: (g: Grid) => WallGrid = (g) => g): { of: (part: string) => Block | undefined } => {
  const { d, f, w, g } = house(id);
  const fr = new Front(new MeshSink(), f, w, new Taken([...there]));
  inserts(fr, grid(g), d, frontColors(f, d));
  return { of: (part) => fr.blocks.find((b) => b.part === part) };
};
const middle = (b: Block | undefined): number | null => (b ? (b.u0 + b.u1) / 2 : null);

describe("the room for the electronics", () => {
  it("is off a cable's lanterns first: 70 cm beside a panel, 50 over and under it", () => {
    const [LACE, clear] = ["w67499280", planned("w67499280").of("service")!];
    const u = middle(clear)!;
    const cable = (u0: number, u1: number, y0: number, y1: number) => middle(planned(LACE, [held(u0, u1, y0, y1, { what: "cable", from: 3, to: 3.2 })]).of("service"));
    const at = (clear.y0 + clear.y1) / 2;
    const near = [cable(u + 0.69, u + 0.8, at, at + 0.1), cable(u - 0.8, u - 0.69, at, at + 0.1), cable(u, u + 0.1, clear.y1 + 0.49, clear.y1 + 0.6), cable(u, u + 0.1, clear.y0 - 0.6, clear.y0 - 0.49)];
    for (const got of near) expect(Math.abs(got! - u)).toBeGreaterThan(2);
    const far = [cable(u + 0.71, u + 0.8, at, at + 0.1), cable(u - 0.8, u - 0.71, at, at + 0.1), cable(u, u + 0.1, clear.y1 + 0.51, clear.y1 + 0.6), cable(u, u + 0.1, clear.y0 - 0.6, clear.y0 - 0.51)];
    for (const got of far) expect(got).toBeCloseTo(u, 9);
  });

  it("begins 5 cm over the ledge for a panel hung under a field; its tracks are shorter where it would not", () => {
    const COMB = "w67498760";
    const { d, f, g } = house(COMB);
    const pane = WINDOW_RECT[f.style.window]!;
    const foot = g.ground + LEDGE.top + 0.05;
    // The panel under the longest tracks, 1.3 m, over that foot: by how high the storeys are.
    const over = (storey: number) => fieldsOn({ ...g, storey }, d, pane)[0]!.y0 - 1.3 - 0.6 - foot;
    // Not even in the storey's height: a field takes a motif more as it grows.
    const heights = Array.from({ length: 6001 }, (_, i) => 1.5 + i * 0.0005);
    const storeyFor = (want: number): number => heights.reduce((a, b) => (Math.abs(over(b) - want) < Math.abs(over(a) - want) ? b : a));
    const tracks = (want: number) => {
      const run = planned(COMB, [], (x) => ({ ...x, storey: storeyFor(want) })).of("tracks")!;
      return run.y1 - run.y0;
    };
    for (const want of [0.02, -0.02]) expect(over(storeyFor(want))).toBeCloseTo(want, 2);
    expect(tracks(0.02)).toBeCloseTo(1.3, 6);
    expect(tracks(-0.02)).toBeLessThan(1.25);
  });

  it("is 60 cm off a drainpipe's middle for a channel, or it goes nearer the wall's end", () => {
    const pipe = (u: number) => middle(planned("w67498760", [held(u - 0.06, u + 0.06, 0, 11, { what: "pipe", from: 0.06, to: 0.18 })]).of("channel"));
    expect(pipe(0.45 + 0.61)).toBeCloseTo(0.45, 9);
    expect(pipe(0.45 + 0.59)).toBeCloseTo(0.4, 9);
  });

  it("is on no field of the net for a channel, though both ends of the wall are taken", () => {
    const { w } = house("w67498760");
    const ends = [held(0, 0.9, 0, 12), held(w.length - 0.9, w.length, 0, 12)];
    expect(planned("w67498760").of("channel")).toBeDefined();
    expect(planned("w67498760", ends).of("channel")).toBeUndefined();
  });

  it("is 32 cm over a window's head for a sensor, or 45, 60 and 78 where a hood is", () => {
    const LACE = "w67499280";
    const { f, w, g } = house(LACE);
    const head = new Front(new MeshSink(), f, w, new Taken([])).upper.find((x) => x.row === 1)!.y1;
    const over = (hood: number) => {
      const s = planned(LACE, hood > 0 ? [held(0, w.length, head + 0.01, head + hood)] : []).of("sensor")!;
      return Number(((s.y0 + s.y1) / 2 - head).toFixed(6));
    };
    // It is 13 cm high and keeps 5 off what is there.
    expect([0, 0.21, 0.33, 0.34, 0.48, 0.49, 0.66].map(over)).toEqual([0.32, 0.45, 0.45, 0.6, 0.6, 0.78, 0.78]);
    // Under the next storey's window: up to 18 hundredths of a storey over its floor.
    const limit = (slack: number) => planned(LACE, [], (x) => ({ ...x, ground: head + 0.32 + 0.065 + slack - 1.18 * g.storey })).of("sensor");
    expect(limit(0.01)!.y0).toBeCloseTo(head + 0.32 - 0.065, 6);
    expect(limit(-0.01)).toBeUndefined();
  });

  it("is over the first two storeys' windows alone for a sensor", () => {
    const CAPSULE = "w67499295";
    const { f, w } = house(CAPSULE);
    const rows = new Front(new MeshSink(), f, w, new Taken([])).upper;
    expect(Math.max(...rows.map((x) => x.row))).toBe(3);
    const head = (row: number) => rows.find((x) => x.row === row)!.y1;
    const upTo = (row: number) => planned(CAPSULE, [held(0, w.length, 0, head(row) + 1)]).of("sensor");
    expect(upTo(1)!.y0).toBeGreaterThan(head(2));
    expect(upTo(2)).toBeUndefined();
  });
});

it("a hood over a window stands on a bracket at each end, but for the one where something hangs already", () => {
  const { d, f, w } = house("w67498760");
  const [u0, u1, y] = [2, 3.4, f.ground + 3];
  /** Corners of the hood's mesh with so much there already. */
  const corners = (there: readonly Held[], kind: "arch" | "flat" = "arch"): number => {
    const sink = new MeshSink();
    hood(new Front(sink, f, w, new Taken([...there])), kind, u0, u1, y, frontColors(f, d).stucco);
    return sink.vertexCount;
  };
  const [left, right] = [held(u0 + 0.1, u0 + 0.16, y - 0.2, y - 0.1), held(u1 - 0.16, u1 - 0.1, y - 0.2, y - 0.1)];
  const bracket = corners([]) - corners([left]);
  expect(bracket).toBeGreaterThan(0);
  expect(corners([right])).toBe(corners([left]));
  expect(corners([left, right])).toBe(corners([]) - 2 * bracket);
  // Beside the brackets, under their feet and before them there is room.
  for (const by of [held(u0 + 0.24, u1 - 0.24, y - 0.2, y - 0.1), held(u0 - 0.1, u0 + 0.02, y - 0.2, y - 0.1), held(u0, u1, y - 0.4, y - 0.29), held(u0, u1, y - 0.2, y - 0.1, { from: 0.23, to: 0.4 })]) expect(corners([by])).toBe(corners([]));
  expect(corners([left], "flat")).toBe(corners([], "flat"));
});
