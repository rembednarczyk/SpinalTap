import re
B='/home/user/SpinalTap/.claude/worktrees/lampiony/packages/engine/src/renderer/mapcity/'
def sub(f,prs):
    s=open(B+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(B+f,'w').write(s)
sub('lantern-shader.ts',[
("""round every pane where the
 * dark body shows. From afar it is held as the curtains' rods are (`ROD_LOOK`): never under two pixels wide and as much
 * dimmer as it is larger, its frame spread over the pixel it falls in, so nothing of it flashes as the eye moves.
""","""round every pane where the
 * dark body shows, itself faintly of that colour. From afar it is one even light with no frame, over its cap and its edges
 * too, and held as the curtains' rods are (`ROD_LOOK`): never under two pixels wide and as much dimmer as it is larger, so
 * nothing of it flashes as the eye moves.
"""),
("""  frame: [0.06, 0.1],
  spread: 0.3,
""","""  frame: [0.045, 0.075],
  spread: 0.3,
  /** The frame's own light at night, of the lantern's colour. */
  rim: 0.12,
  /** From where to where (m) it goes over to one even light: how much larger than its body it is there, over its cap; how bright the light is, and how far to its heart's. */
  afar: [18, 35],
  cover: 1.15,
  even: [0.75, 0.5],
"""),
("""  edge: 0.5,
  /** By day the glass of a lamp that is out, of its light at night. */
  day: 0.35,
""","""  edge: 0.5,
  /** Vermilion, the one colour with little green and less blue, would go coral in cream: this share of the cream, and its own edge. */
  ember: { green: 0.4, blue: 0.2, white: 0.5, edge: 0.72 },
  /** By day the glass of a lamp that is out, of its light at night; how much brighter its middle is than its edge. */
  day: 0.52,
  noon: 0.15,
"""),
("""const is = (seed""","""const afar = (dist: string): string => `smoothstep(${f(L.afar[0])}, ${f(L.afar[1])}, ${dist})`;
const is = (seed"""),
("""        vWorld += out3 * half3 * (vSwell - 1.0) + normal""","""        vWorld += out3 * half3 * (vSwell * mix(1.0, ${f(L.cover)}, ${afar("dist")}) - 1.0) + normal"""),
("""  float soft = min(px, ${f(L.spread)});
""","""  float far = ${afar(`px * ${f(LANTERN.wide / L.pixel)}`)};
  float ember = step(hue.g, ${f(L.ember.green)}) * step(hue.b, ${f(L.ember.blue)});
  float soft = min(px, ${f(L.spread)});
"""),
("""min(e.x, e.y));
""","""min(e.x, e.y));
  glass = mix(glass, ${f(L.even[0])}, far);
"""),
("""length(uv - vec2(0.5, 0.42)))) * lamp;
  vec3 lit = mix(hue * ${f(L.edge)}, mix(hue, ${vec3(L.cream)}, ${f(L.white)}) * ${f(L.heart)}, heart);
  return vec4(lit, glass * mix(${f(L.day)}, 1.0, lamp));
""","""length(uv - vec2(0.5, 0.42))));
  heart = mix(heart, ${f(L.even[1])}, far);
  vec3 own = hue * mix(${f(L.edge)}, ${f(L.ember.edge)}, ember) * (1.0 + ${f(L.noon)} * heart * (1.0 - lamp));
  vec3 lit = mix(own, mix(hue, ${vec3(L.cream)}, ${f(L.white)} * mix(1.0, ${f(L.ember.white)}, ember)) * ${f(L.heart)}, heart * lamp);
  return vec4(mix(hue * ${f(L.rim)} * lamp, lit, glass), mix(${f(L.day)}, 1.0, lamp));
"""),
])
sub('lantern-lines.ts',[('"#00d8f4", "#ff3a26"','"#00d8f4", "#ff4a22"')])
