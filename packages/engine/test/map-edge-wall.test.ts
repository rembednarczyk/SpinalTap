import { describe, expect, it } from "vitest";
import { type MapBuilding, facadeFrame, hiddenWall } from "../src/renderer/mapcity/facade-frame";
import { cleanRing } from "../src/renderer/mapcity/polygon";
import { LUBLIN_CHUNKS } from "../../sim/src/content/lublin";
import { TerrainEntries, type TerrainEntry } from "../src/renderer/mapcity/terrain-index";

/** A level terrain at (x, 0), 100 m square. */
const level = (x: number): TerrainEntry => ({
  grid: { originX: x, originZ: 0, cell: 100, cols: 2, rows: 2, heights: [0, 0, 0, 0] },
  open: undefined,
  bounds: { minX: x, maxX: x + 100, minZ: 0, maxZ: 100 },
  mesh: null,
});

/** Two terrains side by side, from x 0 to 200: the map's edge runs round them, not between them. */
const westEdge = (): TerrainEntries => {
  const t = new TerrainEntries();
  t.set(1, level(0));
  t.set(2, level(100));
  return t;
};

/** A house cut by the importer at the map's edge x = 0 (G-556), its west wall on it to 0.1 m. */
const cutHouse: MapBuilding = {
  id: 7,
  ring: cleanRing([
    { x: 0.1, z: 40 },
    { x: 12, z: 40 },
    { x: 12, z: 52 },
    { x: -0.05, z: 52 },
  ]),
  base: 0,
  foot: 0,
  height: 13,
  levels: 4,
  use: "residential",
  look: 1241,
};

