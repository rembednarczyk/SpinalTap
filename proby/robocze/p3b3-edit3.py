B='/home/user/SpinalTap/.claude/worktrees/lampiony/packages/engine/test/'
def sub(f,prs):
    s=open(B+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(B+f,'w').write(s)
sub('lantern-lines.test.ts',[
("import { LANTERN, LANTERN_COLORS,","import { HOOK, LANTERN, LANTERN_COLORS,"),
("LANTERN_FANS, LINE_SAG,","LANTERN_FANS, LANTERN_MAST, LINE_SAG, type LineCable,"),
("""      // At 286 the crown of a tree stands where two of the three would hang.
      expect(cables.length, `${x}`).toBe(x === 286 ? 1 : crossing ? 4 : 3);""","""      // At 286 the crown of a tree stands where one of the three would hang.
      expect(cables.length, `${x}`).toBe(x === 286 ? 2 : crossing ? 4 : 3);"""),
("toHaveLength(47)","toHaveLength(48)"),
("""  it("are tied to the drawn fronts, on their plaster under the eaves, none on a landmark nor within 4 m of one", () => {""","""  /** Where nothing is tied: a landmark, and a church, one with a recipe of its own or not. */
  const spared = (f: (typeof frames)[number]): boolean => isLandmarkFrame(f) || f.b.use === "church";

  it("are tied by hooks to the drawn fronts, on their plaster under the eaves and 30 cm off every window, none on a landmark nor a church nor within 4 m of one, but the last fan to its mast", () => {"""),
("""    expect(walls.some(({ f }) => isLandmarkFrame(f))).toBe(true);
    for (const c of STREET_CABLES) for (const e of [c.a, c.b]) {
""","""    expect(walls.some(({ f }) => isLandmarkFrame(f))).toBe(true);
    expect(walls.some(({ f }) => spared(f) && !isLandmarkFrame(f))).toBe(true);
    let masted = 0;
    for (const c of STREET_CABLES) for (const [i, e] of c.hooks.map((h) => h.at).entries()) {
      const { n } = c.hooks[i]!;
      const tied = i === 0 ? c.a : c.b;
      expect([tied.x - e.x, tied.y - e.y, tied.z - e.z]).toEqual([n.x * HOOK.reach, 0, n.z * HOOK.reach].map((v) => expect.closeTo(v, 9)));
      if (i === 0 && Math.abs(e.x - LANTERN_MAST.x) < 0.01) {
        expect([e.z, n.z]).toEqual([LANTERN_MAST.z - LANTERN_MAST.wide / 2, -1].map((v) => expect.closeTo(v, 6)));
        expect(e.y).toBeLessThan(LANTERN_MAST.top - 0.2);
        masted++;
        continue;
      }
"""),
("expect([w.blind, isLandmarkFrame(f)], `${e.x}`).toEqual([false, false]);","expect([w.blind, spared(f)], `${e.x}`).toEqual([false, false]);\n      expect(w.nx * n.x + w.nz * n.z, `${e.x}`).toBeGreaterThan(0.999);"),
("expect(e === c.a ? w.nz : -w.nz,","expect(i === 0 ? w.nz : -w.nz,"),
("expect(glass.filter((g) => u > g.u0 - 0.05 && u < g.u1 + 0.05 && e.y - f.b.base > g.y0 - 0.05 && e.y - f.b.base < g.y1 + 0.05), `${e.x} ${e.y}`).toEqual([]);","const y = e.y - f.b.base;\n      expect(Math.min(9, ...glass.map((g) => Math.hypot(Math.max(g.u0 - u, u - g.u1, 0), Math.max(g.y0 - y, y - g.y1, 0)))), `${e.x} ${e.y}`).toBeGreaterThan(0.3);"),
("""      expect(near.find((n) => isLandmarkFrame(n.x.f))!.d, `${e.x}`).toBeGreaterThan(4);
    }
""","""      expect(near.find((q) => spared(q.x.f))!.d, `${e.x}`).toBeGreaterThan(4);
    }
    expect(masted).toBe(3);
    // The mast stands on the paving, 0.5 to 1 m before the church's wall.
    const m = { x: LANTERN_MAST.x, y: 0, z: LANTERN_MAST.z };
    const wall = Math.min(...walls.filter(({ f }) => spared(f)).map((w) => off(w, m).d));
    expect(wall).toBeGreaterThan(0.5);
    expect(wall).toBeLessThan(1);
    expect(LANTERN_MAST.foot).toBeLessThan(ground(m.x, m.z)!);
"""),
("""    const moved = (c: SpanCable,""","""    const plain = ({ a, b, sag, lanterns }: LineCable): SpanCable => ({ a, b, sag, lanterns });
    const moved = (c: SpanCable,"""),
("""lineCable([1, 2, 3, 4, 5, 15, 2]);
    expect([c.a, c.b, c.lanterns]).toEqual([{ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 15 }, "#00d8f4"]);
    expect(lineCable([1, 2, 3, 4, 5, 15, null]).lanterns)""","""lineCable([1, 2, 3, 4, 5, 15, 2, 90, 180]);
    const near = (x: number, y: number, z: number) => ({ x: expect.closeTo(x, 9), y, z: expect.closeTo(z, 9) });
    expect([c.a, c.b, c.lanterns]).toEqual([near(1, 2, 3.1), near(3.9, 5, 15), "#00d8f4"]);
    expect(c.hooks.map((h) => h.at)).toEqual([{ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 15 }]);
    expect(lineCable([1, 2, 3, 4, 5, 15, null, 90, 180]).lanterns)"""),
("first 0.8 m from the northern wall","first 0.8 m from the northern hook"),
])
s=open(B+'lantern-lines.test.ts').read()
s=s.replace("    const plain = ({ a, b, sag, lanterns }: LineCable): SpanCable => ({ a, b, sag, lanterns });\n","").replace(" type LineCable,","")
open(B+'lantern-lines.test.ts','w').write(s)
sub('lantern-look.test.ts',[
("near.vertexCount).toBe(own.length * 6 * 16);","near.vertexCount).toBe(own.length * 6 * 16);"),
("lanternSpots(c!).length * 52)).toBe(pieces * 16);","lanternSpots(c!).length * 52 + 2 * 48)).toBe(pieces * 16);"),
])
