import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { MapTileIndex } from "../../../packages/core/src/ports/map-tile-port.ts";
import { MAP_REACH } from "../../../packages/sim/src/content/lublin/map-chunks.ts";
import { LANDMARK_CONTEXT } from "../../../packages/engine/src/renderer/mapcity/landmarks/match.ts";
import { AT_SLACK } from "../../../packages/engine/src/renderer/mapcity/map-reach.ts";
import { RENDER_CONTEXT, RENDER_READERS } from "../../../packages/engine/src/renderer/mapcity/render-readers.ts";
import { REPO } from "../../osm-import/src/paths.ts";
import { reachDifferences, reachReport } from "../src/reach-diff.ts";
import { type ProbeRun, type Records, cellRecords, chunkRecords, chunksAt, parsePoints } from "../src/reach-probe.ts";
import { CONTENT_REACH, chunkReads, firstMissingReach, parseContentReach, readIndex, renderReaders, ringChanges, ringGroups, ringMisses } from "../src/ring-check.ts";

/**
 * The review's probes as tools (decision of 12.12): `reach:equal` finds a piece of furniture changed in one chunk and a
 * reader that hangs on the order it is asked in; `ring:edge` finds a row of `CONTENT_REACH` without a tile its chunks
 * touch, on a fixture and on the map.
 */

type Prop = { prop: string; x: number; z: number };
const CITY: Record<string, Prop[]> = {
  a: [{ prop: "bench", x: 1, z: 2 }],
  b: [
    { prop: "lamp", x: 10, z: 20 },
    { prop: "bin", x: 11, z: 21 },
  ],
};
/** The readers of a fixture city: furniture per chunk, and a cell's furniture within 15 m. */
const readers = (city: Record<string, Prop[]>) => ({
  chunk: { meble: (id: string) => city[id] ?? null, parkedCarsOf: () => [] },
  cell: { furnitureNear: (x: number, z: number) => Object.values(city).flat().filter((p) => Math.hypot(p.x - x, p.z - z) < 15) },
});
const CELLS = [
  { chunk: "b", x: 5, z: 5 },
  { chunk: "b", x: 12, z: 18 },
];
/** A run as the probe makes it, of the given readers. */
const runOf = (r: ReturnType<typeof readers>, backward: Records | null = null): ProbeRun => ({
  meta: { points: [], steps: 0, cell: 7.3, chunks: ["a", "b"], own: ["b"], cells: CELLS.length },
  forward: { ...chunkRecords(r.chunk, ["a", "b"]), ...cellRecords(r.cell, CELLS) },
  backward: backward ?? { ...chunkRecords(r.chunk, ["b", "a"]), ...cellRecords(r.cell, [...CELLS].reverse(), CELLS) },
  alone: { ...chunkRecords(r.chunk, ["b"]), ...cellRecords(r.cell, [CELLS[1]!]) },
});
const NAMES = ["HEAD", "main"] as const;

