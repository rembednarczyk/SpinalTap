def sub(p, pairs):
  s=open(p).read()
  for a,b in pairs:
    assert s.count(a)>=1,(p,s.count(a),a[:90]); s=s.replace(a,b)
  open(p,'w').write(s)
T='test/'
sub(T+'wall-coat.test.ts',[
('toBeCloseTo(1.98, 6)','toBeCloseTo(2.12, 6)'),('expect(coat({ v: 0 })[0]).toBeCloseTo(1.2, 6);','expect(coat({ v: 0 })[0]).toBeCloseTo(1.12, 6);'),
('places: [1, 0] })[0]).toBeCloseTo(0.94, 6)','places: [1, 0] })[0]).toBeCloseTo(0.84, 6)'),
('pale: 0 })[0]).toBeCloseTo(1.2, 6)','pale: 0 })[0]).toBeCloseTo(1.12, 6)'),
('has four flat tones, each under a quarter lighter than the one before it on the screen','has four flat tones, each under a third lighter than the one before it on the screen, and thin strokes between them'),
('[0.94, 1.2, PLAIN, 1.98].map','[0.84, 1.12, PLAIN, 2.12].map'),('toBeLessThan(1.25);\n','toBeLessThan(1.33);\n    // The later half of the strokes there is thin: 0.45 of its tone.\n    expect(coat({ v: -0.15 })[0]).toBeCloseTo(PLAIN - 0.45 * (PLAIN - 1.12), 6);\n    expect(coat({ pale: -0.2 })[0]).toBeCloseTo(PLAIN + 0.45 * (2.12 - PLAIN), 6);\n    expect([-0.09, -0.11].map((v) => coat({ v })[0]! < 1.13)).toEqual([true, false]);\n'),
('if (Math.abs(c - PLAIN) > Math.abs(tone - PLAIN) / 2) lo','if (Math.abs(c - PLAIN) > Math.abs(tone - PLAIN) / 5) lo'),
('has an eighth of the dark strokes on the open wall, half more where they hang','has a fifth of the dark strokes on the open wall, two fifths more where they hang'),
('share(1.2, {})).toBeCloseTo(0.13, 2)','share(1.12, {})).toBeCloseTo(0.2, 2)'),
('share(1.2, { places: [0.4, 0] })).toBeCloseTo(0.33, 2)','share(1.12, { places: [0.4, 0] })).toBeCloseTo(0.368, 2)'),
('share(1.2, { gather: 0.7 })).toBeCloseTo(0.3, 2)','share(1.12, { gather: 0.7 })).toBeCloseTo(0.34, 2)'),
('share(1.2, { gather: 0.3 })).toBeCloseTo(0, 2)','share(1.12, { gather: 0.3 })).toBeCloseTo(0.06, 2)'),
('share(1.2, { places: [1, 0], gather: 1 })','share(1.12, { places: [1, 0], gather: 1.2 })'),
('and a fifth of the pale ones','and a quarter of the pale ones'),
('[0]! - 0.94) < 0.13)','[0]! - 0.84) < 0.14)'),
('share(1.98, { pale: true })).toBeCloseTo(0.2, 2)','share(2.12, { pale: true })).toBeCloseTo(0.26, 2)'),
('share(1.98, { pale: true, places: [0, 1] })','share(2.12, { pale: true, places: [0, 1] })'),
('share(1.98, { pale: true, gather: 0.8 })).toBeCloseTo(0.11, 2)','share(2.12, { pale: true, gather: 0.8 })).toBeCloseTo(0.17, 2)'),
('coat({ v: -0.13 + 0.074, steep: 0.1 })[0]).toBeCloseTo(1.2, 2)','coat({ v: -0.1 + 0.074, steep: 0.1 })[0]).toBeCloseTo(1.12, 2)'),
('coat({ v: -0.13 + 0.05, steep: 0.1 })[0]).toBeGreaterThan(1.21)','coat({ v: -0.1 + 0.05, steep: 0.1 })[0]).toBeGreaterThan(1.13)'),
('coat({ v: -0.13 + 0.0025 })[0]).toBeCloseTo(1.2, 6)','coat({ v: -0.1 + 0.0025 })[0]).toBeCloseTo(1.12, 6)'),
('(PLAIN - 1.2);','(PLAIN - 1.12);'),
('coat: inside(-0.35) }','coat: inside(-0.385) }'),('where 0.35 of them are there: past 0.44 of a place','where 0.385 of them are there: past 0.44 of a place'),
('["wearDeep"] as number) > 0.6;','["wearDeep"] as number) > 0.5;'),
('const dark = 1.2 / PLAIN;','const dark = 1.12 / PLAIN;'),('and a little weaker on an ochre house','and a fifth stronger on an ochre house'),('dark ** 0.95','dark ** 1.2'),
])
sub(T+'wall-stucco.test.ts',[('keep 0.7 of their drawing','keep 0.4 of their drawing'),('dark(3.15, 1)).toBeCloseTo(0.7, 2)','dark(3.15, 1)).toBeCloseTo(0.4, 2)')])
sub(T+'wall-net.test.ts',[('["wearDeep"]).toBeCloseTo(0.45, 6)','["wearDeep"]).toBeCloseTo(0.3, 6)'),
('at2(from, 5.376 + 0.13 - 0.04).k','at2(from + 0.027, 5.376 + 0.13 - 0.038).k'),
('expect(on(from + o, t - 0.034)).toBeLessThan(0.05);','// The line comes out of the frame, to the ring.\n      expect(on(from + o, t - 0.034)).toBe(1);\n      expect(on(from + o, -0.015)).toBe(1);\n      expect(on(from + o, -0.025)).toBeLessThan(0.05);')])
sub(T+'facade2077-inserts.test.ts',[('new Set([0.5, 0.625]));','''new Set([0.5, 0.625, 0.75]));
    // The three that are to be read from the street: the ramen's, the clinic and the pharmacy beside it.
    expect(clinicCell().fronts.filter(({ f }) => wallState(f) === BARE_STATE).map(({ d }) => d.id).sort()).toEqual(["w67499276", "w67499277", "w67499278"]);'''),('import { CENTER_STATE, wallState }','import { BARE_STATE, CENTER_STATE, wallState }')])
