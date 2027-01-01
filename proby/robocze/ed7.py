exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ed.py').read().split("N='packages")[0])
ed('packages/engine/test/wet-light.test.ts',[
 ("  const haze = (light: number, steps = 8, hue: Rgb = WHITE): number[] => {","  const haze = (light: number, steps = 8, hue: Rgb = WHITE, far = 400): number[] => {"),
 ('call("neonHaze", [[400, 0, 0], 400],','call("neonHaze", [[far, 0, 0], far],'),
 ("  const own = (light: number, steps = 8): [number, number, number] => {\n    const edge = (i: number): number => 400 *","  const own = (light: number, steps = 8, far = 400): [number, number, number] => {\n    const edge = (i: number): number => far *"),
 ("    expect(haze(12)[0]).toBeGreaterThan(0.16);","    // At other ways its readings stand elsewhere in the far end's light: at its edges too.\n    for (const far of [84, 92, 96, 104, 110, 116]) expect(haze(0.1, 8, WHITE, far)[2], String(far)).toBeCloseTo(puffed(own(0.1, 8, far)[0]) * (own(0.1, 8, far)[2] / own(0.1, 8, far)[0]) ** 1.1, 5);\n    expect(haze(12)[0]).toBeGreaterThan(0.16);"),
 ("    expect([left(\"shop\", 5), left(\"own\", 4),","    // A front's light looks out of its wall, and still goes as a front's, not as a board's.\n    for (const by of [\"shop\", \"venue\"] as const) expect(left(by, 2, { n, power: 2 }) / left(by, 0, { n, power: 2 }), by).toBeCloseTo(by === \"shop\" ? 1 : fades(0, 4.4, 2), 0);\n    expect(left(\"shop\", 3.6, { n })).toBeGreaterThan(0.02);\n    expect([left(\"shop\", 5), left(\"own\", 4),"),
])
