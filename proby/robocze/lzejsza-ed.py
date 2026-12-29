import json
p='test/ink-reads.test.ts'; s=open(p).read()
s=s.replace('import { type InkLight, PAINTED_INK } from','import { INK_MARK, type InkLight, PAINTED_INK } from')
s=s.replace('import { CONTACT_BLUR_FRAGMENT, CONTACT_SHADE, SHADE_STEP,','import { CONTACT_BLUR_FRAGMENT, CONTACT_SHADE, CONTACT_SHADE_TINT, SHADE_STEP,')
s=s.replace('["textureSampler", "depthSampler", "reachSampler"]','["textureSampler", "colorSampler", "depthSampler", "normalSampler", "reachSampler"]')
s+='''
describe("the whole painted line art over its tiles", () => {
  /** Seven by three tiles of four pixels. */
  const [W, H, TILES] = [28, 12, [7, 3]] as const;
  /** What the tiles of the middle row say, the rest nothing: x one or two tiles of one plane, y no floor near. */
  const TOLD: Readonly<Record<number, readonly [number, number]>> = { 1: [0.5, 0], 3: [0, 1], 5: [1, 0] };
  const told = (i: number, j: number): readonly [number, number] => (j === 1 && TOLD[i]) || [0, 0];
  /** A ledge three metres before the wall, its edge along the middle row of tiles; the sky on top, a passer-by and a lamp on it. */
  const depth = (_: number, y: number) => (y > 10 ? 0 : y > 5 ? 13 : 10);
  const mark = (x: number, y: number) => (y > 5 ? 1 : x === 10 ? INK_MARK.figure : x === 18 ? INK_MARK.glow : 1);
  const scene = (x: number, y: number) => [0.5 + x / 100, 0.4 + y / 100, 0.6, mark(x, y)];
  const normal = [0.6, 0, -0.8];
  const uniforms = (step: number) => ({
    texel: [1 / W, 1 / H], tiles: [...TILES], lineParams: [step, 0.035, 0.35, 70], shadeParams: [0, CONTACT_SHADE.strength, CONTACT_SHADE.threshold, 0], shadeTint: [...CONTACT_SHADE_TINT],
    inkColor: [0.02, 0.02, 0.05], inkStrength: 0.92, inkSide: [0, 1, 0], inkEye: [0, 0, 0], inkMiddle: [0, 0, 1], inkAcross: [0.8, 0, 0], inkUp: [0, 0.3, 0], airColor: [0.3, 0.2, 0.5], airDensity: 0.01, inkRim: [0, 0, 0, 0],
  });

  for (const shaded of [true, false]) it(`leaves the ink out in the very pixels of a tile on one plane${shaded ? ", the shade in those of one with no floor," : " with the shade off,"} and draws the rest as without tiles`, () => {
    const defines = ["WEBGL2", PAINTED_INK, ...(shaded ? ["SHADED"] : [])];
    const main = program(LINE_ART_FRAGMENT, defines);
    const parts = glslProgram(LINE_ART_FRAGMENT, defines, EXTERN);
    pictures = {
      [shaded ? "colorSampler" : "textureSampler"]: { w: W, h: H, at: scene, linear: false },
      ...(shaded ? { textureSampler: { w: W / 2, h: H / 2, at: () => [1, 0, 0, 1], linear: false } } : {}),
      depthSampler: { w: W, h: H, at: (x, y) => [depth(x, y)], linear: false },
      normalSampler: { w: W, h: H, at: () => normal, linear: false },
      reachSampler: { w: TILES[0], h: TILES[1], at: (i, j) => [...told(i, j), 0, 1], linear: false },
    };
    // With rings of a pixel and a half, five of them go past the first tile: only two tiles of one plane leave them out.
    for (const [step, one] of [[1, 5], [1.5, 0]] as const) {
      const inked = new Set<number>();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const globals = { ...SAMPLERS, ...uniforms(step), vUV: [(x + 0.5) / W, (y + 0.5) / H] };
        const [r, g, b, alpha] = scene(x, y) as [number, number, number, number];
        const name = `${x}, ${y}, step ${step}`;
        const { color } = main(globals);
        if (depth(x, y) <= 0) {
          expect(color, name).toEqual([r, g, b, 1]);
          continue;
        }
        const tile = Math.floor(x / 4);
        const [plane, bare] = told(tile, Math.floor(y / 4));
        const k = shaded && bare === 0 ? CONTACT_SHADE.strength : 0;
        const under = [r, g, b].map((c, i) => c * (1 - k) + c * CONTACT_SHADE_TINT[i]! * k);
        /** The ink's own function over that, told by hand how far it is clear. */
        const ink = (clear: number) => parts.call("paintedInk", [under, alpha, normal, depth(x, y), clear], globals).value as number[];
        const want = ink(plane === 1 ? 9 : plane === 0.5 ? one : 0);
        color.forEach((c, i) => expect(c, name).toBeCloseTo(i < 3 ? want[i]! : 1, 9));
        // The ledge's edge has ink in every tile, and the clear ones lose it: what is under it is left.
        if (y !== 5 || alpha !== 1) continue;
        expect(under[0]! - ink(0)[0]!, name).toBeGreaterThan(0.02);
        if (under[0]! - color[0]! > 0.02) inked.add(tile);
        else expect(color[0], name).toBeCloseTo(under[0]!, 9);
      }
      expect([...inked]).toEqual([0, 1, 2, 3, 4, 5, 6].filter((i) => i !== 5 && (i !== 1 || one === 0)));
    }
  });
});
'''
open(p,'w').write(s)

p='test/painted-ink.test.ts'; s=open(p).read()
a='''    expect([wide(10, 5) > 0.5, wide(10, 9)]).toEqual([true, 0]);
'''
assert a in s
s=s.replace(a,a+'''    // At 50 m an even hand has three rings there and the heaviest four: it is the heaviest one that has to fit.
    corner(50, 1);
    expect([f("inkWeight", 50, 0.5) * INK.crease[1] < 3, f("inkWeight", 50, 1) * INK.crease[1] > 3, wide(50, 5) > 0.3, wide(50, 9)]).toEqual([true, true, true, 0]);
''')
open(p,'w').write(s)

p='../app/test/city-cost-start.test.ts'; s=open(p).read()
s=s.replace('''    let line: string[] = [];
    while (next''','''    let line: string[] = [];
    let took = 0;
    while (next''')
s=s.replace('''      pace.ms += slower;
''','''      pace.ms += slower;
      took += p.at.now;
''')
s=s.replace("return { pages, shown, line };","return { pages, shown, line, took };")
s=s.replace('''const { pages, shown, line } = await runPages("?koszt=moc");''','''const { pages, shown, line, took } = await runPages("?koszt=moc");''')
s=s.replace('''    expect(line[1]).toMatch(/^baza ×4 46\\.0 /);
''','''    expect(line[1]).toMatch(/^baza ×4 46\\.0 /);
    // The short windows of the card's run: with eight loadings of 14 s it is over within five minutes.
    expect(took).toBeGreaterThan(POWER_RUN.length * (CARD_TIMES.settle + CARD_TIMES.measure));
    expect(took + 8 * 14_000).toBeLessThan(310_000);
''')
open(p,'w').write(s)
