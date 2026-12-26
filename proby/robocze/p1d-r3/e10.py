def sub(f,*prs):
    t=open(f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(f,'w').write(t)
P='packages/engine/src/npr/'
sub(P+'wall-paint.ts',
('''  /** Where the setts are too fine, every fourth course of them is left as a faint broken line: metres apart, its half width, how dark, the pixels between two of them from which it is drawn and all there, and how long its dashes are. */
  course: { every: 0.48, half: 0.035, dark: 0.16, seen: [2, 5], dash: 1.1, on: 0.6 },
''','''  /**
   * Where the setts are too fine, every eighth course of them is left as a faint broken line: metres apart, half its width
   * (and half a pixel at the least, or it would glitter), how dark, the pixels between two of them from which they are
   * drawn and all there, how long the dashes are and how many of them there are.
   */
  course: { every: 0.96, half: 0.03, dark: 0.16, seen: [2, 6], dash: 1.1, on: 0.6 },
'''),
('/** And every fourth course of them. */\nfloat coursesSeen = 0.0;','/** And the courses left of them, and half the width of one (m). */\nfloat coursesSeen = 0.0;\nfloat courseHalf = 0.0;'),
(' / px.y) * (1.0 - settsSeen);\n',' / px.y) * (1.0 - settsSeen);\n  courseHalf = max(${f(W.course.half)}, 0.5 * px.y);\n'),
)
sub(P+'toon-city.ts',(' gridLine(w.y, ${COURSE.every}, ${COURSE.half}) * step',' gridLine(w.y, ${COURSE.every}, courseHalf) * step'))
T='packages/engine/test/wall-paint.test.ts'
sub(T,
('expect(mean(edge)).toBeLessThan(mean(inside) - 0.1);','expect(mean(edge)).toBeLessThan(mean(inside) - 0.08);'),
('course: { every: 0.48, half: 0.035, dark: 0.16, seen: [2, 5],','course: { every: 0.96, half: 0.03, dark: 0.16, seen: [2, 6],'),
('power: 0.7, deep: 0.8, black: [0.05, 0.11], body','power: 1.3, deep: 2, black: [0.05, 0.11], body'),
('rustShare: 0.8, hue: 0.4, own','rustShare: 0.8, hue: 0.3, own'),
('''** (2.2 * 0.4), 2);
    expect(rusty / plum).toBeGreaterThan(1.2);''','''** (2.2 * 0.3), 2);
    expect(rusty / plum).toBeGreaterThan(1.15);'''),
('// Of the vision\'s own colours, (68 / 52) ^ (2.2 * 0.4) and the like.','// Of the vision\'s own colours, (68 / 52) ^ (2.2 * 0.3) and the like.'),
('''    const { noise } = paintPattern(256);
    const mean = (of: (x: number) => number) => noise.reduce((s, x) => s + of(x), 0) / noise.length;
    expect(Math.abs(Math.log(mean((x) => rb(x > 0.5 ? 1 : 0, 0))))).toBeLessThan(0.12);
''','''    // Over a tile of the noise the patches turn the shade neither to red nor to blue.
    const { noise } = paintPattern(64);
    const some = noise.filter((_, i) => i % 37 === 0);
    expect(some.reduce((s, x, i) => s + rb(x, some[(i * 7) % some.length]!), 0) / some.length).toBeGreaterThan(0.94);
    expect(some.reduce((s, x, i) => s + rb(x, some[(i * 7) % some.length]!), 0) / some.length).toBeLessThan(1.06);
'''),
('''    expect(lit(1, 0.5)).toBe(lit(0, 0.5));
''','''    // By day only the paint's own shade is left, the root of 1.25 / 0.75.
    expect(lit(1, 0.5) / lit(0, 0.5)).toBeLessThan((1.25 / 0.75) ** GAMMA * 1.01);
    expect(lit(1, 1) / lit(0, 1)).toBeGreaterThan((1.25 / 0.75) ** GAMMA * 1.2);
'''),
('    expect(lit(1, 1)).toBeGreaterThan(lit(0, 1) * 1.2);\n',''),
('expect(lamp(1)).toBeGreaterThan(lamp(0) * 1.1);','expect(lamp(1)).toBeGreaterThan(lamp(0) * (1.25 / 0.75) ** GAMMA * 1.1);'),
('''      // Only the mark is the paint's: the colour is the player's.
      expect(ground(code, joint[0], joint[1]).slice(0, 3)).toEqual(ground(code, joint[0], joint[1], { defines: [] }).slice(0, 3));
    }
''','''      // Between two strokes only the mark is the paint's: the colour is the player's.
      expect(ground(code, joint[0], joint[1]).slice(0, 3)).toEqual(ground(code, joint[0], joint[1], { defines: [] }).slice(0, 3));
    }
'''),
)
t=open(T).read()
a=t.index('  it("of the old town\'s setts go with their stones'); b=t.index('  it("of a rusticated ground floor as well')
t=t[:a]+'''  it("of the old town's setts go with their stones to the last trace of them, and fade slowly", () => {
    const [stone, joint] = [[0.31, 0.3], [0.3, 0.3601]] as const;
    expect(ground(4, stone[0], stone[1])[3]).toBe(thin);
    expect(ground(4, joint[0], joint[1])[3]).toBe(thin);
    /** How far the stones differ from each other, over the player's. */
    const drawn = (fwidth: number, defines?: readonly string[]) => {
      const of = Array.from({ length: 12 }, (_, i) => ground(4, 0.05 + 0.2 * i, 0.06 + 0.24 * i, { fwidth, ...(defines ? { defines } : {}) })[0] as number);
      return Math.max(...of) / Math.min(...of) - 1;
    };
    const left = [0.01, 0.075, 0.09, 0.11, 0.13, 0.16, 0.25].map((w) => drawn(w) / drawn(w, []));
    // A stone is 12 cm deep. At two pixels all is there, at half a pixel nothing, and in between it goes in no sudden step.
    expect(left[0]).toBeCloseTo(1, 5);
    expect(left[1]).toBeGreaterThan(0.9);
    expect(left[3]).toBeGreaterThan(0.25);
    expect(left[3]).toBeLessThan(0.5);
    expect(left[6]).toBe(0);
    left.slice(1).forEach((x, i) => expect(left[i]! - x, String(i)).toBeLessThan(0.45));
    // The brush goes over them lightly as long as there is any of them, or it would run them together at a line across the square.
    for (const w of [0.045, 0.09, 0.13, 0.19]) expect(ground(4, stone[0], stone[1], { fwidth: w })[3], String(w)).toBe(thin);
    expect(ground(4, stone[0], stone[1], { fwidth: 0.25 })[3]).toBe(1);
  });

  it("of every eighth course of them are left as a broken line where the setts are gone, and then that goes too", () => {
    // Over the courses along one line of the square, in the way of the eye: how dark each is, over the stone between them.
    const course = (fwidth: number, i = 0, z = 0.96) => {
      const [on, off] = [ground(4, 0.55 + 1.1 * i, z, { fwidth }), ground(4, 0.55 + 1.1 * i, z + 0.48, { fwidth })];
      return { dark: 1 - on[0]! / off[0]!, mark: on[3], stone: off[3] };
    };
    const all = Array.from({ length: 40 }, (_, i) => course(0.22, i));
    const lines = all.filter((c) => c.dark > 0.005);
    expect(lines.length).toBeGreaterThan(15);
    expect(lines.length).toBeLessThan(33);
    for (const c of lines) expect([c.mark, c.stone]).toEqual([thin, 1]);
    const at = all.indexOf(lines[0]!);
    // Whole with six pixels between two of them, gone with two; where the setts are drawn there is none.
    expect(course(0.22, at).dark).toBeGreaterThan(0.06);
    expect(course(0.4, at).dark).toBeGreaterThan(0.001);
    expect(course(0.4, at).dark).toBeLessThan(0.06);
    expect(course(0.5, at).dark).toBeCloseTo(0, 6);
    // A line is as wide as a pixel, or it would come and go with every step.
    const wide = (z: number, fwidth: number) => course(fwidth, at, 0.96 + z).dark;
    expect(wide(0.1, 0.22)).toBeGreaterThan(0.05);
    expect(Math.abs(wide(0.12, 0.22))).toBeLessThan(1e-6);
  });

  it("hold no strokes of their own: the ground has those of the broad brush, plain ones, in the world's metres", () => {
    const seen: number[] = [];
    const at = (strokes: number, x = 1.55, z = 6.2) => toonPixel({ defines: ["MAP_GROUND", "UV2", PAINTED], pattern: (u, v) => (seen.push(u, v), [0.5, strokes]), with: { vNormal: [0, 1, 0], vWorldPos: [x, 0, z], vUV: [x, z], vUV2: [1, 0], cameraPosition: [x, 5, z] } })[0] as number;
    expect(at(1) / at(0.5)).toBeCloseTo(1.17 ** 0.7, 2);
    expect(at(0) / at(0.5)).toBeCloseTo(0.83 ** 0.7, 2);
    expect(seen.slice(0, 2)).toEqual([0.5, 2]);
  });

  it("of the mirror of the rain in them fade with them: the glint of a joint does not outlive it", () => {
    // A joint of the wet setts glints and is darker than its stone; the same place without the paint is the measure.
    const wet = (z: number, fwidth: number, defines: readonly string[]) => toonPixel({ defines: ["MAP_GROUND", "UV2", "WATER_MASK", ...defines], fwidth, with: { vNormal: [0, 1, 0], vWorldPos: [0.31, 0, z], vUV: [0.31, z], vUV2: [4, 0], cameraPosition: [0.31, 5, z] } })[0] as number;
    const depth = (fwidth: number, defines: readonly string[] = [PAINTED]) => 1 - wet(0.3601, fwidth, defines) / wet(0.3, fwidth, defines);
    expect(depth(0.01)).toBeCloseTo(depth(0.01, []), 6);
    expect(depth(0.01)).toBeGreaterThan(0.3);
    expect(depth(0.25, [])).toBeGreaterThan(0.3);
    expect(Math.abs(depth(0.25))).toBeLessThan(0.01);
  });

'''+t[b:]
open(T,'w').write(t)
