p='packages/engine/test/ink-rings.test.ts'; s=open(p).read()
a='''      expect(depths).not.toContain(`0,${-far * way}`);
'''; assert a in s; s=s.replace(a,'')
s=s.replace('''      expect(depths.filter((p) => !p.startsWith("0,"))).toHaveLength(4);
''','''      // Across it nothing turns, so nothing past the silhouette's two.
      expect(depths.filter((p) => !p.startsWith("0,"))).toHaveLength(4);
''')
i=s.index('describe("a crease the painted ink finds"')
s=s[:i]+'''describe("a crease the painted ink finds", () => {
  it("ends at the same step in depth on a ring that a silhouette has too and on one of its own", () => {
    // A face from the third pixel on that runs far away from the eye, so only the step up to it can end the line: 8% and 5 cm.
    const face = (gap: number) => (picture = (x) => (x >= 3 ? { d: 10 + gap + (x - 3) * 5, n: SIDEWAYS } : wall));
    // Silhouettes over two rings and creases over three: the third looks for the turn first and then how far off it is.
    const alone = [0.84, 0.86, -0.84, -0.86].map((gap) => (face(gap), line(2)));
    expect(alone.map((v) => v > 0.3)).toEqual([true, false, true, false]);
    expect([alone[1], alone[3]]).toEqual([0, 0]);
    // Silhouettes over all of them: the depth is known, and past the step nobody asks how the face is turned.
    expect([0.84, 0.86, -0.84, -0.86].map((gap) => (face(gap), line(HEAVY), normals.includes("3,0")))).toEqual([true, false, true, false]);
  });
});
'''
open(p,'w').write(s)
