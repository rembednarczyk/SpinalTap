B='/home/user/SpinalTap/.claude/worktrees/lampiony/packages/engine/'
def sub(f,prs):
    s=open(B+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(B+f,'w').write(s)
sub('src/renderer/mapcity/lantern-shader.ts',[
("""  /** From where to where (m) it goes over to one even light: how much larger than its body it is there, over its cap; how bright the light is, and how far to its heart's. */
  afar: [18, 35],
  cover: 1.15,
  even: [0.75, 0.5],
""","""  /** From where to where (m) its frame goes over to light, a dark line there a pixel wide that would flash: how bright its panes are then, and how much larger than its body, over its cap. */
  frameless: [9, 19],
  even: 0.75,
  cover: 1.15,
  /** A pane seen aslant is this much of one seen straight, so its corners still tell without the frame. */
  aslant: 0.72,
  /** From where to where (m) its heart goes over to one light all over the pane, this far to the heart's own. */
  flat: [18, 35],
  mean: 0.5,
"""),
("""const afar = (dist: string): string => `smoothstep(${f(L.afar[0])}, ${f(L.afar[1])}, ${dist})`;
""","""const past = ([from, to]: readonly [number, number], dist: string): string => `smoothstep(${f(from)}, ${f(to)}, ${dist})`;
"""),
("""${afar("dist")}) - 1.0) + normal * (""","""${past(L.frameless, "dist")}) - 1.0) + out3 * ("""),
("""  float far = ${afar(`px * ${f(LANTERN.wide / L.pixel)}`)};
""","""  float dist = px * ${f(LANTERN.wide / L.pixel)};
  float bare = ${past(L.frameless, "dist")};
"""),
("glass = mix(glass, ${f(L.even[0])}, far);","glass = mix(glass, ${f(L.even)}, bare) * mix(1.0, mix(${f(L.aslant)}, 1.0, smoothstep(0.2, 0.9, facing)), bare);"),
("heart = mix(heart, ${f(L.even[1])}, far);","heart = mix(heart, ${f(L.mean)}, ${past(L.flat, \"dist\")});"),
("vec4 lanternGlass(vec3 hue, vec2 uv, float px, float lamp) {","vec4 lanternGlass(vec3 hue, vec2 uv, float px, float facing, float lamp) {"),
("`px` a pixel's share of the pane, `lamp`","`px` a pixel's share of the pane, `facing` 1 where it looks straight at the eye, `lamp`"),
(" From afar it is one even light with no frame, over its cap and its edges\n * too,"," Farther off it has no frame, its light over its cap and its\n * edges too, and from afar no heart, one even light,"),
])
sub('src/renderer/mapcity/map-signs.ts',[("lanternGlass(col, uv, vPane, clamp(","lanternGlass(col, uv, vPane, vFacing, clamp(")])
sub('test/lantern-look.test.ts',[
("c.at.forEach((x, k) => expect(x).toBeCloseTo(p[k]! + n[k]! * lift, 6));","""const at = [AT.x, AT.y, AT.z];
      // Out of the body's face, and as much aside, so that two panes meet at a corner.
      expect(c.at.reduce((d, x, k) => d + (x - p[k]!) * n[k]!, 0)).toBeCloseTo(lift, 6);
      const grown = Math.hypot(...c.at.map((x, k) => (x - p[k]!) * (p[k]! - at[k]!)));
      if (n[1] === 0) expect(grown).toBeGreaterThan(lift * 0.1);"""),
("+ n[k]! * (0.004 + dist * 0.0003), 2));","+ n[k]! * (0.004 + dist * 0.0003), 1));"),
])