describe("a wall on the map's edge (G-556)", () => {
  it("is found on a side of a terrain with no terrain past it, not inside one or between two", () => {
    const t = westEdge();
    expect(t.onMapEdge({ x: 0.1, z: 40 }, { x: -0.05, z: 52 })).toBe(true);
    expect(t.onMapEdge({ x: 5, z: 40 }, { x: 5, z: 52 })).toBe(false);
    expect(t.onMapEdge({ x: 100, z: 40 }, { x: 100, z: 52 })).toBe(false);
    expect(t.onMapEdge({ x: 0, z: 90 }, { x: 0, z: 120 })).toBe(false);
  });

  it("stands blind and drawn whole: no windows, no signs, and nothing past it hides it", () => {
    const t = westEdge();
    const f = facadeFrame(cutHouse, () => null, () => null, (a, c) => t.onMapEdge(a, c));
    const edge = f.walls.filter((w) => Math.max(w.a.x, w.b.x) < 1);
    expect(edge).toHaveLength(1);
    expect(edge[0]).toMatchObject({ blind: true, bay: 0, edge: true });
    expect(hiddenWall(f, edge[0]!)).toBe(false);
    for (const w of f.walls.filter((x) => x !== edge[0])) expect(w.blind).toBe(false);
    // Without the map's edge the same wall has windows, as before.
    expect(facadeFrame(cutHouse, () => null).walls.every((w) => !w.blind && w.bay > 0)).toBe(true);
  });

  it("finds the cut walls of Lublin on its edge: the seminary's south (z -470), w66325031's west (x -500), and no wall of a whole building", () => {
    const t = new TerrainEntries();
    LUBLIN_CHUNKS.forEach((c, i) => t.set(i + 1, { grid: c.terrain, open: undefined, bounds: c.bounds, mesh: null }));
    const edgeWalls = (id: string) => {
      const b = LUBLIN_CHUNKS.flatMap((c) => c.buildings).find((x) => x.id === id)!;
      const ring = Array.from({ length: b.outline.length / 2 }, (_, k) => ({ x: b.x + b.outline[2 * k]!, z: b.z + b.outline[2 * k + 1]! }));
      return ring.flatMap((a, k) => (t.onMapEdge(a, ring[(k + 1) % ring.length]!) ? [[a, ring[(k + 1) % ring.length]!]] : []));
    };
    // Pałac Ordynacki (w66335239), cut at z -240 until Bernardyńska (ADR-0114, 20.12) took the seam; the seminary
    // w107044035, cut on Bernardyńska's south edge (z -470) after it, is whole in zamojska-0-1 since Zamojska (20.12).
    expect(edgeWalls("w66335239")).toEqual([]);
    expect(edgeWalls("w107044035")).toEqual([]);
    // Cicha 8 (w55897093) was cut at x -200 until Chopina (ADR-0114, 18.12) took it in whole; the map's west edge is x -500.
    expect(edgeWalls("w66325031").map(([a, c]) => [a!.x, c!.x])).toEqual([[-500, -500]]);
    expect(edgeWalls("w55897093")).toEqual([]);
    // The Brigittines' church, whole in Krakowskie: no wall on the edge.
    expect(edgeWalls("w66264082")).toEqual([]);
    // Only the 38 buildings the importer cut there (G-556) have one. The 38th is the part of VIVO's
    // garage past the mall, over the street (G-662), cut at x 1120; the whole garage w173070505,
    // under the mall too, was one until it stopped being a solid (G-600).
    expect(edgeWalls("T-261/garaz-vivo").map(([a, c]) => [a!.x, c!.x])).toEqual([[1120, 1120]]);
    // Five more since Podzamcze's row north of z 580 (23.11): the houses cut on its north edge, z 790.
    for (const id of ["w181329779", "w181329804", "w181329806", "w227665924", "w227665919"]) expect(edgeWalls(id).map(([a, c]) => [a!.z, c!.z])).toEqual([[790, 790]]);
    // Nine fewer since Dolina Czechówki (ADR-0114 E5, 16.12): Krakowskie's north edge (x 100..460),
    // Stare Miasto's (x 460..520) and Podzamcze's west edge (x 520, z 160..790) are seams now, not the map's edge.
    // Three fewer net since Podwale (ADR-0114, 17.12): Stare Miasto's east edge (x 760) and Podzamcze's south (z 160, x 760..1120)
    // are seams; Podwale's own south (z -240) and east (x 1120) edges are the map's. One more since VIVO's piece in
    // Podzamcze, r5601275/1, is drawn beside r5601275 in Podwale (T-395), both cut at x 1120. One more net since
    // Chopina (ADR-0114, 18.12): Krakowskie's west edge (x -200) is a seam; Chopina's west (x -500), south (z -270)
    // and north (z 160, west of x -200) edges are the map's.
    // Two fewer net since Niecała (ADR-0114, 17.12): Krakowskie's north edge (z 160, x -200..100) is a seam now
    // (five cut houses fewer); Niecała's own west (x -200) and north (z 790) edges are the map's: w55897072,
    // w180736904 and w631536656.
    for (const id of ["w55897072", "w180736904"]) expect(edgeWalls(id).every(([a, c]) => a!.x === -200 && c!.x === -200)).toBe(true);
    expect(edgeWalls("w631536656").map(([a, c]) => [a!.z, c!.z])).toEqual([[790, 790]]);
    // Six more net since Narutowicza (ADR-0114, 20.12): Krakowskie's south edge (z -270, x -200..460) is a seam
    // (four cut buildings fewer); Narutowicza's own west (x -200), south (z -520) and east (x 460) edges are the map's (ten).
    // XVI LO (w66330436), cut at x 460 until Bernardyńska (20.12) took the seam.
    expect(edgeWalls("w66330436")).toEqual([]);
    // Seven fewer net since Bernardyńska (ADR-0114, 20.12): Stare Miasto's south edge (z -240, x 460..760) and Narutowicza's
    // east (x 460, z -470..-270) are seams; Bernardyńska's own south (z -470) and east (x 760) edges are the map's.
    // Eleven more net since Zamojska and Al. Unii (ADR-0114, 20.12): Bernardyńska's south edge is a seam; their own west
    // (x 540), south (z -940) and east (x 1000, 1020) edges are the map's.
    expect(LUBLIN_CHUNKS.flatMap((c) => c.buildings).filter((b) => edgeWalls(b.id).length > 0)).toHaveLength(41);
  });
});
