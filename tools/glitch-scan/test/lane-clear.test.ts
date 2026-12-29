import { beforeAll, describe, expect, it } from "vitest";
import { makePrism } from "../../../packages/sim/src/world/prism";
import { WORLD_BARRIERS } from "../../../packages/sim/src/content/world-barriers";
import { type Axis, type Close, HALF_CAR, type Solid, cityAxes, citySolids, closeTo, solidGrid } from "./lane-clear";

/** A lane due east along z 0, its road at y 0. */
const LANE: Axis = { id: "lane", points: [[0, 0], [40, 0]], length: 40, floor: () => 0 };
/** A square post, its near side `z` m off the lane, from `bottom` to `top`. */
const post = (z: number, bottom = 0, top = 3, x = 20): Solid => ({ what: "post", at: { x, z }, prism: makePrism([{ x: x - 0.2, z }, { x: x + 0.2, z }, { x: x + 0.2, z: z + 0.4 }, { x: x - 0.2, z: z + 0.4 }], bottom, top) });
const found = (...solids: Solid[]) => closeTo([LANE], solidGrid(solids), HALF_CAR).map((c) => c.s);

describe("lane-too-close (G-2163, G-2168)", () => {
  it("finds a solid within half a patrol car's width of the axis and none past it", () => {
    expect(HALF_CAR).toBeCloseTo(1.12, 6);
    expect(found(post(1.1))).toEqual([20]);
    expect(found(post(1.14))).toEqual([]);
    // Past the lane's end: 1.1 m on, and 1.2.
    expect(found(post(-0.2, 0, 3, 41.3))).toEqual([40]);
    expect(found(post(-0.2, 0, 3, 41.4))).toEqual([]);
  });

  it("leaves out what goes under a car and what a car goes under", () => {
    expect(found(post(0.5, -1, 0.2))).toEqual([]);
    expect(found(post(0.5, -1, 0.3))).toEqual([20]);
    expect(found(post(0.5, 1.4, 3))).toEqual([20]);
    expect(found(post(0.5, 1.6, 3))).toEqual([]);
  });
});

/**
 * The lanes no patrol car drives whose solids stand nearer, how many each: left on purpose, for the reason beside them.
 * The count is exact, so a new solid on one fails the test, and so does one put right until it is taken off here.
 */
const LEFT: Readonly<Record<string, number>> = {
  // The morning's vans down the middle of the pedestrian streets, 3.5 m/s, moved along the line with no physics: the line is OSM's
  // axis of the street, where its planters, benches and figures stand. A van needs a line of its own through them.
  "Krakowskie Przedmieście#krakowskie-0-0.8:d": 12,
  "Karmelicka#krakowskie-2-1.9:d": 2,
  "Jezuicka#stare-miasto-0-0.5:d": 2,
  "Szambelańska#stare-miasto-0-0.7:d": 3,
  "Archidiakońska#stare-miasto-1-0.7:d": 7,
  "Grodzka#stare-miasto-0-1.12:d/0": 1,
  // The fronts of P-1's hand-over cabins (ADR-0074 stage 4), where a car's lane ends and starts.
  "alchemia-p1:in": 1,
  "alchemia-p1:out": 1,
};

describe("the city's lanes", () => {
  let close: Close[] = [];
  let axes: Axis[] = [];
  let solids: Solid[] = [];
  beforeAll(() => {
    axes = cityAxes();
    solids = citySolids();
    close = closeTo(axes, solidGrid(solids), HALF_CAR);
  });
  const nameOf = (c: Close): string => c.axis.replace(/^route \d+ /, "");
  const line = (c: Close): string => `${c.axis} S ${c.s.toFixed(0)} (${c.x.toFixed(1)}, ${c.z.toFixed(1)}): ${c.solid.what} at ${c.solid.at.x}, ${c.solid.at.z}, ${c.d.toFixed(2)} m`;

  it("no lane cars or trolleybuses drive lies within half a patrol car's width of a solid", () => {
    expect(axes.filter((a) => a.id.startsWith("route")).length).toBeGreaterThan(120);
    expect(close.filter((c) => c.axis.startsWith("route") && !(nameOf(c) in LEFT)).map(line)).toEqual([]);
  });

  it("no link the patrol cars turn off by does (G-2168)", () => {
    expect(axes.filter((a) => a.id.startsWith("link")).length).toBeGreaterThan(350);
    expect(close.filter((c) => c.axis.startsWith("link")).map(line)).toEqual([]);
  });

  it("the lanes left with solids on them have those and no more", () => {
    const counts: Record<string, number> = {};
    for (const c of close) if (nameOf(c) in LEFT) counts[nameOf(c)] = (counts[nameOf(c)] ?? 0) + 1;
    expect(counts).toEqual(LEFT);
  });

  // The fences give way to the lanes, not the lanes to them (`nearCarLane`), so the lanes' own rule (`clearOfSolids`) does not know
  // them: this is what holds the two apart (G-2204).
  it("no lane or link lies within half a patrol car's width and a hand's breadth of a wall, a fence or a hedge", () => {
    const fences = solids.filter((s) => s.what === "barrier");
    // All but the gates, which stand open.
    expect(fences.length).toBeGreaterThan(0.9 * Object.values(WORLD_BARRIERS).flat().length);
    expect(closeTo(axes, solidGrid(fences), HALF_CAR + 0.08).map(line)).toEqual([]);
    // The nearest at a whole metre of an axis, a fence of Karmelicka's 1.28 m off its lane: the scan sees it.
    expect(closeTo(axes, solidGrid(fences), 1.3).map(line)).toEqual([expect.stringMatching(/^route 33 Karmelicka.* S 94 .*barrier at 380\.01, 87\.43, 1\.28 m$/)]);
  });
});
