p='packages/engine/test/wall-paint.test.ts'; t=open(p).read()
a=t.index('/** `wallPaint` on a wall facing along z'); b=t.index('  it("is not finer than the brush')
t=t[:a]+'''type Looked = readonly [number, number, number];
const EYE = [0.2126, 0.7152, 0.0722] as const;
const seenOf = (c: readonly number[]) => c.reduce((s, x, i) => s + x * EYE[i]!, 0);
const GAMMA = 1 / 2.2;
/** `wallPaint` and then `wallShade` of its paint in the light `light`; the patterns by their place in the tile and by which of the looks it is, and where it looked. */
const wall = (pattern: (u: number, v: number, k: number) => readonly number[], o: { p?: readonly number[]; n?: readonly number[]; seed?: number; night?: number; up?: number; meta?: readonly number[]; albedo?: readonly number[]; light?: number } = {}) => {
  const seen: number[][] = [];
  const soft = new Set<Value | undefined>();
  const texture2D = (_: Value, uv: Value, softer?: Value): Value => {
    seen.push([...(uv as number[])]);
    soft.add(softer);
    const [r, g, b = 0.5] = pattern((uv as number[])[0]!, (uv as number[])[1]!, seen.length - 1);
    return [r!, g!, b, 1];
  };
  // Both in one run, for the second goes by what the first leaves.
  const both = WALL_PAINT_GLSL.replace(/#endif\\n#endif\\s*$/, "vec3 shaded(vec3 c, vec2 q, vec2 m, vec3 n, vec3 p, float night, float light) {\\n  return wallShade(wallPaint(c, q, m, n, p, night) * light);\\n}\\n#endif\\n#endif\\n");
  const program = glslProgram(both, [PAINTED, "FACADE"], { texture2D, fwidth: () => [0, 0] });
  const args = (): Value[] => [[...(o.albedo ?? [0.5, 0.4, 0.3])], [0, o.up ?? 9], [...(o.meta ?? wallMeta(3.2, 3, 1, o.seed ?? SEED))], [...(o.n ?? [0, 0, 1])], [...(o.p ?? [3, 5, 0])], o.night ?? 1];
  const globals = { [PAINT_SAMPLER]: 7, brushEdge: 0 };
  const { value, out } = program.call("wallPaint", args(), globals);
  const looks = seen.length;
  const shade = o.light === undefined ? [] : (program.call("shaded", [...args(), o.light], globals).value as number[]);
  return { albedo: value as number[], edge: out["brushEdge"] as number, dab: out["wallDab"] as number, shade, seen: seen.slice(0, looks), soft: [...soft] };
};
/** The looks of `wallPaint` in their order. */
const LOOK = { patch: 0, streak: 1, broad: 2, fine: 3, hue: 4, rust: 5 } as const;
/** Every pattern at its middle but those told. */
const but = (at: Partial<Record<keyof typeof LOOK, Looked>>) => (_u: number, _v: number, k: number): Looked => at[(Object.keys(LOOK) as (keyof typeof LOOK)[])[k % 6]!] ?? [k % 6 === LOOK.streak ? 0 : 0.5, 0.5, 0.5];

describe("a wall's paint", () => {
  const [even, evenByDay] = WALL_PAINT.even;

  it("is its colour in patches of 0.8 to 1.2 with violet streaks over them, by the vision's numbers", () => {
    const of = (patch: number, streak: number) => wall(but({ patch: [patch, 0.5, 0.5], streak: [streak, 0.5, 0.5] })).albedo;
    // In linear light, as the vision holds its walls; the game's colours are the screen's.
    const paint = (i: number, k: number) => [0.5, 0.4, 0.3][i]! * even * k ** GAMMA;
    of(0, 0).forEach((x, i) => expect(x).toBeCloseTo(paint(i, 0.8), 5));
    of(1, 0.5).forEach((x, i) => expect(x).toBeCloseTo(paint(i, 1.2), 5));
    of(0.5, 0.9).forEach((x, i) => expect(x).toBeCloseTo(paint(i, [0.5, 0.46, 0.58][i]!), 5));
    expect(of(0.5, 0.56)[0]).toBeLessThan(paint(0, 0.995));
    expect(of(0.5, 0.76)[0]).toBeGreaterThan(paint(0, 0.505));
    expect(WALL_PAINT).toEqual({
      patch: { size: 11, from: 0.8, more: 0.4 }, streak: { size: [1.9, 17], from: 0.52, to: 0.8, tint: [0.5, 0.46, 0.58] }, day: { patch: 1.7, streak: 0.6 }, even: [1.088, 1.035],
      dab: { broad: 0.34, fine: 0.16, power: 0.7 },
      shade: {
        from: 0.12, to: 0.36, power: 0.7, deep: 0.8, black: [0.05, 0.11], body: { from: 0.74, more: 0.52, even: 0.945 },
        size: [9, 5], plum: "#443c66", navy: "#344668", rust: "#5a3c56", toNavy: [0.35, 0.65], toRust: [0.55, 0.8], rustShare: 0.8, hue: 0.4, own: 0.4, floor: [0.04, 0.08],
      },
      board: { under: 0.45, half: 0.65, edge: 0.05 },
      brush: { size: [3.1, 0.83], reach: [0.42, 0.16], share: 0.8 }, light: { step: 0.9, up: 2.2, along: 2 }, soft: 1.5, line: 0.35, least: 0.03, setts: [0.5, 1.8],
      course: { every: 0.48, half: 0.035, dark: 0.16, seen: [2, 5], dash: 1.1, on: 0.6 },
    });
  });

  it("has the strokes in its colour: by the vision's sixth and twelfth at the most", () => {
    const of = (broad: number, fine: number) => wall(but({ broad: [0.5, broad, 0.5], fine: [0.5, fine, 0.5] })).albedo[1]! / (0.4 * even);
    for (const [broad, fine, k] of [[1, 0.5, 1.17], [0, 0.5, 0.83], [0.5, 1, 1.08], [0.5, 0, 0.92]] as const) expect(of(broad, fine), `${broad} ${fine}`).toBeCloseTo(k ** GAMMA, 5);
    // The shutters take the same strokes, a little stronger, for they have no other paint.
    expect(wall(but({ broad: [0.5, 1, 0.5] })).dab).toBeCloseTo(1.17 ** 0.7, 5);
  });

  it("has weaker streaks and deeper patches by day", () => {
    const of = (patch: number, streak: number) => wall(but({ patch: [patch, 0.5, 0.5], streak: [streak, 0.5, 0.5] }), { night: 0 }).albedo[0]! / (0.5 * evenByDay);
    expect(of(0, 0)).toBeCloseTo((1 - 0.2 * 1.7) ** GAMMA, 5);
    expect(of(1, 0)).toBeCloseTo((1 + 0.2 * 1.7) ** GAMMA, 5);
    expect(of(0.5, 0.9)).toBeCloseTo((1 - 0.5 * 0.6) ** GAMMA, 5);
  });

  it("leaves a wall as bright as it was on the average, at night and by day: the dusk decides how dark a street is", () => {
    const { noise, strokes, body } = paintPattern(256);
    const at = (u: number, v: number): Looked => {
      const texel = (x: number) => Math.floor((((x % 1) + 1) % 1) * 256);
      const i = texel(v) * 256 + texel(u);
      return [noise[i]!, strokes[i]!, body[i]!];
    };
    for (const night of [1, 0]) {
      const [lit, dark]: [number[], number[]] = [[], []];
      for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) {
        const w = wall(at, { p: [i * 0.83, j * 1.27, 0], night, albedo: [0.3, 0.3, 0.3], light: 0.3 });
        lit.push(seenOf(w.albedo) / 0.3);
        dark.push(seenOf(w.shade) / 0.09);
      }
      const mean = (a: readonly number[]) => a.reduce((s, x) => s + x, 0) / a.length;
      const spread = (a: readonly number[]) => Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / a.length) / mean(a);
      expect(Math.abs(mean(lit) - 1), `night ${night}`).toBeLessThan(0.02);
      expect(Math.abs(mean(dark) - 1), `night ${night}, in the shade`).toBeLessThan(0.05);
      // In the shade no light has an edge to show the brush: the paint alone does it, far over what is seen of a flat wall.
      expect(spread(dark), `night ${night}`).toBeGreaterThan(0.2);
      expect(spread(dark)).toBeGreaterThan(1.6 * spread(lit));
    }
  });

  it("is plain behind a board, half a metre under the top of the ground floor, and nowhere else", () => {
    const painted = but({ streak: [1, 0.5, 0.5], broad: [0.5, 1, 1], fine: [0.5, 1, 0.5] });
    const at = (up: number, meta?: readonly number[]) => wall(painted, { up, ...(meta ? { meta } : {}) });
    const plain = wall(but({})).albedo;
    // The storey is 3.2 m: the ground floor's top at 4, the board's middle at 3.55 and its half 0.65.
    for (const up of [2.92, 3.55, 4.18]) expect(at(up).albedo, String(up)).toEqual(plain);
    for (const up of [2.84, 4.26]) expect(at(up).albedo[0]!, String(up)).toBeLessThan(plain[0]! * 0.85);
    // The brush still goes round its light, and a trim, which has no storey, has the paint at any height.
    expect(at(3.55).edge).toBeGreaterThan(0.2);
    expect(at(3.55, trimMeta(SEED)).albedo[0]!).toBeLessThan(plain[0]! * 0.85);
    expect(at(3.55).dab).toBe(1);
  });

'''+t[b:]
t=t.replace('''    expect(wall(() => [0.5, 0.5]).soft).toEqual([1.5]);''','''    expect(wall(() => [0.5, 0.5]).soft).toEqual([1.5]);
    expect(wall(() => [0.5, 0.5], { n: [0, 1, 0] }).soft).toEqual([1.5]);''')