s=open(T+'wall-wear.test.ts').read()
i=s.index('  it("is a running bond of two reds with a grey joint"'); j=s.index('  it("lies in the shade of the plaster\'s edge')
s=s[:i]+'''  it("is a running bond of two rusty reds with a pale joint, every second one left from afar", () => {
    const brick = (x: number, y: number, px = 0.0005) => wear("wearBricks", [[x, y], [px, px]]).value as number[];
    // 26 by 7.5 cm, every second course half a brick on.
    const joint = hexOf(WALL_WEAR.brick.joint);
    for (const [x, y] of [[0.0005, 0.03], [0.2605, 0.03], [0.1, 0.0005], [0.1, 0.0755], [0.1305, 0.1], [0.3905, 0.1]] as const) brick(x, y).forEach((c, i) => expect(c, `${x}, ${y}`).toBeCloseTo(joint[i]!, 2));
    const [dim, pale] = [hexOf(WALL_WEAR.brick.dim), hexOf(WALL_WEAR.brick.pale)];
    const shares = Array.from({ length: 40 }, (_, i) => (brick(0.13 + 0.26 * i, 0.0375)[0]! - dim[0]) / (pale[0] - dim[0]));
    expect(Math.min(...shares)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...shares)).toBeLessThanOrEqual(1);
    expect(Math.max(...shares) - Math.min(...shares)).toBeGreaterThan(0.8);
    // The joint: 6 mm each way, and no less than 0.4 of a pixel.
    const off = (mm: number, px = 0.0005) => Math.abs(brick(0.13, mm / 1000, px)[2]! - brick(0.13, 0.0375, px)[2]!) / Math.abs(joint[2] - brick(0.13, 0.0375, px)[2]!);
    expect(off(5.7)).toBeGreaterThan(0.99);
    expect(off(6.3)).toBeLessThan(0.01);
    expect(off(2, 0.014)).toBeGreaterThan(0.7);
    // 20 m off (3 cm to a pixel) the courses go by two, and past 7 cm to a pixel there is one red between the two.
    const seen = (x: number, y: number, px: number) => brick(x, y, px)[2]!;
    expect(seen(0.13, 0.0005, 0.025)).toBeGreaterThan(seen(0.13, 0.0755, 0.025) + 0.1);
    brick(0.13, 0.0005, 0.07).forEach((c, i) => expect(c).toBeCloseTo((dim[i]! + pale[i]!) / 2, 5));
  });

'''+s[j:]
s=s.replace("[1.3, 11, 2.7, 3.1, 3.1, 3.689, 0.9, 3]","[1.3, 11, 2.7, 3.1, 3.689, 0.9, 3]").replace('import { type WallAt','import { WALL_WEAR } from "../src/npr/wall-wear";\nimport { type WallAt',1)
open(T+'wall-wear.test.ts','w').write(s)
s=open(T+'wall-inserts.test.ts').read()
def r(a,b):
  global s
  assert s.count(a)>=1,a[:80]; s=s.replace(a,b)
r('x0: number; sill: number };','x0: number; sill: number; head: number };')
r('a.seed, a.x0, a.sill]','a.seed, a.x0, a.sill, a.head]')
r('x0: 0.9, sill: 0.72 };','x0: 0.9, sill: 0.72, head: 2.4 };')
r('sill: pane[2] * g.storey };','sill: pane[2] * g.storey, head: pane[3] * g.storey };')
open(T+'wall-inserts.test.ts','w').write(s)
