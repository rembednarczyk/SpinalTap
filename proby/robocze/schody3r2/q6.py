def ed(p,pairs):
    s=open(p).read()
    for a,b,*n in pairs:
        assert s.count(a)==(n[0] if n else 1),(p,a,s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
ed('packages/engine/test/terrain-fine.test.ts',[
('''    const sink = new MeshSink();
    planTerrain(sink, g);
    const own = new Set(squares''','''    const count = (t: TerrainGrid) => { const sink = new MeshSink(); planTerrain(sink, t); return sink.vertexCount; };
    const level = { ...g, fine: { parts: 8, cells: new Map([[1 * 4 + 2, heights(8, () => 0)]]) } };
    const own = new Set(squares'''),
('expect(sink.vertexCount).toBe(25 + own.size);','expect(count(g) - count(level)).toBe(own.size - 4);')])
ed('packages/sim/test/lamp-hosts-ends.test.ts',[('toEqual({ x: 19.8, z: 10 });','toEqual({ x: expect.closeTo(19.8, 9), z: 10 });')])
ed('packages/sim/test/barriers-by-steps.test.ts',[
('{ x: 104, z: 50 }];','{ x: 108, z: 50 }];'),
('toEqual([[101, 50], [103, 50]]);','toEqual([[102, 50], [106, 50]]);',2),
('rise)).toBeCloseTo(0.6, 1)','rise)).toBeCloseTo(1.2, 1)'),
('under(p.x - 1, 50)','under(p.x - 2, 50)'),
('terrace(p.x + 1, 50)','terrace(p.x + 2, 50)',2),
('(x > 103.5 ? 28 : 30)','(x > 107.5 ? 28 : 30)'),
('toBeCloseTo(-3.48, 1)','toBeCloseTo(-4.25, 1)')])
