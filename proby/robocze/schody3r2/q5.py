def ed(p,pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a,s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
ed('packages/engine/test/terrain-fine.test.ts',[
('''    expect(fineSquares(heights(3, (i) => i), 3, 0, 0, 3)).toHaveLength(9);
''','''    expect(fineSquares(heights(3, (i) => i), 3, 0, 0, 3)).toHaveLength(9);
    expect(fineSquares(heights(3, (i, j) => (i * j) % 2), 3, 0, 0, 3)).toHaveLength(9);
  });

  it("is folded along the diagonal the grid's cells are cut on alone, and told from the square's own heights", () => {
    expect(fineSquares(heights(8, (i, j) => Math.max(0, i - j)), 8, 0, 0, 8)).toHaveLength(1);
    expect(fineSquares(heights(8, (i, j) => Math.max(0, j - i)), 8, 0, 0, 8)).toHaveLength(1);
    expect(fineSquares(heights(8, (i, j) => Math.max(0, i + j - 8)), 8, 0, 0, 8).length).toBeGreaterThan(4);
    // Level but in the quarter asked, or bumpy but there.
    for (const [i0, j0] of [[8, 8], [8, 0], [0, 8]] as const) {
      const own = (i: number, j: number) => i >= i0 && i <= i0 + 8 && j >= j0 && j <= j0 + 8;
      expect(fineSquares(heights(16, (i, j) => (own(i, j) ? i + j : (i * j) % 3)), 16, i0, j0, 8)).toEqual([{ i: i0, j: j0, side: 8 }]);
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

  it("shares its corners between the squares, and paving is laid over them as over the terrain", () => {
    const g = ridged();
    const fine = drapeFine([g], DRAPE_GRID)!;
    const squares = fine.at(2, 1)!;
    expect(new Set(squares.map((q) => q.side)).size).toBeGreaterThan(1);
    const sink = new MeshSink();
    planTerrain(sink, g);
    const own = new Set(squares.flatMap((q) => [[q.i, q.j], [q.i + q.side, q.j], [q.i, q.j + q.side], [q.i + q.side, q.j + q.side]].map((c) => c.join(" "))));
    expect(sink.vertexCount).toBe(25 + own.size);
    const h = Object.assign((x: number, z: number) => terrainHeightAt(g, x, z), { fine });
    const ring = [{ x: 4.9, z: 2.4 }, { x: 7.6, z: 2.4 }, { x: 7.6, z: 5.1 }, { x: 4.9, z: 5.1 }];
    const tris = triangulate(ring);
    for (const q of squares) for (const [fx, fz] of [[0.3, 0.6], [0.6, 0.3]] as const) {
      const [x, z] = [5 + q.i + fx * q.side, 2.5 + q.j + fz * q.side];
      const y = (p: number, r: number) => h(5 + q.i + p * q.side, 2.5 + q.j + r * q.side);
      const laid = fx >= fz ? y(0, 0) + fx * (y(1, 0) - y(0, 0)) + fz * (y(1, 1) - y(1, 0)) : y(0, 0) + fz * (y(0, 1) - y(0, 0)) + fx * (y(1, 1) - y(0, 1));
      expect(drapeHeightAt(ring, tris, h, 0, x, z), `${x} ${z}`).toBeCloseTo(laid, 9);
    }
''')])
ed('packages/sim/test/lamp-hosts-ends.test.ts',[
('''    // Another wall's point half a wall off is another end.
''','''    expect(lampAt(19.8, 10.2, wall("w", 5, 10, 19.992, 10))).toEqual({ x: 19.8, z: 10 });
    expect(lampAt(19.99, 10.2, wall("w", 5, 10, 19.992, 10))).toEqual({ x: expect.closeTo(19.99, 9), z: 10 });
    expect(lampAt(19.98, 10.2, wall("w", 5, 10, 19.98, 10))!.x).toBeCloseTo(19.98 - half, 9);
    // The other stretches of a bent wall have no end of their own.
    expect(lampAt(12.2, 10.05, wall("w", 5, 10, 12, 10, 12, 16))).toEqual({ x: 12, z: expect.closeTo(10.05, 9) });
    // A fence carries no lamp: the wall ends at it.
    expect(lampAt(12.2, 9.8, wall("w", 5, 10, 12, 10), { ...wall("f", 12, 10, 12, 16), kind: "fence" } as LublinBarrierData)!.x).toBeCloseTo(12 - half, 9);
    // Another wall's point half a wall off is another end.
''')])
ed('packages/sim/test/barriers-by-steps.test.ts',[
('''  it("leaves a gate in the line''','''  it("follows the terrace and the cut along the line, wherever it is", () => {
    // The cut runs down along x as the terrace does, 1 m under it.
    const at = [{ x: 100, z: 50 }, { x: 104, z: 50 }];
    const terrace = (x: number, z: number) => 0.3 * x + 0.1 * z;
    const under = (x: number, z: number) => terrace(x, z) - 1;
    const fence = barrierPieces("fence", 2, at, under, "plain", () => false, terrace);
    expect(fence.map((p) => [p.x, p.z])).toEqual([[101, 50], [103, 50]]);
    for (const p of fence) {
      expect(p.y).toBeCloseTo(terrace(p.x, p.z), 2);
      expect(Math.abs(barrierLayout(p.variant).rise)).toBeCloseTo(0.6, 1);
    }
    const wall = barrierPieces("wall", 2, at, under, "plain", () => false, terrace);
    expect(wall.map((p) => [p.x, p.z])).toEqual([[101, 50], [103, 50]]);
    for (const p of wall) {
      // From its lower end's cut to 2 m over its higher end's terrace.
      expect(p.y).toBeCloseTo(under(p.x - 1, 50), 2);
      expect(p.y + barrierLayout(p.variant).height).toBeGreaterThanOrEqual(terrace(p.x + 1, 50) + 2 - 1e-6);
      expect(p.y + barrierLayout(p.variant).height).toBeLessThan(terrace(p.x + 1, 50) + 2.12);
    }
    // The cut under one end alone, or a retaining wall, which has its own sides.
    const end = (x: number) => (x > 103.5 ? 28 : 30);
    expect(barrierPieces("wall", 2, at, end, "plain", () => false, () => 30).map((p) => p.y)).toEqual([30, 28]);
    const kept = (t?: () => number) => barrierPieces("retaining-wall", 2, at, (_, z) => (z > 50 ? 9 : 8), "plain", () => true, t);
    expect(kept(() => 12)).toEqual(kept());
  });

  it("reads the terrace over the zigzag from the ground before the cut, and as the ground is off every flight", () => {
    expect(terraceY(760.8, -144.55)).toBeCloseTo(-3.48, 1);
    expect(groundY(760.8, -144.55)).toBeLessThan(-5);
    expect(terraceY(700, -100)).toBe(groundY(700, -100));
  });

  it("leaves a gate in the line'''),
('import { groundY } from','import { groundY, terraceY } from')])
ed('packages/sim/test/step-landings.test.ts',[
('''  const terrace = (rise: number) => (x: number) => rise * Math.max(0, Math.min(1, (x - 4) / 2));''','''  const terrace = (rise: number) => (x: number) => 0.05 * x + rise * Math.max(0, Math.min(1, (x - 4) / 2));'''),
('''const steep = terrace(7);''','''const steep = terrace(6.5);'''),
('''      expect(ys(h)[0]).toBeCloseTo(h(0), 3);
      expect(ys(h).at(-1)).toBeCloseTo(h(10), 3);
''','''      expect(ys(h)[0]).toBeCloseTo(h(-1.5), 3);
      expect(ys(h).at(-1)).toBeCloseTo(h(11.5), 3);
'''),
('''  it("goes on from one flight to the next by the inner side''','''  it("is past a bend as at it, where two flights meet within 0.15 m", () => {
    const at = (x: number, z: number, off: number, from: "a" | "b" = "b") => {
      // One climbs along x to 8 and on, the next goes off level from its end, `off` m past it.
      const [near, far] = [{ x: 8 + off, z: 0 }, { x: 8 + off, z: 8 }];
      const up = (t: number) => 0.2 * t;
      const p = from === "b" ? { a: { x: 0, z: 0 }, b: { x: 8, z: 0 } } : { a: { x: 8, z: 0 }, b: { x: 0, z: 0 } };
      const ring = [{ x: -1.4, z: -1.5 }, { x: 9.5, z: -1.5 }, { x: 9.5, z: 1.5 }, { x: -1.4, z: 1.5 }];
      return bandHeight(x, z, 0, [{ ...p, ys: stationsOf(p.a, p.b, (u) => up(u)), rings: [ring] }, { a: near, b: far, ys: stationsOf(near, far, () => 1.6), rings: [[{ x: 20, z: 20 }, { x: 21, z: 20 }, { x: 21, z: 21 }]] }]);
    };
    for (const from of ["a", "b"] as const) {
      expect(at(9, -1, 0.14, from)).toBeCloseTo(1.6, 2);
      expect(at(9, -1, 0.16, from)).toBeCloseTo(1.8, 2);
      // Its free end's ground goes on as the map's.
      expect(at(-1, 0, 0.14, from)).toBeCloseTo(-0.2, 2);
    }
  });

  it("goes on from one flight to the next by the inner side''')])
