R='packages/engine/test/'
s=open(R+'painted-ink.test.ts').read()
i=s.index('  it("asks no ring where all of the heaviest'); j=s.index('    // A light on the same plane, a lit pane in the wall, keeps')
s=s[:i]+'''  it("asks no ring within what is told to be one plane, and the very next one (ADR-0079)", () => {
    // A sill `far` pixels to the right of a wall's pixel, so the last ring alone has a line: whoever looked there shows it.
    // Near there are five rings; from 60 m the heaviest hand has three (1.2 px, pressed 1.45 times, on a sill 1.7 times).
    for (const [d, rings, step] of [[10, 5, 1], [60, 3, 1], [10, 5, 1.5], [60, 3, 1.5], [50, 4, 1.5]] as const) {
      const weight = f("inkWeight", d, 1) * INK.crease[1];
      expect([Math.min(5, weight) > rings - 1, Math.min(5, weight) <= rings]).toEqual([true, true]);
      picture = (x) => ({ d, n: x >= Math.round(rings * step) ? UP : EYEWARD });
      // Where on the wall the hand presses.
      const eye = Array.from({ length: 400 }, (_, i) => i / 4).find((x) => f("inkNoise", [x * INK.grain, 0, d * INK.grain]) > 0.97)!;
      const told = (clear: number) => 1 - (glsl.call("paintedInk", [[1, 1, 1], 1, [...EYEWARD], d, Array(4).fill(clear)], { ...globals(0, 0), inkEye: [eye, 0, 0], lineParams: [step, 0.035, 0.35, 70] }).value as number[])[0]!;
      expect(told(0), `${d} m, step ${step}`).toBeGreaterThan(0.02);
      expect(told(rings * step - 0.01), `${d} m, step ${step}, a ring short`).toBe(told(0));
      expect(told(rings * step), `${d} m, step ${step}`).toBe(0);
    }
'''+s[j:]
open(R+'painted-ink.test.ts','w').write(s)
s=open(R+'dusk-outline.test.ts').read(); a='normalOf(x), d], {'; assert s.count(a)==1; open(R+'dusk-outline.test.ts','w').write(s.replace(a,'normalOf(x), d, [0, 0, 0, 0]], {'))
def ed(f,subs):
    s=open(R+f).read()
    for a,b in subs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(R+f,'w').write(s)
