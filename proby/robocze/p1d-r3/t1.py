P='packages/engine/test/'
def sub(f,*prs):
    t=open(P+f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(P+f,'w').write(t)
sub('wall-paint.test.ts',
# wzory
('  const { noise, strokes } = paintPattern(size);\n  const stats','  const { noise, strokes, body } = paintPattern(size);\n  const stats'),
('''    expect(steps.filter((d) => d > 0.1).length / steps.length).toBeGreaterThan(0.05);
  });
''','''    expect(steps.filter((d) => d > 0.1).length / steps.length).toBeGreaterThan(0.05);
  });

  it("have strokes of the vision's length, broad ones with fine ones over them, and the paint thinner at their edges", () => {
    // How far from a point the shade is still its own, along the broad brush's turn (0.35) and across it.
    const { strokes: s, body: b } = paintPattern(256);
    const at = (a: Float32Array, x: number, y: number) => a[(((Math.round(y) % 256) + 256) % 256) * 256 + (((Math.round(x) % 256) + 256) % 256)]!;
    const same = (dx: number, dy: number, near: number) => {
      let [sum, all] = [0, 0];
      for (let y = 0; y < 256; y += 5) for (let x = 0; x < 256; x += 5, all++) sum += Math.abs(at(s, x + dx, y + dy) - at(s, x, y)) < near ? 1 : 0;
      return sum / all;
    };
    const cell = 256 / 9;
    const [cos, sin] = [Math.cos(0.35), Math.sin(0.35)];
    const [along, across] = [same(cos * cell, sin * cell, 0.02), same(-sin * cell, cos * cell, 0.02)];
    expect(along).toBeGreaterThan(LONG[0]);
    expect(along).toBeLessThan(LONG[1]);
    expect(along).toBeGreaterThan(across * 1.5);
    // A third of a shade is the fine brush's: a step of it alone is small and there are many.
    const steps = Array.from({ length: 255 * 256 }, (_, i) => Math.abs(s[i]! - s[i + 256]!)).filter((d) => d > 1e-3);
    const small = steps.filter((d) => d < 0.35 && d > 0.02).length / (255 * 256);
    expect(small).toBeGreaterThan(FINE[0]);
    expect(small).toBeLessThan(FINE[1]);
    // The body: a step in the shade lies where it is thin.
    const [edge, inside]: [number[], number[]] = [[], []];
    for (let y = 0; y < 255; y++) for (let x = 0; x < 256; x++) (Math.abs(at(s, x, y + 1) - at(s, x, y)) > 0.3 ? edge : inside).push(at(b, x, y));
    const mean = (a: readonly number[]) => a.reduce((q, x) => q + x, 0) / a.length;
    expect(mean(edge)).toBeLessThan(mean(inside) - 0.1);
    expect([stats(body).min >= 0, stats(body).max <= 1]).toEqual([true, true]);
  });
'''),
('expect([materials.get("facade"), materials.get("mapGround"), materials.get("streetProp")].map((m) => [m.options.defines.includes(PAINTED), sampled(m) !== undefined])).toEqual([[true, true], [true, false], [false, false]]);','''expect([materials.get("facade"), materials.get("mapGround"), materials.get("streetProp")].map((m) => [m.options.defines.includes(PAINTED), sampled(m) !== undefined])).toEqual([[true, true], [true, true], [false, false]]);
    expect(sampled(materials.get("mapGround"))).toBe(sampled(materials.get("facade")));'''),
('it("are the facades\' alone, one texture with the paint, and none of the player\'s game"','it("are the facades\' and the ground\'s alone, one texture with the paint, and none of the player\'s game"'),
)
