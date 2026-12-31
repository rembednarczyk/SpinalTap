def edit(p,rs):
    s=open(p).read()
    for a,b in rs:
        assert s.count(a)==1,(p,s.count(a),a); s=s.replace(a,b)
    open(p,'w').write(s)
p='/home/user/SpinalTap/.claude/worktrees/schody3/packages/engine/src/renderer/mapcity/terrain-fine.ts'
s=open(p).read()
i=s.index('/**\n * A cell of the terrain with finer heights of its own (G-849'); j=s.index('/** A small integer for a cell')
s=s[:i]+'''/** A square of a cell with finer heights: its corner and its side, in the cell's parts. */
export interface FineSquare {
  readonly i: number;
  readonly j: number;
  readonly side: number;
}

/**
 * How far off the finer heights a square laid whole may lie (m). A flight's ground is level across it and climbs evenly along
 * it: drawn whole in its finest parts it cost a phone 180 thousand triangles, most of them in one plane. Under the thinnest of
 * the surfaces' lifts, so no terrain shows through what is laid on it, nor a gap where a larger square meets smaller ones.
 */
export const FLAT_WITHIN = 0.005;

/** The squares of the finer heights `own` (`parts` a side) from (i, j), `side` parts wide, as large as each lies in two triangles cut corner to corner (Pattern: a restricted quadtree of a terrain's level of detail). */
export const fineSquares = (own: readonly number[], parts: number, i: number, j: number, side: number): FineSquare[] => {
  const y = (p: number, q: number) => own[q * (parts + 1) + p]!;
  const flat = (): boolean => {
    const [a, b, c, d] = [y(i, j), y(i + side, j), y(i + side, j + side), y(i, j + side)];
    for (let q = 0; q <= side; q++)
      for (let p = 0; p <= side; p++) {
        const [fx, fz] = [p / side, q / side];
        const laid = fx >= fz ? a + fx * (b - a) + fz * (c - b) : a + fz * (d - a) + fx * (c - d);
        if (Math.abs(laid - y(i + p, j + q)) > FLAT_WITHIN) return false;
      }
    return true;
  };
  if (side % 2 === 1 || flat()) return side % 2 === 1 && side > 1 ? Array.from({ length: side * side }, (_, k) => ({ i: i + (k % side), j: j + Math.floor(k / side), side: 1 })) : [{ i, j, side }];
  const half = side / 2;
  return [0, half].flatMap((q) => [0, half].flatMap((p) => fineSquares(own, parts, i + p, j + q, half)));
};

/**
 * A cell of the terrain with finer heights of its own (G-849, `FineCells`), drawn in its squares (`fineSquares`), each
 * cut corner to corner as the grid's other cells are, the largest the drape's cell of side `most` (m). Its points on an edge shared with a
 * plain cell lie on that cell's edge, so the two meet with no gap.
 */
export const planFineCell = (sink: MeshSink, grid: TerrainGrid, col: number, row: number, h: (x: number, z: number) => number, normal: (x: number, z: number) => Vec, color: Rgba, meta: readonly [number, number], most: number): void => {
  const parts = grid.fine?.parts ?? 1;
  const own = grid.fine!.cells.get(row * (grid.cols - 1) + col)!;
  const side = grid.cell / parts;
  const up = { x: 0, y: 1, z: 0 };
  const known = new Map<number, number>();
  const at = (i: number, j: number): number => {
    const k = j * (parts + 1) + i;
    let v = known.get(k);
    if (v === undefined) {
      const [x, z] = [grid.originX + (col * parts + i) * side, grid.originZ + (row * parts + j) * side];
      known.set(k, (v = vertex(sink, { x, y: h(x, z), z }, normal(x, z), color, [x, z], meta)));
    }
    return v;
  };
  const wide = Math.min(parts, Math.max(1, Math.round(most / side)));
  for (let j = 0; j < parts; j += wide)
    for (let i = 0; i < parts; i += wide)
      for (const q of fineSquares(own, parts, i, j, wide)) {
        const [a, b, c, d] = [at(q.i, q.j), at(q.i + q.side, q.j), at(q.i + q.side, q.j + q.side), at(q.i, q.j + q.side)];
        face(sink, a, b, c, up);
        face(sink, a, c, d, up);
      }
};

/**
 * The terrains' cells with finer heights as the drape cuts them, on its world grid of `cell`: laid
 * straight across such a cell, a lawn or a path let the terrain's own finer points up through it
 * (0.28 m by the castle's stairs, G-849).
 */
export interface DrapeFine {
  /** The squares the drape's cell (i, k) is cut into, as the terrain there (`fineSquares`), in metres from its corner, or none: the cell is laid whole. */
  readonly at: (i: number, k: number) => readonly FineSquare[] | undefined;
}

'''+s[j:]
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('  const cells = new Map<number, number>();','  // A cell\'s squares are told the first time a piece is laid on it.\n  const cells = new Map<number, (() => FineSquare[])[]>();\n  const told = new Map<number, readonly FineSquare[]>();')
r('for (const own of g.fine?.cells.keys() ?? []) {','const wide = Math.min(g.fine!.parts, parts);\n    const [part, scale] = [g.cell / g.fine!.parts, Math.round(g.cell / g.fine!.parts / (cell / parts))];\n    void scale;\n    for (const [own, heights] of g.fine?.cells ?? []) {')
r('cells.set(cellKey(i0 + p, k0 + q), parts);','''{
        const key = cellKey(i0 + p, k0 + q);
        // Where in the drape's cell the grid's own begins: 0, or half of it for a grid of 1.25 m.
        const [dx, dz] = [g.originX + col * g.cell - i0 * cell, g.originZ + row * g.cell - k0 * cell].map((d) => Math.max(0, d));
        const squares = () => fineSquares(heights, g.fine!.parts, p * wide, q * wide, wide).map((f) => ({ i: dx! + (f.i - p * wide) * part, j: dz! + (f.j - q * wide) * part, side: f.side * part }));
        cells.set(key, [...(cells.get(key) ?? []), squares]);
      }''')
