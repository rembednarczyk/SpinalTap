exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ed.py').read().split("N='packages")[0])
T='packages/engine/test/'
ed(T+'wet-mirror.test.ts',[
 ("  const small = (picture: (x: number, y: number) => number[]) => {","  const small = (picture: (x: number, y: number) => number[], mark: (x: number, y: number) => number = () => 1) => {"),
 ("return [...picture(x, y), 1];","return [...picture(x, y), mark(x, y)];"),
 ("    expect(out).toEqual([...packed(mean).map((v) => near(v)), 1]);\n  });\n","""    expect(out).toEqual([...packed(mean).map((v) => near(v)), 1]);
  });

  it("leaves a drop of the rain out over the wet ground: neither the brightest nor the darkest of the four, where three of them are ground", () => {
    const drop = (x: number, y: number): number[] => (x > 0 && y > 0 ? [0.9, 0.9, 0.9] : x > 0 ? [0.05, 0.05, 0.05] : y > 0 ? [0.3, 0.3, 0.3] : [0.2, 0.2, 0.2]);
    const [lit, , a, b] = [0.9, 0.05, 0.3, 0.2].map((v) => light([v, v, v])[0]!) as [number, number, number, number];
    const all = (lit + light([0.05, 0.05, 0.05])[0]! + a + b) / 4;
    for (const mark of [WET_MARK.stone, WET_MARK.rim, WET_MARK.water]) {
      expect(small(drop, () => mark).out[0]).toBeCloseTo(packed([(a + b) / 2])[0]!, 6);
      // A wall's foot is in one of them, and in two.
      expect(small(drop, (x, y) => (x > 0 && y > 0 ? 1 : mark)).out[0]).toBeCloseTo(packed([(a + b) / 2])[0]!, 6);
      expect(small(drop, (x) => (x > 0 ? 1 : mark)).out[0]).toBeCloseTo(packed([all])[0]!, 6);
    }
    for (const other of [1, ...Object.values(INK_MARK), ...Object.values(PAINT_MARK)]) expect(small(drop, () => other).out[0], String(other)).toBeCloseTo(packed([all])[0]!, 6);
  });
"""),
])
ed(T+'koi-pond.test.ts',[("    expect([beside(328, 1),","""    // And paler: 35% of its way to grey.
    const red = (at: number): number => {
      const scene: WetScene = { eye: [318, 1.6, at - 12], boxes: [{ lo: [228, 0, at], hi: [408, 6, at + 1], color: TURQUOISE }], mark: () => PUDDLE, sky: [0, 0, 0, 1] };
      const c = traced(scene, 0.5, 0.204)!;
      return (dot(c, EYES) - c[0]!) / dot(c, EYES);
    };
    expect(red(z) / red(z - 40)).toBeCloseTo(0.65, 2);
    expect([beside(328, 1),""")])
