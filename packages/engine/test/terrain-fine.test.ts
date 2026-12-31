import { type GroundSurface, type TerrainGrid, type ViewDescriptor, terrainHeightAt } from "@seki/core";
import { SHAPED_TERRAIN } from "@seki/sim";
import { LUBLIN_CHUNKS, groundView } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { drawnPavingOf } from "../src/renderer/drones/patrol-paving";
import { planGround } from "../src/renderer/mapcity/cell-ground";
import { DRAPE_GRID, SURFACE_LIFT, drapeHeightAt, finerGround, planTerrain } from "../src/renderer/mapcity/ground-plan";
import { MapEntries } from "../src/renderer/mapcity/map-entries";
import { type P2, boundsOf, cleanRing, triangulate } from "../src/renderer/mapcity/polygon";
import { LAID_WITHIN, TERRAIN_WITHIN, drapeFine, fineSquares } from "../src/renderer/mapcity/terrain-fine";
import { MeshSink } from "../src/renderer/mesh-sink";

/** Terrain drawn with finer heights in some cells (G-849): `cell` m cells, 4 x 4 of them, two side by side in 2 x 2 parts. */
const gridOf = (cell: number): TerrainGrid => {
  const heights = Array.from({ length: 25 }, (_, i) => Math.sin(i * 1.3));
  const plain: TerrainGrid = { originX: 0, originZ: 0, cell, cols: 5, rows: 5, heights };
  const own = (c: number, r: number) => Array.from({ length: 9 }, (_, k) => terrainHeightAt(plain, (c + (k % 3) / 2) * cell, (r + Math.floor(k / 3) / 2) * cell) + (k === 4 ? 1 : 0));
  return { ...plain, fine: { parts: 2, cells: new Map([[1 * 4 + 1, own(1, 1)], [1 * 4 + 2, own(2, 1)]]) } };
};

const upTriangles = (sink: MeshSink) => {
  const p = (i: number) => ({ x: sink.positions[i * 3]!, y: sink.positions[i * 3 + 1]!, z: sink.positions[i * 3 + 2]! });
  const out: { a: ReturnType<typeof p>; b: ReturnType<typeof p>; c: ReturnType<typeof p>; area: number }[] = [];
  for (let i = 0; i + 2 < sink.indices.length; i += 3) {
    const [a, b, c] = [p(sink.indices[i]!), p(sink.indices[i + 1]!), p(sink.indices[i + 2]!)];
    const area = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2;
    if (area > 1e-9) out.push({ a, b, c, area });
  }
  return out;
};

describe("the terrain's cells with finer heights, drawn (G-849)", () => {
  // At 10 m the plain cells are themselves drawn in two parts a side.
  it.each([2.5, 10])("covers a grid of %f m cells once, on the ground's own heights, the raised points too", (cell) => {
    const g = gridOf(cell);
    const sink = new MeshSink();
    planTerrain(sink, g);
    const tris = upTriangles(sink);
    expect(tris.reduce((s, t) => s + t.area, 0)).toBeCloseTo((4 * cell) ** 2, 6);
    for (const t of tris) for (const v of [t.a, t.b, t.c]) expect(v.y).toBeCloseTo(terrainHeightAt(g, v.x, v.z), 9);
    const corners = tris.flatMap((t) => [t.a, t.b, t.c]);
    for (const c of [1.5, 2.5]) expect(corners.some((v) => v.x === c * cell && v.z === 1.5 * cell)).toBe(true);
    // Eight triangles a cell of two parts a side.
    const inFine = tris.filter((t) => [t.a, t.b, t.c].every((v) => v.x >= cell && v.x <= 3 * cell && v.z >= cell && v.z <= 2 * cell));
    expect(inFine).toHaveLength(16);
  });
});

/** The height of the triangles drawn in `sink` over (x, z), the highest, null off them; each triangle lies in one 5 m cell. */
const drawnAt = (sink: MeshSink): ((x: number, z: number) => number | null) => {
  const cells = new Map<string, ReturnType<typeof upTriangles>>();
  const key = (x: number, z: number) => `${Math.floor(x / 5)},${Math.floor(z / 5)}`;
  for (const t of upTriangles(sink)) {
    const k = key((t.a.x + t.b.x + t.c.x) / 3, (t.a.z + t.b.z + t.c.z) / 3);
    cells.set(k, [...(cells.get(k) ?? []), t]);
  }
  return (x, z) => {
    let top: number | null = null;
    for (const { a, b, c } of cells.get(key(x, z)) ?? []) {
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      const wa = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d;
      const wb = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
      if (wa < -1e-6 || wb < -1e-6 || wa + wb > 1 + 1e-6) continue;
      const y = wa * a.y + wb * b.y + (1 - wa - wb) * c.y;
      top = top === null ? y : Math.max(top, y);
    }
    return top;
  };
};

