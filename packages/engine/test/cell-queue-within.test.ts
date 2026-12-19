import { describe, expect, it } from "vitest";
import type { CellBuilder } from "../src/renderer/mapcity/cell-builder";
import { CellQueue, type DueCell } from "../src/renderer/mapcity/cell-queue";
import type { Cell } from "../src/renderer/mapcity/map-cells";
import type { NameRows } from "../src/renderer/mapcity/name-rows";

/**
 * ADR-0115 B1 (#1376's check): behind the loading screen a cell left for the game keeps its meshes,
 * but gives back the rows of the names atlas it holds for names it may no longer take, with its
 * signs, as the game's slices do (#1349): so the names chosen always fit. In the game a load clears
 * the renderer first, so a cell beyond holds no names then; here one does.
 */

const cell = (key: string, minX: number, names: string[], dirty = true): Cell =>
  ({ key, bounds: { minX, maxX: minX + 128, minZ: 0, maxZ: 128 }, buildings: new Set([1]), grounds: new Set(), dirty, signsDirty: false, names, asked: [...names], signs: { dispose: () => {} } }) as unknown as Cell;

/** A queue over a builder that gives rows back as the real one does and counts what it builds. */
const queue = (allowed: ReadonlySet<string>, cells = new Map<string, Cell>()) => {
  const given: string[] = [];
  const built: string[] = [];
  const builder = {
    releaseNames: (c: Cell, which: (n: string) => boolean = () => true) => {
      const back = c.names.filter(which);
      given.push(...back);
      c.names = c.names.filter((n) => !which(n));
      return back.length > 0;
    },
    cell: (c: Cell) => built.push(c.key),
    signs: (c: Cell) => built.push(`${c.key} signs`),
  } as unknown as CellBuilder;
  const names = { allows: (n: string) => allowed.has(n) } as unknown as NameRows;
  const q = new CellQueue({ cells, builder, names, now: () => 0 });
  return { q, given, built };
};

describe("the cells left for the game behind the loading screen (ADR-0115 B1)", () => {
  it("give back, unbuilt, the rows for names they may no longer take, with their signs", () => {
    const { q, given, built } = queue(new Set(["Grodzka", "Rynek"]));
    const far = cell("far", 1000, ["Grodzka", "Brama", "Rynek", "Fara"]);
    const signs = far.signs;
    expect(q.within([["far", far]] as DueCell[], { x: 0, z: 0 }, 700)).toBe(true);
    expect(given).toEqual(["Brama", "Fara"]);
    expect(far.names).toEqual(["Grodzka", "Rynek"]);
    expect(far.signs).toBeNull();
    expect(signs).not.toBeNull();
    expect(built).toEqual([]);
    expect(far.dirty).toBe(true);
    expect([q.pending, q.later]).toEqual([1, 1]);
  });

  it("keep their rows and signs when every name they hold is still theirs: the frame changes nothing", () => {
    const { q, given } = queue(new Set(["Grodzka"]));
    const far = cell("far", 1000, ["Grodzka"]);
    expect(q.within([["far", far]] as DueCell[], { x: 0, z: 0 }, 700)).toBe(false);
    expect(given).toEqual([]);
    expect(far.signs).not.toBeNull();
  });

  it("come nearest first in a slice behind a fixed camera that moves, the cells beyond its reach still waiting (G-1538)", () => {
    const due = [cell("b", 300, []), cell("a", 100, []), cell("c", 500, []), cell("far", 1000, [])].map((c) => [c.key, c]) as DueCell[];
    const { q, built } = queue(new Set(), new Map(due));
    expect(q.within(due, { x: 0, z: 0 }, 700, 0)).toBe(true);
    expect(built).toEqual(["a"]);
    expect([q.pending, q.later]).toEqual([3, 1]);
    q.within(due.filter(([, c]) => c.dirty), { x: 0, z: 0 }, 700, 0);
    expect(built).toEqual(["a", "b"]);
    expect([q.pending, q.later]).toEqual([2, 1]);
  });
});