t=t.replace('''    const at = (p: readonly number[], n?: readonly number[], seed?: number) => wall(flat, p, n, seed).seen;''','''    const at = (p: readonly number[], n: readonly number[] = [0, 0, 1], seed = SEED) => wall(flat, { p, n, seed }).seen;''')
t=t.replace('''    // Along a wall that faces x''','''    expect(Math.abs(at([12, 5, 0])[4]![0]! - a[4]![0]!)).toBeCloseTo(1, 4);
    expect(Math.abs(at([8, 5, 0])[5]![0]! - a[5]![0]!)).toBeCloseTo(1, 4);
    // Along a wall that faces x''')
a=t.index('  it("is not a roof\'s, however steep"'); b=t.index('describe("the light on a painted wall"')
t=t[:a]+'''  it("is every wall's, by the style's code: plain, with a shop front (8 to 15) and in a place of remembrance (32), and of a roof's (16) only the strokes", () => {
    const painted = () => [1, 1, 0.5] as const;
    const roofed = wall(painted, { n: [0, 1, 0] }).albedo;
    // A roof has the strokes alone, not one of the light on it is moved, and they are the ones of the ground.
    roofed.forEach((x, i) => expect(x).toBeCloseTo([0.5, 0.4, 0.3][i]! * 1.17 ** 0.7, 5));
    expect(wall(painted, { n: [0, 1, 0] })).toMatchObject({ edge: 0, seen: [[3 / 3.1, 0]] });
    for (const style of [1, 6, 8, 12, 14, 15]) for (const mark of [0, 32]) {
      const [x, y] = wallMeta(3.2, 3, style, SEED);
      expect(wall(painted, { meta: [x, y + mark] }).edge, `${style} ${mark}`).toBeGreaterThan(0.2);
    }
    const [x, y] = roofMeta(SEED);
    for (const mark of [0, 32]) expect(wall(painted, { meta: [x, y + mark] }), `roof ${mark}`).toMatchObject({ edge: 0, albedo: roofed });
    // A wall leans at the most half over: from there on it is a roof whatever its style.
    const leaning = (up: number) => wall(painted, { n: [0, up, Math.sqrt(1 - up * up)] }).edge;
    expect([leaning(0.3) > 0.2, leaning(0.49) > 0.2, leaning(0.51), leaning(0.9)]).toEqual([true, true, 0, 0]);
  });

  it("is a shop front's wall's on the screen as well, and a steep roof's is the strokes'", () => {
    const pixel = (meta: readonly number[], defines: readonly string[], strokes = 1) => toonPixel({ defines: ["FACADE", ...defines], with: { vNormal: [0, 0.4, 0.9165], vUV: [0.1, 6], vUV2: meta, cameraPosition: [0, 1, 200] }, pattern: () => [1, strokes] });
    for (const style of [1, 9, 15]) {
      const meta = wallMeta(3.2, 3, style, SEED);
      expect(pixel(meta, [PAINTED]), String(style)).not.toEqual(pixel(meta, []));
    }
    const [painted, bare] = [pixel(roofMeta(SEED), [PAINTED]), pixel(roofMeta(SEED), [])];
    expect(painted[0]! / bare[0]!).toBeCloseTo(1.17 ** 0.7, 1);
  });
});

describe("a wall in the shade", () => {
  /** What the shade makes of a wall lit to `l`, over it. */
  const over = (l: number, at: Parameters<typeof but>[0] = {}, albedo: readonly number[] = [0.4, 0.4, 0.4]) => {
    const w = wall(but(at), { albedo, light: l / seenOf(wall(but(at), { albedo }).albedo) });
    return seenOf(w.shade) / l;
  };
  /** How much further two strokes lie from each other there than on a lit wall. */
  const apart = (l: number) => {
    const of = (g: number) => { const w = wall(but({ broad: [0.5, g, 0.51] }), { albedo: [0.4, 0.4, 0.4], light: l / (0.4 * even()) }); return seenOf(w.shade); };
    return Math.log(of(0.9) / of(0.1)) / Math.log((1 + 0.34 * 0.4) / (1 - 0.34 * 0.4)) / GAMMA;
  };
  const even = () => WALL_PAINT.even[0];

  it("shows its strokes the more the darker it is, for there is no light whose edge they could move", () => {
    expect(apart(0.6)).toBeCloseTo(1, 2);
    expect(apart(0.42)).toBeCloseTo(1, 2);
    expect(apart(0.24)).toBeGreaterThan(1.25);
    expect(apart(0.24)).toBeLessThan(1.45);
    expect(apart(0.13)).toBeCloseTo(1.7, 1);
    expect(apart(0.08)).toBeGreaterThan(1.9);
    expect(apart(0.08)).toBeLessThan(2.3);
    expect(apart(0.045)).toBeCloseTo(2.5, 1);
  });

  it("is no black hole: the least light on it lies far under what counts as shadow, and over that nothing is added", () => {
    const out = (l: number) => over(l) * l;
    expect(out(0.002)).toBeGreaterThan(0.034);
    expect(out(0.002)).toBeLessThan(0.046);
    expect(out(0.04)).toBeGreaterThan(0.045);
    expect(out(0.04)).toBeLessThan(0.056);
    expect(over(0.085)).toBeCloseTo(1, 1);
    expect(over(0.6)).toBeCloseTo(1, 2);
    // Darker is still darker.
    const steps = [0.002, 0.01, 0.02, 0.03, 0.05, 0.08, 0.12].map(out);
    steps.slice(1).forEach((x, i) => expect(x).toBeGreaterThan(steps[i]!));
  });

  it("goes in patches from plum to navy and rust, keeps the house's own hue, and on the average turns neither way", () => {
    const rb = (hue: number, rust: number, l = 0.08) => { const w = wall(but({ hue: [hue, 0.5, 0.5], rust: [rust, 0.5, 0.5] }), { albedo: [0.4, 0.4, 0.4], light: l / 0.4 }); return w.shade[0]! / w.shade[2]!; };
    const [plum, navy, rusty] = [rb(0, 0), rb(1, 0), rb(0, 1)];
    // Of the vision's own colours, (68 / 52) ^ (2.2 * 0.4) and the like.
    expect(plum / navy).toBeCloseTo(((68 / 102) / (52 / 104)) ** (2.2 * 0.4), 2);
    expect(rusty / plum).toBeGreaterThan(1.2);
    expect(rb(0.5, 0)).toBeGreaterThan(navy * 1.05);
    expect(rb(0.5, 0)).toBeLessThan(plum * 0.95);
    expect([rb(0.36, 0) < plum, rb(0.64, 0) > navy, rb(0, 0.57) > plum, rb(0, 0.78) < rusty]).toEqual([true, true, true, true]);
    expect([rb(0.34, 0), rb(0.66, 0), rb(0, 0.54), rb(0, 0.81)].map((x) => Number(x.toFixed(6)))).toEqual([plum, navy, plum, rusty].map((x) => Number(x.toFixed(6))));
    // A lit wall has none of it.
    expect(rb(0, 1, 0.6)).toBeCloseTo(rb(1, 0, 0.6), 3);
    const { noise } = paintPattern(256);
    const mean = (of: (x: number) => number) => noise.reduce((s, x) => s + of(x), 0) / noise.length;
    expect(Math.abs(Math.log(mean((x) => rb(x > 0.5 ? 1 : 0, 0))))).toBeLessThan(0.12);
    // The house's own hue, let back in by its share.
    const own = (albedo: readonly number[]) => { const w = wall(but({}), { albedo, light: 0.2 }); return w.shade[0]! / w.shade[2]! / (wall(but({}), { albedo }).albedo[0]! / wall(but({}), { albedo }).albedo[2]!); };
    expect(own([0.5, 0.4, 0.25]) / own([0.4, 0.4, 0.4])).toBeCloseTo(2 ** 0.4, 2);
  });
});

'''+t[b:]
t=t.replace('''const edge = (broad: number, fine: number) => wall((_u, _v, k) => [0.5, k === 2 ? broad : fine]).edge;''','''const edge = (broad: number, fine: number) => wall(but({ broad: [0.5, broad, 0.5], fine: [0.5, fine, 0.5] })).edge;''')
t=t.replace('import { roofMeta, wallMeta } from','import { roofMeta, trimMeta, wallMeta } from')
open(p,'w').write(t)
