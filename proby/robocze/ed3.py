exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ed.py').read().split("N='packages")[0])
N='packages/engine/src/npr/';T='packages/engine/test/'
ed(N+'koi-pond.ts',[("gain: 0.6, pale: 0.35","gain: 0.1, pale: 0.35")])
ed(N+'wet-mirror.ts',[
 ("from and to which roll on: faint ones over the whole street, whose middle mirrors but dark walls and the sky. */\n  faint: { more: 2, many: 24, long: 0.16, from: [0.45, 0.8] },",
  "from and to which roll on, and from and to how far off what is mirrored stands (m): faint ones over the middle of the street, which mirrors but far walls and the sky. Before a front they would fill the dark between its panes. */\n  faint: { more: 3.5, many: 24, long: 0.16, from: [0.45, 0.8], past: [6, 12] },"),
 ("  light = max(light, air * ${f(L.faint.more)} * smoothstep(","  light = max(light, air * ${f(L.faint.more)} * smoothstep(${L.faint.past.map(f).join(\", \")}, hit) * smoothstep("),
])
ed(T+'koi-pond.test.ts',[("expect(gain).toBe(0.6);","expect([gain, pale]).toEqual([0.1, 0.35]);"),("shines 1.6 times as bright in the puddles","shines 1.1 times as bright in the puddles")])
ed(T+'wet-trace.test.ts',[
 ("return 2 * ease(0.45, 0.8,","return 3.5 * ease(0.45, 0.8,"),("twice the grid's in the brightest","3.5 times the grid's in the brightest"),
 ("const wall = (color: P3, night = 1, grid = true): WetScene => ({ boxes: [{ lo: [-90, 0, 30], hi: [90, 40, 31], color }]","const wall = (color: P3, night = 1, grid = true, z = 30): WetScene => ({ boxes: [{ lo: [-90, 0, z], hi: [90, 40, z + 1], color }]"),
 ("  it(\"has them only where they outshine","""  it("has none of them before a front within 6 m and all of them from 12 m on", () => {
    // A place in a streak, with the wall so far behind it.
    const at = PLACES.find((p) => streak(p) > 1)!;
    const z = streetAt(wall([0, 0, 0]), ...at)[2];
    const of = (off: number): number => traced(wall([0, 0, 0], 1, true, z + off), ...at)![0]! / (held[0]! * streak(at));
    expect(of(5)).toBe(0);
    expect(of(7.5)).toBeGreaterThan(0.05);
    expect(of(7.5)).toBeLessThan(0.3);
    expect(of(10.5)).toBeGreaterThan(0.7);
    expect(of(10.5)).toBeLessThan(0.95);
    expect(of(13)).toBeCloseTo(1, 1);
  });

  it("has them only where they outshine"""),
])