const PLAIN: readonly GroundSurface[] = ["road", "sidewalk", "square", "cobble", "footway", "grass", "rail"];
const boundsOfGrid = (g: TerrainGrid) => ({ minX: g.originX, maxX: g.originX + (g.cols - 1) * g.cell, minZ: g.originZ, maxZ: g.originZ + (g.rows - 1) * g.cell });
const entriesOn = (grids: readonly TerrainGrid[], pieces: readonly { readonly surface: GroundSurface; readonly ring: readonly P2[] }[]): MapEntries => {
  const e = new MapEntries();
  grids.forEach((grid, i) => e.terrains.set(i + 1, { grid, open: undefined, bounds: boundsOfGrid(grid), mesh: null }));
  pieces.forEach((p, i) => e.addGround(1000 + i, { ...p, y: 0, bounds: boundsOf(p.ring), cell: "" }));
  return e;
};
const laid = (e: MapEntries): MeshSink => {
  const sink = new MeshSink();
  for (const id of e.grounds.keys()) planGround(sink, new MeshSink(), e, id);
  return sink;
};
const terrainMesh = (g: TerrainGrid): MeshSink => {
  const sink = new MeshSink();
  planTerrain(sink, g);
  return sink;
};

describe("the paving laid over the terrain's cells with finer heights (G-849)", () => {
  // The middle of each finer cell stands 1 m up; the lawn's edges cut its cells askew.
  const lawn: P2[] = [{ x: 0.4, z: 0.3 }, { x: 9.7, z: 0.9 }, { x: 9.2, z: 9.6 }, { x: 0.8, z: 8.9 }];
  const g = gridOf(2.5);

  it("lies its lift over the terrain drawn, all over the lawn, once", () => {
    const e = entriesOn([g], [{ surface: "grass", ring: lawn }]);
    const sink = laid(e);
    const [terrain, grass] = [drawnAt(terrainMesh(g)), drawnAt(sink)];
    let read = 0;
    for (let x = 0.05; x < 10; x += 0.13) {
      for (let z = 0.05; z < 10; z += 0.13) {
        const y = grass(x, z);
        if (y === null) continue;
        read++;
        expect(y - terrain(x, z)!, `${x},${z}`).toBeCloseTo(SURFACE_LIFT.grass, 6);
      }
    }
    expect(read).toBeGreaterThan(4000);
    const area = Math.abs(lawn.reduce((s, p, i) => s + p.x * lawn[(i + 1) % 4]!.z - lawn[(i + 1) % 4]!.x * p.z, 0)) / 2;
    expect(upTriangles(sink).reduce((s, t) => s + t.area, 0)).toBeCloseTo(area, 6);
  });

  it("is read at the same height by the drones' pools and the mesh-free query", () => {
    const ground = (x: number, z: number) => terrainHeightAt(g, x, z);
    const at = { x: 0, y: 0, z: 0 };
    const items: { view: ViewDescriptor; at: typeof at }[] = [{ view: { kind: "terrain", grid: g }, at }, { view: { kind: "ground", surface: "grass", outline: lawn }, at }];
    const grass = drawnAt(laid(entriesOn([g], [{ surface: "grass", ring: lawn }])));
    const paving = drawnPavingOf(items, ground, () => -5);
    for (const [x, z] of [[3.75, 3.75], [3.4, 3.1], [6.6, 4.2], [1.2, 1.9]] as const) {
      expect(drapeHeightAt(lawn, triangulate(lawn), finerGround(items, ground), SURFACE_LIFT.grass, x, z)).toBeCloseTo(grass(x, z)!, 6);
      expect(paving(x, z)).toBeCloseTo(grass(x, z)!, 6);
    }
  });

  it("is read on the ground itself in the cell a breakline crosses, on the drape's triangles in the others (G-971)", () => {
    // A bowl: the triangles run over it between the drape's corners.
    const bowl = (x: number, z: number) => (x - 5) ** 2 + (z - 5) ** 2;
    const h = Object.assign(bowl, { breaks: { cell: DRAPE_GRID, at: (i: number, k: number) => (i === 2 && k === 1 ? [[]] : undefined) } }) as unknown as Parameters<typeof drapeHeightAt>[2];
    const over = (x: number, z: number) => drapeHeightAt(lawn, triangulate(lawn), h, 0, x, z)! - bowl(x, z);
    expect(over(6.1, 3.4)).toBeCloseTo(0, 9);
    for (const [x, z] of [[1.1, 3.4], [6.1, 6.1], [3.6, 3.4]] as const) expect(over(x, z), `${x},${z}`).toBeGreaterThan(1);
  });

  it("keeps a road's line over the terrain drawn, across a raised cell", () => {
    const e = entriesOn([g], []);
    const line = [{ x: 0.5, z: 3.75 }, { x: 9.5, z: 3.75 }];
    e.addGround(7, { surface: "road", marking: "edge", ring: line, y: 0, bounds: boundsOf(line), cell: "" });
    const [paint, terrain] = [drawnAt(laid(e)), drawnAt(terrainMesh(g))];
    const over: number[] = [];
    for (let x = 0.6; x < 9.5; x += 0.1) over.push(paint(x, 3.75)! - terrain(x, 3.75)!);
    expect(Math.min(...over)).toBeGreaterThan(0.01);
    expect(Math.max(...over) - Math.min(...over)).toBeLessThan(1e-6);
  });

  it("forgets a terrain's finer cells with the terrain, and takes a new one's", () => {
    const plain: TerrainGrid = { ...g, fine: undefined };
    const e = entriesOn([plain], []);
    expect(e.terrains.fine()).toBeNull();
    e.terrains.set(1, { grid: g, open: undefined, bounds: boundsOfGrid(g), mesh: null });
    expect(e.terrains.fine()!.at(1, 1)).toHaveLength(4);
    // Kept between two reads: a drape asks for it every piece of ground.
    expect(e.terrains.fine()).toBe(e.terrains.fine());
    e.terrains.delete(1);
    expect(e.terrains.fine()).toBeNull();
    e.terrains.set(1, { grid: g, open: undefined, bounds: boundsOfGrid(g), mesh: null });
    expect(e.terrains.fine()).not.toBeNull();
    e.terrains.clear();
    expect(e.terrains.fine()).toBeNull();
  });

  it("cuts the drape's cells of a grid of 5 m too, and none the drape is as fine as", () => {
    const at = (cell: number, parts: number, originX = 0) => drapeFine([{ ...gridOf(cell), originX, fine: { parts, cells: new Map([[1 * 4 + 2, []]]) } }], DRAPE_GRID);
    expect(at(5, 2)).toBeNull();
    expect(at(2.5, 1)).toBeNull();
    const wide = at(5, 4, -20)!;
    // The cell in column 2 and row 1 of 5 m from x = -20: x -10 to -5, z 5 to 10.
    for (let i = -9; i <= 5; i++) for (let k = -2; k <= 6; k++) expect(wide.at(i, k) !== undefined, `${i},${k}`).toBe((i === -4 || i === -3) && (k === 2 || k === 3));
    expect(at(2.5, 3)!.at(2, 1)).toHaveLength(9);
    // A grid of 1.25 m, two cells a side in one of the drape's: its column 2 and row 1, x -7.5 to -6.25 and z 1.25 to 2.5, lie in the drape's (-3, 0).
    const narrow = at(1.25, 2, -10)!;
    for (let i = -9; i <= 5; i++) for (let k = -2; k <= 6; k++) expect(narrow.at(i, k) !== undefined, `${i},${k}`).toBe(i === -3 && k === 0);
  });

  it("covers the terrain everywhere on Podzamcze's chunk with the castle's stairs", () => {
    const c = LUBLIN_CHUNKS.find((k) => k.id === "podzamcze-1-0")!;
    const pieces = c.ground.flatMap((q) => {
      const view = groundView(q);
      if (view.kind !== "ground" || view.deck) return [];
      const ring = cleanRing(view.outline.map((p) => ({ x: p.x, z: p.z })));
      return ring.length >= 3 && PLAIN.includes(view.surface) ? [{ surface: view.surface, ring }] : [];
    });
    const ground = SHAPED_TERRAIN.get(c.id)!;
    const paved = drawnAt(laid(entriesOn([ground], pieces)));
    const terrain = drawnAt(terrainMesh(ground));
    const { originX, originZ, cell, cols, rows, fine } = ground;
    const through: string[] = [];
    let [read, overFine] = [0, 0];
    for (let x = originX + 0.17; x < originX + (cols - 1) * cell; x += 0.4) {
      for (let z = originZ + 0.17; z < originZ + (rows - 1) * cell; z += 0.4) {
        const y = paved(x, z);
        const t = y === null ? null : terrain(x, z);
        if (y === null || t === null) continue;
        read++;
        if (fine!.cells.has(Math.floor((z - originZ) / cell) * (cols - 1) + Math.floor((x - originX) / cell))) overFine++;
        if (t > y) through.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${(t - y).toFixed(2)} m`);
      }
    }
    expect(read).toBeGreaterThan(50_000);
    expect(overFine).toBeGreaterThan(1500);
    expect(through).toEqual([]);
  });
});

describe("the squares a cell with finer heights is laid in (G-2278)", () => {
  const squaresOf = (own: readonly number[], parts: number, i: number, j: number, side: number) => fineSquares(own, parts, i, j, side, LAID_WITHIN);
  const heights = (parts: number, y: (i: number, j: number) => number) => Array.from({ length: (parts + 1) ** 2 }, (_, k) => y(k % (parts + 1), Math.floor(k / (parts + 1))));

  it("is one where the ground lies in two planes, within a millimetre", () => {
    expect([LAID_WITHIN, TERRAIN_WITHIN]).toEqual([0.001, 0.005]);
    expect(squaresOf(heights(8, (i, j) => 0.1 * i - 0.2 * j), 8, 0, 0, 8)).toEqual([{ i: 0, j: 0, side: 8 }]);
    const bump = (d: number) => squaresOf(heights(8, (i, j) => (i === 3 && j === 5 ? d : 0)), 8, 0, 0, 8);
    expect(bump(0.0009)).toHaveLength(1);
    expect(bump(-0.0009)).toHaveLength(1);
    // Down to the four parts round the point, the rest as large as it is flat.
    for (const d of [0.0011, -0.0011]) {
      const s = bump(d);
      expect(s.reduce((a, q) => a + q.side ** 2, 0)).toBe(64);
      expect(s.length).toBeGreaterThan(4);
      expect(s.length).toBeLessThan(25);
      expect(s.filter((q) => q.side === 1 && Math.abs(q.i + 0.5 - 3) < 1 && Math.abs(q.j + 0.5 - 5) < 1)).toHaveLength(4);
    }
  });

  it("covers the cell once from the corner asked, in its parts where they are odd", () => {
    expect(squaresOf(heights(16, (i, j) => (i * j) % 3), 16, 8, 8, 8)).toHaveLength(64);
    expect(squaresOf(heights(3, (i) => i), 3, 0, 0, 3)).toHaveLength(9);
    expect(squaresOf(heights(3, (i, j) => (i * j) % 2), 3, 0, 0, 3)).toHaveLength(9);
  });

  it("is folded along the diagonal the grid's cells are cut on alone, and told from the square's own heights", () => {
    expect(squaresOf(heights(8, (i, j) => Math.max(0, i - j)), 8, 0, 0, 8)).toHaveLength(1);
    expect(squaresOf(heights(8, (i, j) => Math.max(0, j - i)), 8, 0, 0, 8)).toHaveLength(1);
    expect(squaresOf(heights(8, (i, j) => Math.max(0, i + j - 8)), 8, 0, 0, 8).length).toBeGreaterThan(4);
    // Level but in the quarter asked, or bumpy but there.
    for (const [i0, j0] of [[8, 8], [8, 0], [0, 8]] as const) {
      const own = (i: number, j: number) => i >= i0 && i <= i0 + 8 && j >= j0 && j <= j0 + 8;
      expect(squaresOf(heights(16, (i, j) => (own(i, j) ? i + j : (i * j) % 3)), 16, i0, j0, 8)).toEqual([{ i: i0, j: j0, side: 8 }]);
    }
  });

  it("covers a drape's cell once where a grid's finer cell is a quarter of it", () => {
    const quarter = drapeFine([{ ...gridOf(1.25), originX: -10, fine: { parts: 2, cells: new Map([[1 * 4 + 2, heights(2, () => 0)]]) } }], DRAPE_GRID)!.at(-3, 0)!;
    expect([...quarter].sort((p, q) => p.j - q.j || p.i - q.i)).toEqual([[0, 0], [1.25, 0], [0, 1.25], [1.25, 1.25]].map(([i, j]) => ({ i, j, side: 1.25 })));
  });

  /** A slope with a ridge along the grid: its cell laid in squares of several sizes. */
  const ridged = (): TerrainGrid => {
    const parts = 8;
    const at = (x: number, z: number) => 0.1 * x + (Math.abs(x - 5.9375) < 0.01 && Math.abs(z - 3.4375) < 0.01 ? 0.4 : 0);
    const cell = (i: number, j: number) => heights(parts, (p, q) => at(i * 2.5 + (p * 2.5) / parts, j * 2.5 + (q * 2.5) / parts));
    return { originX: 0, originZ: 0, cell: 2.5, cols: 5, rows: 5, heights: Array.from({ length: 25 }, (_, k) => at((k % 5) * 2.5, Math.floor(k / 5) * 2.5)), fine: { parts, cells: new Map([[1 * 4 + 2, cell(2, 1)]]) } };
  };

  it("is the terrain's up to half a centimetre off, where the paving on it is within a millimetre", () => {
    const g = ridged();
    // The vertices of the terrain drawn with a bump `d` high in its finer cell, and the squares the paving there is laid in.
    const drawn = (d: number) => {
      const own = heights(8, (i, j) => (i === 3 && j === 5 ? d : 0));
      const t = { ...g, heights: g.heights.map(() => 0), fine: { parts: 8, cells: new Map([[1 * 4 + 2, own]]) } };
      const sink = new MeshSink();
      planTerrain(sink, t);
      return [sink.vertexCount, drapeFine([t], DRAPE_GRID)!.at(2, 1)!.length] as const;
    };
    const [flat] = drawn(0);
    expect([drawn(0.0009), drawn(0.0049)[0], drawn(0.0049)[1] > 1]).toEqual([[flat, 1], flat, true]);
    expect(drawn(0.0051)[0]).toBeGreaterThan(flat);
  });

  it("shares its corners between the squares, and paving is laid over them as over the terrain", () => {
    const g = ridged();
    const fine = drapeFine([g], DRAPE_GRID)!;
    const squares = fine.at(2, 1)!;
    expect(new Set(squares.map((q) => q.side)).size).toBeGreaterThan(1);
    const count = (t: TerrainGrid) => { const sink = new MeshSink(); planTerrain(sink, t); return sink.vertexCount; };
    const level = { ...g, fine: { parts: 8, cells: new Map([[1 * 4 + 2, heights(8, () => 0)]]) } };
    const own = new Set(squares.flatMap((q) => [[q.i, q.j], [q.i + q.side, q.j], [q.i, q.j + q.side], [q.i + q.side, q.j + q.side]].map((c) => c.join(" "))));
    expect(count(g) - count(level)).toBe(own.size - 4);
    const h = Object.assign((x: number, z: number) => terrainHeightAt(g, x, z), { fine });
    const ring = [{ x: 4.9, z: 2.4 }, { x: 7.6, z: 2.4 }, { x: 7.6, z: 5.1 }, { x: 4.9, z: 5.1 }];
    const tris = triangulate(ring);
    for (const q of squares) for (const [fx, fz] of [[0.3, 0.6], [0.6, 0.3]] as const) {
      const [x, z] = [5 + q.i + fx * q.side, 2.5 + q.j + fz * q.side];
      const y = (p: number, r: number) => h(5 + q.i + p * q.side, 2.5 + q.j + r * q.side);
      const laid = fx >= fz ? y(0, 0) + fx * (y(1, 0) - y(0, 0)) + fz * (y(1, 1) - y(1, 0)) : y(0, 0) + fz * (y(0, 1) - y(0, 0)) + fx * (y(1, 1) - y(0, 1));
      expect(drapeHeightAt(ring, tris, h, 0, x, z), `${x} ${z}`).toBeCloseTo(laid, 9);
    }
  });
});
