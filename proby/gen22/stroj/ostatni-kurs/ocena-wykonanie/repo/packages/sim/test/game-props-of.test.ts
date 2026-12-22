import { describe, expect, it } from "vitest";
import { MAP_CHUNKS, WORLD_CHUNKS, clearedBuilding, gamePropsOf } from "../src";

/**
 * A chunk's props of the game's own (ADR-0115 B2): what the city map's game layer is made of, without
 * the map's buildings' solids of every chunk that a chunk's `props` makes.
 */
describe("a chunk's own props of the game (ADR-0115 B2)", () => {
  it("are the end of each chunk's props, the same objects, after the map's buildings, which are neither blocks nor water", () => {
    let own = 0;
    for (const c of WORLD_CHUNKS) {
      const tail = gamePropsOf(c.id);
      const head = c.props.length - tail.length;
      const map = MAP_CHUNKS.find((m) => m.id === c.id);
      expect(head, c.id).toBe(map ? map.buildings.filter((b) => !clearedBuilding(b)).length : 0);
      expect(
        tail.every((p, i) => p === c.props[head + i]),
        c.id,
      ).toBe(true);
      // The city map's layer takes blocks and water only: the map's buildings give it nothing.
      expect(c.props.slice(0, head).filter((p) => p.view.kind === "block" || p.view.kind === "water")).toEqual([]);
      own += tail.length;
    }
    expect(own).toBeGreaterThan(400);
    // Each prop in one chunk only: W-3's in its own, not again in the map's chunk under it.
    expect(new Set(WORLD_CHUNKS.flatMap((c) => gamePropsOf(c.id))).size).toBe(own);
    expect(gamePropsOf("no-such-chunk")).toEqual([]);
  });

  it("reads no chunk's content", () => {
    const read: string[] = [];
    // The table's own chunks spied on, and put back: the sim's test files share a worker's modules.
    const kept = WORLD_CHUNKS.flatMap((c) =>
      (["props", "street", "rooms"] as const).flatMap((key) => {
        const d = Object.getOwnPropertyDescriptor(c, key);
        if (!d) return [];
        const get = d.get ?? (() => d.value as unknown);
        Object.defineProperty(c, key, { configurable: true, enumerable: true, get: () => (read.push(`${key}:${c.id}`), get.call(c)) });
        return [[c, key, d] as const];
      }),
    );
    try {
      for (const c of WORLD_CHUNKS) gamePropsOf(c.id);
    } finally {
      for (const [c, key, d] of kept) Object.defineProperty(c, key, d);
    }
    expect(read).toEqual([]);
  });
});