describe("reach:equal", () => {
  it("is equal for the same city, and names the chunk, reader and first element of a piece of furniture moved", () => {
    const base = runOf(readers(CITY));
    expect(reachDifferences(runOf(readers(CITY)), base, NAMES)).toEqual([]);
    expect(reachReport([], "test")).toBe("reach:equal: równe (test)");
    const moved = { ...CITY, b: [CITY.b![0]!, { prop: "bin", x: 11.1, z: 21 }] };
    const diffs = reachDifferences(runOf(readers(moved)), base, NAMES);
    expect(diffs.map((d) => d.key)).toEqual(["b|meble", "komórki b|furnitureNear"]);
    expect(diffs[0]!.first).toBe('#1: main {"prop":"bin","x":11,"z":21} | HEAD {"prop":"bin","x":11.1,"z":21}');
    expect(diffs[1]!.first).toMatch(/^12\.0,18\.0: /);
    expect(reachReport(diffs, "test")).toMatch(/^reach:equal: RÓŻNE, 2 różnic \(test\)\nHEAD wobec main:\n- b, meble: #1: .*\n- komórki b, furnitureNear: 12\.0,18\.0: /);
    // A piece gone: the length.
    const gone = reachDifferences(runOf(readers({ ...CITY, b: [CITY.b![0]!] })), base, NAMES);
    expect(gone[0]!.first).toMatch(/^#1 \(długość 2 → 1\): main .* \| HEAD \(brak\)$/);
  });

  it("finds a reader whose answer hangs on the order it is asked in, in the run itself", () => {
    // A memo that keeps the first chunk's furniture for the next: a chunk read second gets the first's.
    let first: Prop[] | null = null;
    const leaky = readers(CITY);
    const chunk = { ...leaky.chunk, meble: (id: string) => (first ??= CITY[id]!) };
    const run = runOf({ ...leaky, chunk });
    first = null;
    const backward = { ...chunkRecords(chunk, ["b", "a"]), ...cellRecords(leaky.cell, [...CELLS].reverse(), CELLS) };
    const diffs = reachDifferences({ ...run, backward }, runOf(readers(CITY)), NAMES);
    expect(diffs.some((d) => d.what === "HEAD: kolejność wstecz" && d.key === "a|meble")).toBe(true);
    // A cell asked first in a fresh graph that sees nothing of the furniture yet: one cell of the grid, by its label.
    const alone = { ...runOf(readers(CITY)).alone, ...cellRecords({ furnitureNear: () => [] }, [CELLS[1]!]) };
    const lonely = reachDifferences({ ...runOf(readers(CITY)), alone }, runOf(readers(CITY)), NAMES);
    expect(lonely.map((d) => `${d.what}: ${d.key}`)).toEqual(["HEAD: chunk sam w świeżym grafie: komórki b|furnitureNear"]);
    expect(lonely[0]!.first).toMatch(/^12\.0,18\.0: w kolejności \[\{"prop":"lamp".* \| sam \[\]$/);
  });

  it("takes each point's own chunk and the chunks touching it, and points by name or place", () => {
    const chunks = [
      { id: "w", bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 100 } },
      { id: "e", bounds: { minX: 100, maxX: 200, minZ: 0, maxZ: 100 } },
      { id: "far", bounds: { minX: 300, maxX: 400, minZ: 0, maxZ: 100 } },
    ];
    expect(chunksAt(chunks, [{ name: "p", x: 50, z: 50 }])).toEqual({ own: ["w"], all: ["w", "e"] });
    expect(chunksAt(chunks, [{ name: "p", x: 260, z: 50 }])).toEqual({ own: ["far"], all: ["far"] });
    expect(parsePoints("start,2300:100")).toEqual([{ name: "START", x: 319.6, z: -64.9 }, { name: "2300:100", x: 2300, z: 100 }]);
    expect(() => parsePoints("nowhere")).toThrow(/neither a name/);
  });
});

/** Three tiles in a row west to east, a chunk each, 100 m wide, touching. */
const ROW_INDEX = {
  format: 1,
  tileSize: 100,
  tiles: ["0_0", "1_0", "2_0"].map((id, i) => ({ id, chunks: [{ id: `c${i}`, bounds: { minX: i * 100, maxX: i * 100 + 100, minZ: 0, maxZ: 100 }, order: i }] })),
} as unknown as MapTileIndex;
const ROW_READS = { "0_0": ["1_0"], "1_0": ["0_0", "2_0"], "2_0": ["1_0"] };

describe("ring:edge", () => {
  it("finds no miss when each row holds the tiles its chunks touch, and one when a row lacks one", () => {
    const grid = ringGroups(ROW_INDEX, 25, [{ name: "W", x: -30, z: 50 }], 60, 60);
    const reader = [{ name: "zabytki", reach: 30, source: "" }];
    expect(ringMisses(ROW_INDEX, grid, ROW_READS, reader)).toEqual([]);
    const misses = ringMisses(ROW_INDEX, grid, { ...ROW_READS, "0_0": [] }, reader);
    expect(misses.map((m) => `${m.drawn} -> ${m.read} ${m.tile}`)).toEqual(["c0 -> c1 1_0"]);
    expect(misses[0]!.named).toEqual(["W"]);
    expect(misses[0]!.points).toBeGreaterThan(0);
    // 1_0 drawn from the west, its row reaching on: the tiles the old rows held there and the new ones do not.
    expect(ringChanges(ROW_INDEX, grid, ROW_READS, { ...ROW_READS, "0_0": [] })[0]).toMatchObject({ gone: "1_0", came: "" });
    expect(firstMissingReach(ROW_INDEX, grid, ROW_READS, 10, 200)).toBe(100);
    // A reader reads a chunk exactly as far off as its reach along an axis, and not one further.
    const [a, b] = [0, 130].map((x) => ({ id: `k${x}`, tile: `${x}`, bounds: { minX: x, maxX: x + 100, minZ: 0, maxZ: 100 } }));
    expect([30, 29.9].map((r) => chunkReads([a!, b!], r).get(a!)!.map((k) => k.id))).toEqual([["k0", "k130"], ["k0"]]);
  });

  it("reads round a chunk what MAP_REACH gives the renderer's readers, with the readers' reaches from the engine", () => {
    const index = readIndex();
    const grid = ringGroups(index, 50, []);
    const rs = renderReaders();
    expect(rs.find((r) => r.name === "zabytki")!.reach).toBe(LANDMARK_CONTEXT);
    expect(rs.find((r) => r.name === "słupy")!.reach).toBe(25 + 2 * AT_SLACK);
    // The tool reads no less than the engine (U2 of k1639 and v1639): each of the engine's readers, at its reach or more.
    expect(rs.length).toBe(Object.keys(RENDER_READERS).length);
    expect(Object.values(RENDER_READERS).filter((reach) => !rs.some((r) => r.reach >= reach))).toEqual([]);
    expect([rs[0]!.name, rs[0]!.reach]).toEqual(["pamięć", RENDER_CONTEXT]);
    for (const r of rs) for (const [c, read] of chunkReads(grid.chunks, r.reach)) expect(read.map((k) => k.id).sort(), `${r.name} ${c.id}`).toEqual(MAP_REACH.near(c.bounds, r.reach).map((k) => k.id).sort());
    expect(parseContentReach(readFileSync(join(REPO, "packages/sim/src/content/lublin/content-reach.generated.ts"), "utf8"))).toEqual(CONTENT_REACH);
  });

  it("holds every read on the map, and misses one with a row without a tile its chunks touch", () => {
    const index = readIndex();
    const grid = ringGroups(index, 50, parsePoints("START,KRAKOWSKIE"));
    const rs = renderReaders();
    expect(ringMisses(index, grid, CONTENT_REACH, rs)).toEqual([]);
    expect(firstMissingReach(index, grid, CONTENT_REACH)).toBeGreaterThan(Math.max(...rs.map((r) => r.reach)));
    // Chopina's tile -2_-1 lies within each group by krakowskie-0-0 and its row holds 0_-1 too (ADR-0114).
    const without = (tile: string) => CONTENT_REACH[tile]!.filter((t) => t !== "0_-1");
    const cut = { ...CONTENT_REACH, "-1_-1": without("-1_-1"), "-2_-1": without("-2_-1") };
    const misses = ringMisses(index, grid, cut, rs);
    expect(misses.some((m) => m.drawn === "krakowskie-0-0" && m.read === "krakowskie-1-0" && m.tile === "0_-1")).toBe(true);
    expect(misses.every((m) => m.drawn === "krakowskie-0-0" && m.tile === "0_-1")).toBe(true);
  });
});
