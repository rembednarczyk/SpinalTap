def sub(f,ps):
    s=open(f).read()
    for a,b in ps:
        assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(f,'w').write(s)
sub('packages/sim/src/world/police-driver.ts',[
("  // Where its way turns back at a point it aims at that point till it is there, then as far on from it: the one `look` ahead lies by its\n  // car then, its way in and out being one line.\n","  // Where its way turns back at a point it aims at that point till it is there: the one `look` ahead lies by its car or behind it then,\n  // its way in and out being one line. Nor is there a curve to steer by.\n"),
("const aim = fold === null ? along + look : there ? Math.max(along, fold) + look : fold;","const aim = fold === null || there ? along + look : fold;"),
("exact && !there ? curveAt","exact && fold === null ? curveAt")])
sub('packages/sim/src/content/barrier-index.ts',[
('import type { FurniturePiece }','import { BARRIER_THICKNESS } from "@seki/core";\nimport type { FurniturePiece }'),
("/** The thickest barrier's half (m), a city wall's: a piece reaches this far off its line. */\nconst HALF_THICK = 0.45;","/** The thickest barrier's half (m), a city wall's: a piece reaches this far off its line. */\nconst HALF_THICK = Math.max(...Object.values(BARRIER_THICKNESS)) / 2;")])
sub('packages/sim/test/police-turn-back.test.ts',[
("""    // 1.5 m short of it and 0.1 m left of it: 3 m on lies 1.5 m behind the point, by its car.
    const path = back(0);
    const car = carOn(path, 38.5, 1, -0.1);
    expect(Math.abs(pursue(car, path, 38.5, 14, Infinity, 0, undefined, true).steer)).toBeLessThan(0.4);
""","""    const path = back(0);
    const steer = (s: number, v: number, side: number): number => pursue(carOn(path, s, v, side), path, s, 14, Infinity, 0, undefined, true).steer;
    // 3 m short of it and 0.4 m left of it: 7.8 m on lies behind its car, to be steered to with all its stick.
    expect(Math.abs(steer(37, 3, -0.4))).toBeLessThan(0.5);
    // 1 m short of it on its line: straight on, no curve read across the point.
    expect(steer(39, 2, 0)).toBeCloseTo(0, 6);
""")])
sub('packages/sim/test/police-solids.test.ts',[
("""  it("reads each half metre: a place between two whole ones too", () => {
    const bent = overForSolids(north(), 20, (x, z, room) => Math.abs(z - 20.5) > 1e-6 + 2.3 || Math.abs(x) > 5 || room > 3 || Math.hypot(x - 1.2, z - 20.5) >= room);
    expect(bent).toBeLessThan(0);
  });
""","""  it("goes as far over as the place that asks for most, whichever comes first", () => {
    const two = (near: number, far: number): typeof clearOfMap => (x, z, room) => post(1.12 + near, 17)(x, z, room) && post(1.12 + far, 23)(x, z, room);
    expect([overForSolids(north(), 18, two(0.14, 0.01)), overForSolids(north(), 18, two(0.01, 0.14))].map((o) => Math.round(o * 10))).toEqual([-3, -3]);
  });

  it("reads each half metre: round a corner its nose's corner goes by a lamp between two whole ones", () => {
    const path = corner(4);
    const nose = offWay(path, 42.5, 0);
    const [w, l] = [-1.12 - 0.13, 2.3 + 0.06];
    const lamp = post(nose.x + nose.tz * w + nose.tx * l, nose.z - nose.tx * w + nose.tz * l);
    expect([42, 42.5, 43].map((s) => overAt(path, s, lamp) !== 0)).toEqual([false, true, false]);
    expect(overForSolids(path, 42, lamp)).not.toBe(0);
  });
"""),
('import { poseOn } from "../src/world/police-driver";','import { offWay, poseOn } from "../src/world/police-driver";')])
