B='/home/user/SpinalTap/.claude/worktrees/lampiony/packages/engine/'
def sub(f,prs):
    s=open(B+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(B+f,'w').write(s)
sub('src/renderer/mapcity/lantern.ts',[
("""  for (const { corners, n } of panes(at, yaw)) quadUv(sink, corners, n, color, CORNERS, trimMeta(0.5));
""","""  const from = sink.normals.length;
  for (const { corners, n } of panes(at, yaw)) quadUv(sink, corners, n, color, CORNERS, trimMeta(0.5));
  // One normal for all its faces: the painted ink draws a line where they turn, over the glass, and from afar that dark
  // pixel flashes. The frame of the glass tells its corners.
  for (let i = from; i < sink.normals.length; i += 3) sink.normals.splice(i, 3, 0, -1, 0);
"""),
])
sub('src/renderer/mapcity/lantern-shader.ts',[
("how bright its panes are then, and how much larger than its body, over its cap. */","how bright its panes are then. */"),
("  cover: 1.15,\n",""),
("(vSwell * mix(1.0, ${f(L.cover)}, ${past(L.frameless, \"dist\")}) - 1.0)","(vSwell - 1.0)"),
(""" * dark body shows, itself faintly of that colour. Farther off it has no frame, its light over its cap and its edges too,
 * and from afar no heart, one even light. It is held""",""" * dark body shows, itself faintly of that colour. Farther off it has no frame and from afar no heart, one even light a
 * little dimmer on the panes seen aslant. It is held"""),
])
sub('test/lantern-look.test.ts',[
("* (c.swell * 1.15 + (0.004","* (c.swell + (0.004"),
("* out[16]!.swell * 1.15 - 0.004","* out[16]!.swell - 0.004"),
("one even light over its body and its cap\"","one even light on every pane\""),
("return Math.atan2(b.normals[2]!, b.normals[0]!); });","const [p, q] = [vec(b.positions, 0), vec(b.positions, 1)]; return Math.atan2(p[0] - q[0], q[2] - p[2]); });"),
("    // The cap reaches over it by an eighth","    // Its faces have one normal, so that the ink draws no line over the glass where they meet.\n    expect(new Set(Array.from({ length: 20 }, (_, v) => vec(s.normals, v).join()))).toEqual(new Set([\"0,-1,0\"]));\n    // The cap reaches over it by an eighth"),
])
