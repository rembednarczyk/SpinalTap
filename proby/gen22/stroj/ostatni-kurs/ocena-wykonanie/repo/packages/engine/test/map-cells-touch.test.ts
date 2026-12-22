import { describe, expect, it, vi } from "vitest";
import { MapCells } from "../src/renderer/mapcity/map-cells";
import { MapEntries } from "../src/renderer/mapcity/map-entries";
import { MAP_CELL, cellKey, cellsOf } from "../src/renderer/mapcity/map-index";
import type { Box2 } from "../src/renderer/mapcity/polygon";

/**
 * `MapCells.touch` (ADR-0115 commit 5): the cells a box touches and the cells of the grounds whose
 * boxes meet it, found through the ground index, not a pass over every cell's grounds. A jump's
 * first frame despawns some 8000 views, each touching cells: the pass made it 0.4-0.6 s.
 */

/** A small deterministic generator (tests only). */
const lcg = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
};

const box = (x: number, z: number, w: number, d: number): Box2 => ({ minX: x, maxX: x + w, minZ: z, maxZ: z + d });

/** Grounds over a square of `side` m: most small, one in ten a long road reaching into other cells. */
const city = (seed: number, count: number, side: number) => {
  const entries = new MapEntries();
  const cells = new MapCells(entries);
  const rnd = lcg(seed);
  for (let id = 1; id <= count; id++) {
    const long = rnd() < 0.1;
    const b = box(rnd() * side - side / 2, rnd() * side - side / 2, long ? 50 + rnd() * 400 : 2 + rnd() * 20, long ? 4 + rnd() * 10 : 2 + rnd() * 20);
    const ring = [
      { x: b.minX, z: b.minZ },
      { x: b.maxX, z: b.minZ },
      { x: b.maxX, z: b.maxZ },
      { x: b.minX, z: b.maxZ },
    ];
    const cell = cellKey((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2);
    entries.addGround(id, { surface: "road", ring, y: 0, bounds: b, cell });
    cells.cellOf(cell).grounds.add(id);
  }
  return { entries, cells };
};

const meets = (a: Box2, b: Box2) => a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;

/** The rule as it stood: the cells under the box, then every cell holding a ground whose box meets it. */
const expected = (entries: MapEntries, cells: MapCells, b: Box2): string[] => {
  const out = new Set(cellsOf(b).filter((k) => cells.all.has(k)));
  for (const c of cells.all.values()) for (const id of c.grounds) if (meets(entries.grounds.get(id)!.bounds, b)) out.add(c.key);
  return [...out].sort();
};

const touched = (cells: MapCells, b: Box2): string[] => {
  for (const c of cells.all.values()) c.dirty = false;
  cells.touch(b);
  return [...cells.all.values()].filter((c) => c.dirty).map((c) => c.key).sort();
};

describe("MapCells.touch", () => {
  it("marks the cells under the box and those of the grounds meeting it, as the pass over every cell did", () => {
    for (const seed of [1, 7, 42]) {
      const { entries, cells } = city(seed, 1500, 2000);
      const rnd = lcg(seed + 100);
      for (let k = 0; k < 60; k++) {
        const b = box(rnd() * 2400 - 1200, rnd() * 2400 - 1200, rnd() * 300, rnd() * 300);
        expect(touched(cells, b), `seed ${seed}, box ${k}`).toEqual(expected(entries, cells, b));
      }
      // A ground gone is forgotten by the index too.
      for (let id = 1; id <= 1500; id += 3) {
        const g = entries.grounds.get(id)!;
        entries.remove(id);
        cells.all.get(g.cell)!.grounds.delete(id);
      }
      for (let k = 0; k < 30; k++) {
        const b = box(rnd() * 2400 - 1200, rnd() * 2400 - 1200, rnd() * 300, rnd() * 300);
        expect(touched(cells, b), `seed ${seed}, after removals, box ${k}`).toEqual(expected(entries, cells, b));
      }
    }
  });

  it("reads only the grounds near the box, however many the city holds", () => {
    const { entries, cells } = city(3, 4000, 4 * MAP_CELL * 10);
    for (const c of cells.all.values()) c.dirty = false;
    const reads = vi.spyOn(entries.grounds, "get");
    cells.touch(box(10, 10, 20, 20));
    // The grounds within a few bins of the box, not the 4000 of the city.
    expect(reads.mock.calls.length).toBeLessThan(40);
  });
});
