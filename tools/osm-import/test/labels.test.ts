import { describe, expect, it } from "vitest";
import { type Line } from "../src/features.ts";
import { chunkFlights, chunkFootWays, chunkServiceWays, chunkStepRuns, chunkStreets, poiKind } from "../src/labels.ts";

const rect = { minX: 0, minZ: 0, maxX: 100, maxZ: 100 };
const street = (x0: number, x1: number): Line => ({ id: "w1", osmId: 1, tags: { highway: "residential", name: "Lubartowska" }, line: [{ x: x0, z: 50 }, { x: x1, z: 50 }] });

describe("chunk streets", () => {
  it("drop a short way wholly inside the chunk as noise", () => {
    expect(chunkStreets([street(40, 43)], rect)).toEqual([]);
  });

  it("keep a short piece the chunk's edge cut off a longer way, so the street has no hole at the seam (G-021)", () => {
    expect(chunkStreets([street(96, 140)], rect).map((s) => s.line)).toEqual([[96, 50, 100, 50]]);
  });

  it("drop a piece cut at the edge under half a metre, where the roads join over the gap anyway", () => {
    expect(chunkStreets([street(99.7, 140)], rect)).toEqual([]);
  });

  it("carry the carriageway's reach each side of the axis where the way has a carriageway (ADR-0080)", () => {
    const halves = (way: string, line: readonly unknown[]) => (way === "w1" ? line.flatMap(() => [3.25, 3.1]) : undefined);
    expect(chunkStreets([street(20, 80)], rect, halves)).toEqual([{ name: "Lubartowska", kind: "residential", line: [20, 50, 80, 50], half: [3.25, 3.1, 3.25, 3.1] }]);
    expect(chunkStreets([{ ...street(20, 80), id: "w2" }], rect, halves)[0]!.half).toBeUndefined();
  });

  it("close a living street the map closes to cars to all but deliveries; one open to cars stays theirs (G-1752)", () => {
    const living = (tags: Record<string, string>): Line => ({ ...street(20, 80), tags: { highway: "living_street", name: "Kozia", ...tags } });
    const carFree = (tags: Record<string, string>) => chunkStreets([living(tags)], rect)[0]!.carFree === true;
    // Kozia: `motor_vehicle=no`, `access=delivery`, as the map has it.
    expect(carFree({ access: "delivery", motor_vehicle: "no", emergency: "yes" })).toBe(true);
    expect(carFree({ access: "delivery" })).toBe(true);
    expect(carFree({ vehicle: "private" })).toBe(true);
    // Olejna (`motor_vehicle=designated`), Bernardyńska (untagged), a car let in past `access=no`, a way only for those going there.
    expect(carFree({ motor_vehicle: "designated" })).toBe(false);
    expect(carFree({})).toBe(false);
    expect(carFree({ access: "no", motorcar: "yes" })).toBe(false);
    expect(carFree({ motor_vehicle: "destination" })).toBe(false);
    // A residential street keeps its cars whatever its tags (only a passage under a building closes one, G-002).
    expect(chunkStreets([{ ...street(20, 80), tags: { highway: "residential", name: "Lubartowska", motor_vehicle: "no" } }], rect)[0]!.carFree).toBeUndefined();
  });
});

describe("chunk service ways (G-140)", () => {
  const way = (tags: Record<string, string>): Line => ({ id: "w2", osmId: 2, tags: { highway: "service", ...tags }, line: [{ x: 40, z: 50 }, { x: 43, z: 50 }] });

  it("keep an unnamed driveway's axis, a short stub too, with its carriageway's width, out of the streets", () => {
    expect(chunkServiceWays([way({ service: "driveway" })], rect)).toEqual([{ line: [40, 50, 43, 50], width: 4 }]);
    expect(chunkServiceWays([way({ width: "3" })], rect)).toEqual([{ line: [40, 50, 43, 50], width: 3 }]);
    expect(chunkStreets([way({ service: "driveway" })], rect)).toEqual([]);
  });

  it("leave out a car park's aisle, a named one (among the streets), an area and one underground", () => {
    for (const tags of [{ service: "parking_aisle" } as Record<string, string>, { name: "Plac Jana Kochanowskiego" }, { area: "yes" }, { layer: "-1" }]) expect(chunkServiceWays([way(tags)], rect)).toEqual([]);
  });
});