s=s.replace('\n    void scale;','').replace('const [part, scale] = [g.cell / g.fine!.parts, Math.round(g.cell / g.fine!.parts / (cell / parts))];','const part = g.cell / g.fine!.parts;')
r('return cells.size > 0 ? { at: (i, k) => cells.get(cellKey(i, k)) } : null;','''if (cells.size === 0) return null;
  const at = (i: number, k: number): readonly FineSquare[] | undefined => {
    const key = cellKey(i, k);
    const known = told.get(key);
    if (known || !cells.has(key)) return known;
    const squares = cells.get(key)!.flatMap((f) => f());
    // A cell with a part of it in a grid's plain cells: those in squares of the finer cell's side.
    const free = Math.min(...squares.map((q) => q.side), cell / 2);
    const covered = squares.reduce((s, q) => s + q.side * q.side, 0);
    if (covered < cell * cell - 1e-6) for (let z = 0; z < cell - 1e-9; z += free) for (let x = 0; x < cell - 1e-9; x += free) if (!squares.some((q) => x > q.i - 1e-9 && x < q.i + q.side - 1e-9 && z > q.j - 1e-9 && z < q.j + q.side - 1e-9)) squares.push({ i: x, j: z, side: free });
    told.set(key, squares);
    return squares;
  };
  return { at };''')
i=s.index('/** The pieces of the convex `poly` in the')
s=s[:i]+'''/** The pieces of the convex `poly` in the `squares` of the cell from the corner (x0, z0), each with its square's corner. */
export const eachPart = (poly: readonly P2[], x0: number, z0: number, squares: readonly FineSquare[], put: (piece: readonly P2[], x: number, z: number) => void): void => {
  const b = boundsOf(poly);
  for (const { i, j, side } of squares) {
    const [west, south] = [x0 + i, z0 + j];
    const [east, north] = [west + side, south + side];
    if (b.maxX <= west || b.minX >= east || b.maxZ <= south || b.minZ >= north) continue;
    const strip = clipConvex(clipConvex(poly, (a) => a.x - west, (a) => ({ x: west, z: a.z })), (a) => east - a.x, (a) => ({ x: east, z: a.z }));
    put(clipConvex(clipConvex(strip, (a) => a.z - south, (a) => ({ x: a.x, z: south })), (a) => north - a.z, (a) => ({ x: a.x, z: north })), west, south);
  }
};
'''
s=s.replace('import { type P2, clipConvex } from "./polygon";','import { type P2, boundsOf, clipConvex } from "./polygon";')
open(p,'w').write(s)
edit('/home/user/SpinalTap/.claude/worktrees/schody3/packages/engine/src/renderer/mapcity/ground-plan.ts',[
('i / sub, j / sub, h, normal, TERRAIN, meta)','i / sub, j / sub, h, normal, TERRAIN, meta, DRAPE_GRID)'),
('''        const parts = on.fine?.at(i, k);
        if (parts) eachPart(cell, x0, z0, grid / parts, parts, halve);''','''        const squares = on.fine?.at(i, k);
        if (squares) eachPart(cell, x0, z0, squares, halve);'''),
('''/** The side of the drape's triangles at (x, z): the grid's, a part's in a cell with finer heights (G-849). */
const sideAt = (h: HeightAt, x: number, z: number): number => DRAPE_GRID / (h.fine?.at(Math.floor(x / DRAPE_GRID), Math.floor(z / DRAPE_GRID)) ?? 1);''','''/** The side of the drape's triangles at (x, z): the grid's, a square's in a cell with finer heights (G-849). */
const sideAt = (h: HeightAt, x: number, z: number): number => {
  const [i, k] = [Math.floor(x / DRAPE_GRID), Math.floor(z / DRAPE_GRID)];
  const [dx, dz] = [x - i * DRAPE_GRID, z - k * DRAPE_GRID];
  return h.fine?.at(i, k)?.find((q) => dx >= q.i && dx < q.i + q.side && dz >= q.j && dz < q.j + q.side)?.side ?? DRAPE_GRID;
};'''),
])
