B='/home/user/SpinalTap/.claude/worktrees/lampiony/packages/engine/'
def sub(f,prs):
    s=open(B+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(B+f,'w').write(s)
sub('src/renderer/mapcity/lantern-shader.ts',[
("  /** How far its glass stands before its body: this much, and this share of the distance (m). */\n  lift: [0.004, 0.0003],","  /** How far its glass is drawn before its body, towards the eye: this much, and this share of the distance (m). Less, and from 12 m on the body comes through it in black shreds. */\n  lift: [0.004, 0.0015],"),
("frameless: [9, 19]","frameless: [8, 17]"),
("* (vSwell - 1.0) + out3 * (${f(L.lift[0])} + dist * ${f(L.lift[1])});","* (vSwell - 1.0) + (cameraPosition - position) / dist * (${f(L.lift[0])} + dist * ${f(L.lift[1])});"),
])
s=open(B+'test/lantern-look.test.ts').read()
i=s.index("    stage(s, eye).forEach((c, v) => {"); j=s.index("      expect([c.swell, c.rod]).toEqual([1, 0]);",i)
s=s[:i]+"""    stage(s, eye).forEach((c, v) => {
      // Towards the eye by a hair, so that it grows no wider and two panes meet at a corner.
      const p = vec(s.positions, v);
      const far = Math.hypot(...p.map((x, k) => eye[k]! - x));
      c.at.forEach((x, k) => expect(x).toBeCloseTo(p[k]! + ((eye[k]! - p[k]!) / far) * (0.004 + 0.0015 * far), 6));
"""+s[j:]
i=s.index("      out.slice(0, 16).forEach((c, v) => {"); j=s.index("    }\n    const heart",i)
s=s[:i]+"""      const from = [dist * 0.6, 0, dist * 0.8].map((x) => (x / dist) * (0.004 + dist * 0.0015));
      out.slice(0, 16).forEach((c, v) => {
        const p = vec(s.positions, v);
        const at = [AT.x, AT.y, AT.z];
        c.at.forEach((x, k) => expect(x - at[k]! - from[k]!, `${dist} ${v}`).toBeCloseTo((p[k]! - at[k]!) * c.swell, 2));
      });
      // Its foot goes straight down with them.
      expect(out[16]!.at[1]! - AT.y).toBeCloseTo((-LANTERN.high / 2) * out[16]!.swell, 2);
"""+s[j:]
open(B+'test/lantern-look.test.ts','w').write(s)