describe("chunk footways (G-143)", () => {
  const way = (tags: Record<string, string>): Line => ({ id: "w3", osmId: 3, tags: { highway: "footway", ...tags }, line: [{ x: 40, z: 50 }, { x: 52, z: 50 }] });

  it("keep a footway's or a path's axis mapped on its own, named or not, with its width", () => {
    expect(chunkFootWays([way({})], rect)).toEqual([{ line: [40, 50, 52, 50], width: 2.5 }]);
    expect(chunkFootWays([way({ highway: "path", name: "Aleja" })], rect)).toEqual([{ line: [40, 50, 52, 50], width: 2 }]);
    expect(chunkFootWays([way({ width: "1.5" })], rect)).toEqual([{ line: [40, 50, 52, 50], width: 1.5 }]);
  });

  it("leave out a sidewalk along a kerb (a footway or a path, G-156), a crossing, an area, a footbridge, a tunnel and a cycleway", () => {
    for (const tags of [{ footway: "sidewalk" }, { highway: "path", path: "sidewalk" }, { footway: "crossing" }, { highway: "path", path: "crossing" }, { area: "yes" }, { bridge: "yes", layer: "1" }, { tunnel: "yes" }, { layer: "-1" }, { highway: "cycleway" }] as Record<string, string>[])
      expect(chunkFootWays([way(tags)], rect)).toEqual([]);
  });
});

describe("chunk flights of steps (G-236)", () => {
  const steps = (tags: Record<string, string>, x0 = 90, x1 = 110): Line => ({ id: "w7", osmId: 7, tags: { highway: "steps", ...tags }, line: [{ x: x0, z: 50 }, { x: x1, z: 50.04 }] });

  it("keep a flight with its incline whole, foot first, with its step_count", () => {
    expect(chunkFlights([steps({ incline: "up" })], rect)).toEqual([{ id: "w7", line: [90, 50, 110, 50] }]);
    expect(chunkFlights([steps({ incline: "down", step_count: "7" })], rect)).toEqual([{ id: "w7", line: [110, 50, 90, 50], steps: 7 }]);
  });

  it("leave out a flight without an incline up or down, off the chunk or not steps", () => {
    expect(chunkFlights([steps({})], rect)).toEqual([]);
    expect(chunkFlights([steps({ incline: "10%" })], rect)).toEqual([]);
    expect(chunkFlights([steps({ incline: "up" }, 120, 140)], rect)).toEqual([]);
    expect(chunkFlights([steps({ incline: "up", highway: "footway" })], rect)).toEqual([]);
  });
});

describe("chunk runs of steps with a step_count (G-840)", () => {
  const bent = (tags: Record<string, string>): Line => ({ id: "w8", osmId: 8, tags: { highway: "steps", ...tags }, line: [{ x: 60, z: 50 }, { x: 90, z: 50 }, { x: 90, z: 60 }] });

  it("share the way's steps among its runs by length, adding up to the count", () => {
    expect(chunkStepRuns([bent({ step_count: "40" })], rect)).toEqual([
      { id: "w8/0", run: [60, 50, 90, 50], steps: 30 },
      { id: "w8/1", run: [90, 50, 90, 60], steps: 10 },
    ]);
    const runs = chunkStepRuns([bent({ step_count: "7" })], rect);
    expect(runs.reduce((a, r) => a + r.steps, 0)).toBe(7);
  });

  it("leave out a way with no step_count, under the ground or not steps", () => {
    expect(chunkStepRuns([bent({})], rect)).toEqual([]);
    expect(chunkStepRuns([bent({ step_count: "x" })], rect)).toEqual([]);
    expect(chunkStepRuns([bent({ step_count: "9", tunnel: "yes" })], rect)).toEqual([]);
    expect(chunkStepRuns([bent({ step_count: "9", highway: "footway" })], rect)).toEqual([]);
  });
});

describe("points of interest", () => {
  it("keep a stumbling stone by its own tag, so the map's signs keep off it (ADR-0074 §6, G-943), and another memorial as historic", () => {
    expect(poiKind({ historic: "memorial", memorial: "stolperstein", name: "Lejb Cygielman" })).toEqual({ kind: "sight", tag: "memorial=stolperstein" });
    expect(poiKind({ historic: "memorial", memorial: "plaque", name: "Wolni z wolnymi" })).toEqual({ kind: "sight", tag: "historic=memorial" });
  });
});
