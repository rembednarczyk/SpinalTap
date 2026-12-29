f='packages/sim/test/police-turn-back.test.ts'; s=open(f).read()
a='''  it("at Cicha's end it goes by the bollards'''
assert s.count(a)==1
s=s.replace(a,'''  it("on a call its step reads its place by which way it faces, on Tessen's hunt by the nearest point alone", () => {
    const out = way(190).points.slice(0, 31);
    const path = lanePath([...out, ...out.slice(0, -1).reverse()], [...out, ...out.slice(1)].map(() => 12));
    const along = (on: "call" | "hunt"): number => {
      const sim = morningOnGrafa();
      if (on === "hunt") hunted(sim, { x: 0, y: 0, z: 0 });
      const ctx = ctxOf(sim);
      const u = unitOf(patrolBeats()[0]!.unit, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, "respond", 50, path);
      const body = embody(ctx, u, 0);
      const { pos, q, vel } = carOn(path, path.length - 52, 2);
      Object.assign(body.car, { pos: { ...pos, y: body.car.pos.y }, q, vel });
      stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
      return u.along;
    };
    expect(along("call")).toBeCloseTo(path.length - 52, 1);
    expect(along("hunt")).toBeCloseTo(52, 1);
  });

'''+a)
open(f,'w').write(s)
f='packages/sim/test/police-solids.test.ts'; s=open(f).read()
a='''describe("a unit on a call over the links by a lamp (G-2188)", () => {
'''
assert s.count(a)==1
s=s.replace(a,a+'''  it("on Tessen's hunt, or on its way round something, it steers as ever", () => {
    const path = over(51, 104);
    const at = Array.from({ length: Math.floor(path.length) }, (_, s) => s).find((s) => overForSolids(path, s) !== 0)!;
    const steers = (hunt: boolean, aside: number): { got: number; ever: number; by: number } => {
      const sim = morningOnGrafa();
      if (hunt) hunted(sim, { x: 0, y: 0, z: 0 });
      const ctx = ctxOf(sim);
      const u = unitOf(patrolBeats()[0]!.unit, { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 60 }, "respond", at, path);
      const body = embody(ctx, u, 0);
      const { pos, q, vel } = carOn(path, at, 4, aside);
      Object.assign(body.car, { pos: { ...pos, y: body.car.pos.y }, q, vel });
      u.aside = aside;
      stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
      const as = (off: number): number => pursue(body.car, path, u.along, 14, Infinity, u.aside + off, undefined, false).steer;
      return { got: u.input.steer, ever: as(0), by: as(overForSolids(path, u.along)) };
    };
    for (const { got, ever, by } of [steers(true, 0), steers(false, 0.5)]) {
      expect(Math.abs(by - ever)).toBeGreaterThan(0.01);
      expect(got).toBeCloseTo(ever, 9);
    }
  });

''')
open(f,'w').write(s)
