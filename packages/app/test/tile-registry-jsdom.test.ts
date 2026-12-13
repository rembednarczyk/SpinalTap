// @vitest-environment jsdom
import { MAP_TILE_DRAW_RADIUS, mapTilesWithin } from "@seki/core";
import { describe, expect, it } from "vitest";

describe("the tile registry's fixture in a page's environment (G-1291)", () => {
  it("loads under jsdom and reads the map's tiles on disk: the registry round the start holds the start's tiles", async () => {
    // The page's own address, against which Vite resolves a `new URL(…, import.meta.url)` in a web transform.
    expect(window.location.protocol).toBe("http:");
    // Loaded in the test, so a fixture that cannot read the disk here fails it, not the file's import.
    const { INDEX, START, round } = await import("../../sim/test/fixtures/tile-registry");
    const near = mapTilesWithin(INDEX, START.x, START.z, MAP_TILE_DRAW_RADIUS);
    const registry = round(START);
    expect([near.length > 0, near.filter((id) => !registry.has(id))]).toEqual([true, []]);
  });
});