ed('ink-reads.test.ts',[
("/** Depths read without the level given: behind","/** Depths and normals read without the level given: behind"),
('''    if ((name as unknown as string) === "depthSampler") plain++;
''','''    if (["depthSampler", "normalSampler"].includes(name as unknown as string)) plain++;
'''),
("at: (i, j) => [i % 2, i === 3 && j === 1 ? 1 : 0, 0, 1], linear: false };","at: (i, j) => [i % 2, j % 2, i === 3 && j === 1 ? 1 : 0, 1], linear: false };"),
("whatever it says of the plane in x.","whatever it says of the plane in x and y."),
("ink = upsampled, reach: readonly number[] = [0, 0]) =>","ink = upsampled, reach: readonly number[] = [0, 0, 0, 1]) =>"),
("painted, [0, 1])).toEqual","painted, [0, 0, 1, 1])).toEqual"),
("painted, [9, 0]).share","painted, [1, 1, 0, 1]).share"),
('''  /** What the tiles of the middle row say, the rest nothing: x one or two tiles of one plane, y no floor near. */
  const TOLD: Readonly<Record<number, readonly [number, number]>> = { 1: [0.5, 0], 3: [0, 1], 5: [1, 0] };
  const told = (i: number, j: number): readonly [number, number] => (j === 1 && TOLD[i]) || [0, 0];
''','''  /** What a tile says: how many tiles to the right, to the left, up and down are one plane with it, and 1 where no floor is near. */
  type Says = readonly [right: number, left: number, up: number, down: number, bare: number];
  const NOTHING: Says = [0, 0, 0, 0, 0];
  /** What those of the middle row say, the rest nothing. */
  const TOLD: Readonly<Record<number, Says>> = { 0: [2, 2, 0, 0, 0], 1: [1, 1, 1, 1, 0], 2: [0, 0, 1, 1, 0], 3: [0, 0, 0, 0, 1], 4: [2, 2, 2, 0, 0], 5: [2, 2, 2, 2, 0], 6: [0, 1, 0, 0, 0] };
  const told = (i: number, j: number, row = TOLD): Says => (j === 1 && row[i]) || NOTHING;
  const texel = ([right, left, up, down, bare]: Says) => [(3 * right + left) / 8, (3 * up + down) / 8, bare, 1];
'''),
("at: (i, j) => [...told(i, j), 0, 1], linear: false },","at: (i, j) => texel(told(i, j)), linear: false },"),
("    // With rings of a pixel and a half, five of them go past the first tile: only two tiles of one plane leave them out; the middle row shows it.\n    for (const { step, one, from, to } of [{ step: 1, one: 5, from: 0, to: H }, { step: 1.5, one: 0, from: 4, to: 8 }]) {",
 "    // With rings of a pixel and a half, five of them go past the first tile: only two tiles of one plane leave them all out; the middle row shows it.\n    for (const { step, from, to } of [{ step: 1, from: 0, to: H }, { step: 1.5, from: 4, to: 8 }]) {"),
("""        const { color } = main(globals);
""","""        plain = 0;
        const { color } = main(globals);
        expect(plain, name).toBe(0);
"""),
("""        const [plane, bare] = told(tile, Math.floor(y / 4));
        const k = shaded && bare === 0 ?""","""        const says = told(tile, Math.floor(y / 4));
        const k = shaded && says[4] === 0 ?"""),
("""        const ink = (clear: number) => parts.call("paintedInk", [under, alpha, decoded(normal(x)), depth(x, y), clear], globals).value as number[];
        const want = ink(plane === 1 ? 9 : plane === 0.5 ? one : 0);
""","""        const ink = (clear: number[]) => parts.call("paintedInk", [under, alpha, decoded(normal(x)), depth(x, y), clear], globals).value as number[];
        const want = ink(says.slice(0, 4).map((n) => [0, 5, 9][n]!));
"""),
("""        // The ledge's edge has ink in every tile, and the clear ones lose it: what is under it is left.
        if (y !== 5 || alpha !== 1) continue;
        expect(under[0]! - ink(0)[0]!, name)""","""        // The ledge's edge has ink in every tile, and those clear both up and down lose it: what is under it is left.
        if (y !== 5 || alpha !== 1) continue;
        expect(under[0]! - ink([0, 0, 0, 0])[0]!, name)"""),
("toEqual([0, 1, 2, 3, 4, 5, 6].filter((i) => i !== 5 && (i !== 1 || one === 0)));\n    }\n  });\n",'''toEqual(step === 1 ? [0, 3, 4, 6] : [0, 1, 2, 3, 4, 6]);
    }
  });

  /** The middle row of the picture with a post in its tile 3, turned as the wall is not: it lies to the right of tile 2, to the left of 4, or over and under the middle row. */
  const posted = (post: (x: number, y: number) => boolean, row: Readonly<Record<number, Says>>) => {
    pictures = {
      textureSampler: { w: W, h: H, at: () => [0.5, 0.5, 0.5, 1], linear: false },
      depthSampler: { w: W, h: H, at: () => [10], linear: false },
      normalSampler: { w: W, h: H, at: (x, y) => (post(x, y) ? [-0.8, 0, -0.6] : [0.6, 0, -0.8]), linear: false },
      reachSampler: { w: TILES[0], h: TILES[1], at: (i, j) => texel(told(i, j, row)), linear: false },
    };
  };
  it("leaves out the ink of one direction in a tile that is clear there alone, whichever it is, and none of the others'", () => {
    const main = program(LINE_ART_FRAGMENT, ["WEBGL2", PAINTED_INK]);
    const ink = (x: number, y: number) => 0.5 - main({ ...SAMPLERS, ...uniforms(1), vUV: [(x + 0.5) / W, (y + 0.5) / H] }).color[0]!;
    // Which pixel, and what lies next to it on that side.
    for (const [way, [x, y, post]] of ([[11, 5, (i) => i >= 12], [16, 5, (i) => i < 16], [13, 7, (_, j) => j >= 8], [13, 4, (_, j) => j < 4]] as const satisfies readonly (readonly [number, number, (x: number, y: number) => boolean])[]).entries()) {
      posted(post, {});
      const whole = ink(x, y);
      expect(whole, `${way}`).toBeGreaterThan(0.1);
      for (let clear = 0; clear < 4; clear++) {
        posted(post, { [Math.floor(x / 4)]: [0, 1, 2, 3, 4].map((i) => (i === clear ? 1 : 0)) as unknown as Says });
        expect(ink(x, y), `beside ${way}, clear ${clear}`).toBe(clear === way ? 0 : whole);
      }
    }
  });

  it("asks for a level only of the painted ink on WebGL2: before it the same picture comes of plain reads, and today's line has them on any", () => {
    const [now, old] = [program(LINE_ART_FRAGMENT, ["WEBGL2", PAINTED_INK]), program(LINE_ART_FRAGMENT, [PAINTED_INK])];
    posted((x) => x >= 12, { 1: [1, 1, 1, 1, 1], 2: [0, 1, 1, 1, 0] });
    for (let x = 4; x < 16; x++) {
      const globals = { ...SAMPLERS, ...uniforms(1), vUV: [(x + 0.5) / W, 5.5 / H] };
      const color = now(globals).color;
      plain = 0;
      expect(old(globals).color, `${x}`).toEqual(color);
      expect(plain).toBeGreaterThan(1);
    }
    expect(preprocess(LINE_ART_FRAGMENT, [PAINTED_INK, "SHADED"])).not.toContain("textureLod");
    for (const defines of [["WEBGL2"], ["WEBGL2", "SHADED"], []]) {
      const today = preprocess(LINE_ART_FRAGMENT, defines);
      expect(functionText(today, "float depthAt(")).toContain("return texture2D(depthSampler, uv).r;");
      expect(functionText(today, "vec3 normalAt(")).toContain("decodeNormal(texture2D(normalSampler, uv))");
    }
  });
'''),
])
ed('ink-reach-pass.test.ts',[("""    expect(passes.map((p) => !p.getEffect())).toEqual([false, false, true]);
""","""    expect(passes.map((p) => !p.getEffect())).toEqual([false, false, true]);
    // Until the others' are there it is empty, whatever the scene is cleared to: no line is left out.
    expect(passes[2]!.clearColor.asArray()).toEqual([0, 0, 0, 0]);
""")])
