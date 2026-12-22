import { WORLD_SCENERY, WORLD_SCENERY_CATALOG } from "@seki/sim";
import { describe, expect, it } from "vitest";
import { landmarkAt } from "../src/renderer/mapcity/landmarks";
import type { BuildingEntry, MapEntries } from "../src/renderer/mapcity/map-entries";
import { MAP_CELL } from "../src/renderer/mapcity/map-index";
import { NAME_ROWS, NameRows } from "../src/renderer/mapcity/name-rows";

/**
 * #1349, round 2: the names atlas's rows (60 for names, 28 before) hold every name within 120 m
 * of the player in the Old Town, the densest names of the city (27-31 in the Rynek and on
 * Grodzka), so the plaques there do not change as the player crosses the 128 m cells' borders.
 */

/** The city's buildings as the map city enters them: their boxes and their landmarks. */
const ENTRIES = {
  buildings: new Map(
    WORLD_SCENERY.flatMap((s, i) => {
      if (s.view.kind !== "building") return [];
      const view = s.view;
      const xs = view.outline.map((p) => p.x + s.at.x);
      const zs = view.outline.map((p) => p.z + s.at.z);
      const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
      return [[i, { view, bounds, landmark: landmarkAt(s.at.x, s.at.z, view.outline.length) } as unknown as BuildingEntry] as const];
    }),
  ),
} as unknown as MapEntries;

const NAMED = [...ENTRIES.buildings.values()].flatMap((e) => (e.view.name && !e.landmark ? [{ name: e.view.name, x: (e.bounds.minX + e.bounds.maxX) / 2, z: (e.bounds.minZ + e.bounds.maxZ) / 2 }] : []));
const chosenAt = (x: number, z: number): NameRows => {
  const rows = new NameRows(ENTRIES);
  rows.focus(x, z);
  return rows;
};

describe("the Old Town's plaques across the 128 m cells' borders (#1349)", () => {
  it("keeps every name within 120 m on both sides of each border", () => {
    const old = WORLD_SCENERY_CATALOG.chunks().filter((c) => c.id.startsWith("stare-miasto"));
    const minX = Math.min(...old.map((c) => c.bounds.minX));
    const maxX = Math.max(...old.map((c) => c.bounds.maxX));
    const minZ = Math.min(...old.map((c) => c.bounds.minZ));
    const maxZ = Math.max(...old.map((c) => c.bounds.maxZ));
    const crossings: [number, number, number, number][] = [];
    for (let x = Math.ceil(minX / MAP_CELL) * MAP_CELL; x <= maxX; x += MAP_CELL) for (let z = minZ + 16; z < maxZ; z += 32) crossings.push([x, z, 1, 0]);
    for (let z = Math.ceil(minZ / MAP_CELL) * MAP_CELL; z <= maxZ; z += MAP_CELL) for (let x = minX + 16; x < maxX; x += 32) crossings.push([x, z, 0, 1]);
    expect(crossings.length).toBeGreaterThan(40);
    let densest = 0;
    const changed: string[] = [];
    for (const [x, z, dx, dz] of crossings) {
      const [a, b] = [chosenAt(x - dx, z - dz), chosenAt(x + dx, z + dz)];
      const near = [...new Set(NAMED.filter((n) => Math.hypot(n.x - x, n.z - z) < 120).map((n) => n.name))];
      densest = Math.max(densest, near.length);
      for (const n of near) if (!a.allows(n) || !b.allows(n)) changed.push(`(${x}; ${z}) ${n}`);
    }
    // The Rynek's 31 names by (604; 0) are more than the 28 rows names had before.
    expect(densest).toBeGreaterThan(28);
    expect(changed).toEqual([]);
    expect(densest).toBeLessThanOrEqual(NAME_ROWS);
  });
});
