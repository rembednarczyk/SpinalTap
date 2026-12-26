P='packages/engine/test/'
def sub(f,*prs):
    t=open(P+f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(P+f,'w').write(t)
sub('toon-pixel.ts',
('`), r and g; the mean without it. */\n  readonly pattern?: (u: number, v: number) => readonly [number, number];','`), r and g and maybe b; the mean without them. */\n  readonly pattern?: (u: number, v: number) => readonly [number, number, number?];'),
('/** The derivatives of a pixel on its own. */','/** The body of a stroke that leaves a wall\'s brightness alone. */\nconst BODY = 0.6118;\nconst patterned = (uv: Value): number[] => {\n  const [r, g, b = BODY] = pattern(...(uv as [number, number]));\n  return [r, g, b, 1];\n};\n/** The derivatives of a pixel on its own. */'),
('[...pattern(...(uv as [number, number])), 0, 1]','patterned(uv)'),
)
sub('paint-look.test.ts',
('dim: [0.05, 0.2], line: [0.12, 0.25],','dim: [0.03, 0.2], line: [0.12, 0.25], speck: [0.88, 0.96],'),
('''  /** How much of a line a pixel wide is left after the brush, along x or on the slant. */
  const left = (by: number, { quality = "high", slant = false, wide = 1 }: { quality?: RenderQuality; slant?: boolean; wide?: number } = {}) => {
    const own = wall * (1 + by);
    const got = paint((x, y) => ((slant ? x - y : y) >= 0 && (slant ? x - y : y) < wide ? [own, own, own, 1] : [wall, wall, wall, 1]), { quality }).out[0] as number;
    return (got - (film(wall)[0] as number)) / ((film(own)[0] as number) - (film(wall)[0] as number));
  };
''','''  const WAYS = { level: (_x: number, y: number) => y, upright: (x: number) => x, rising: (x: number, y: number) => x - y, falling: (x: number, y: number) => x + y } as const;
  type Way = keyof typeof WAYS;
  /** How much of the middle pixel's own colour is left after the brush. */
  const kept = (own: number, picture: Picture, quality: RenderQuality = "high") => ((paint(picture, { quality }).out[0] as number) - (film(wall)[0] as number)) / ((film(own)[0] as number) - (film(wall)[0] as number));
  /** The same of a line a pixel wide. */
  const left = (by: number, { quality = "high", way = "level" }: { quality?: RenderQuality; way?: Way } = {}) => {
    const own = wall * (1 + by);
    return kept(own, (x, y) => (WAYS[way](x, y) === 0 ? [own, own, own, 1] : [wall, wall, wall, 1]), quality);
  };
'''),
('dark and bright, level and slanting: a cornice','dark and bright, level, upright and slanting: a cornice'),
('for (const slant of [false, true]) expect(left(by, { quality, slant }), `${by} ${slant}`)','for (const way of Object.keys(WAYS) as Way[]) expect(left(by, { quality, way }), `${by} ${way}`)'),
('''  it("is not the edge of a broad thing''','''  it("is no crumb: what ends all round goes into the paint, where the brush looks often enough to tell", () => {
    for (const quality of ["high", "medium"] as const) for (const by of [-0.6, -0.3, 0.5]) for (const size of [1, 2]) {
      const own = wall * (1 + by);
      const crumb: Picture = (x, y) => (x >= 0 && x < size && y >= 0 && y < size ? [own, own, own, 1] : [wall, wall, wall, 1]);
      expect(kept(own, crumb, quality), `${quality} ${by} ${size}`).toBeLessThan(0.35);
    }
    // By the share of its difference it has to its own sides, from both sides of both numbers.
    const own = wall * 0.5;
    const along = (share: number) => {
      const side = wall - (wall - own) * (1 - share);
      return kept(own, (x, y) => (x === 0 && y === 0 ? [own, own, own, 1] : y === 0 ? [side, side, side, 1] : [wall, wall, wall, 1]));
    };
    expect(along(0.6)).toBeGreaterThan(0.95);
    expect(along(0.75)).toBeGreaterThan(0.95);
    expect(along(0.98)).toBeLessThan(0.35);
    expect(along(0.87)).toBeGreaterThan(along(0.98) + 0.1);
    expect(along(0.87)).toBeLessThan(along(0.75) - 0.1);
  });

  it("is not the edge of a broad thing'''),
('''    expect(share(0.02, 0.7)).toBeGreaterThan(0.1);
  });''','''    expect(share(0.02, 0.7)).toBeGreaterThan(0.1);
    // The first number: a wall in the deepest shade still has its strokes by their share.
    expect(share(0.035, 0.7)).toBeLessThan(0.1);
  });'''),
)
sub('paint-pass.test.ts',('''    // On both sides of the flag: a door's paint''','''    // The furniture baked before it stays the world's: a bench is painted, the one who sits on it is not.
    const street = new MeshSink();
    street.box({ x: 0, y: 0.4, z: 0 }, 1, 0.1, 0.4, [0.5, 0.4, 0.3, DRESS_FLAG.solid]);
    const [bench, count] = [[...street.colors], street.vertexCount];
    expect(bakeFigure(street, crowdProps(), { prop: "figure", x: 0, y: 0, z: 0, yaw: 0, shape: 0, scale: 1, variant: figureVariant({ pose: "sit", body: "a", seat: 0.45, look: 6 }) }, "high")).toBe(true);
    expect(street.vertexCount).toBeGreaterThan(count);
    expect(street.colors.slice(0, 4 * count)).toEqual(bench);
    // On both sides of the flag: a door's paint'''))
sub('wall-paint.test.ts',('''    expect(wallAt(5.45, [])).toBeGreaterThan(wallAt(6.25, []) * 1.02);
''','''    expect(wallAt(5.45, [])).toBeGreaterThan(wallAt(6.25, []) * 1.02);
    // And the shop fronts' light on the wall over them, which is there at all: more than on a house without a shop.
    const overShop = (y: number, style = 9, defines: readonly string[] = [PAINTED]) => toonPixel({ defines: ["FACADE", DUSK, ...defines], with: { vUV: [0.1, y], vUV2: wallMeta(3.2, 3, style, 0.3), duskNow: [1, 0, 0, 0], cameraPosition: [0, 1, 300] } }).slice(0, 3).reduce((s, x) => s + x, 0);
    expect(overShop(4.9)).toBeGreaterThan(overShop(4.9, 1) * 1.05);
    expect(overShop(4.6)).toBeCloseTo(overShop(5.3), 9);
    expect(overShop(4.6, 9, [])).toBeGreaterThan(overShop(5.3, 9, []) * 1.05);
'''))
