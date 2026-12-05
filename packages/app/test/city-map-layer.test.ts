import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "@seki/sim";
import { LUBLIN_MAP_CHUNKS } from "@seki/sim/lublin";
import { buildCityMap } from "../src/city-map";

/*
 * The city map from the map tiles' `map` layer (ADR-0115 B3), the light index the game holds of
 * every tile: the map the chunks' content gives, built without reading any of it, so the content
 * of tiles far from the player need not be in memory for the map tab to show the whole city.
 */

type Chunk = Record<string, unknown>;
const tables = (globalThis as unknown as Record<symbol, { chunks: Chunk[] }>)[Symbol.for("seki.lublin-tables")]!;
/** What a chunk holds besides what the index tells of it. */
const content = (c: Chunk) => Object.keys(c).filter((k) => k !== "id" && k !== "district" && k !== "bounds");

describe("the city map from the map tiles' map layer (ADR-0115 B3)", () => {
  it("builds the map without reading any chunk's content", () => {
    const read: string[] = [];
    const held = tables.chunks.map((c) => content(c).map((k) => [c, k, c[k]] as const)).flat();
    for (const [c, k, v] of held) Object.defineProperty(c, k, { configurable: true, enumerable: true, get: () => (read.push(`${String(c.id)}.${k}`), v) });
    try {
      expect(buildCityMap().buildings?.length).toBeGreaterThan(500);
    } finally {
      for (const [c, k, v] of held) Object.defineProperty(c, k, { configurable: true, enumerable: true, writable: true, value: v });
    }
    expect(read).toEqual([]);
  });

  it("is the map the chunks' content gives, every chunk's in the city's order", () => {
    expect(LUBLIN_MAP_CHUNKS.map((c) => c.id)).toEqual(MAP_CHUNKS.map((c) => c.id));
    expect(LUBLIN_MAP_CHUNKS.some((m) => (MAP_CHUNKS as readonly unknown[]).includes(m))).toBe(false);
    const fromLayer = JSON.stringify(buildCityMap());
    expect(fromLayer).toBe(JSON.stringify(buildCityMap(MAP_CHUNKS)));
  });
});
