import re
p='src/npr/neon-look.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a
    s=s.replace(a,b)
r('''  edge: 0.08,
  soft: 2.5,''','''  edge: { bare: 0.22, painted: 0.08 },
  soft: 2.5,''')
r('''  /** The light's colour goes over to this pale one by `pale`, and `own` of it shows a wall its own paint. */
  white: [0.8, 0.74, 0.78],
  pale: 0.2,
  own: 0.3,''','''  /** The light's colour goes over to this pale one by `pale`, and `own` of it shows a wall its own paint. */
  white: [0.8, 0.74, 0.78],
  pale: 0.1,
  own: 0.45,''')
a=s.index('  /**\n   * The vision\'s shade: plum'); b=s.index('  /** The dusk brings a pastel wall')
s=s[:a]+'''  /**
   * Every house has one dark, clear colour at night, after the hue of its plaster: \`slate\` a grey or a cold one, \`violet\` a
   * mauve one (red over green by \`red\`, blue over red by \`blue\`), \`wine\` a tan, a red or a brick one. A paint clearer than
   * \`clear\` that is none of the last two (an awning, a door) keeps its own. The wall is turned to it by \`dark\` in the shade
   * and by \`lit\` in the full light, between these brightnesses; the light makes it brighter and hardly another colour.
   */
  house: { slate: "#2e3150", violet: "#332b57", wine: "#4a2236", red: [1.085, 1.13], blue: [0.92, 1.02], clear: [0.35, 0.5], dark: 0.85, lit: 0.6, from: 0.08, to: 0.32 },
  /** A wall is no lamp: over this brightness it goes on up to \`room\` more at the most; a wine one is darker. */
  knee: { from: 0.13, room: 0.16, wine: 0.7 },
  /** The light of the lit sky in the shade, over a wall's own paint, in linear light: the vision has 0.25 of it; a cold paint (green over red, from and from which on wholly) has more. */
  sky: { light: 0.3, tint: "#443c66", cold: [1, 1.08], more: 2 },
'''.replace('\\`','`')+s[b:]
r('  trim: 1.35,','  trim: 1.3,')
r('spill: { reach: 9, gain: 1 },','spill: { reach: 9, gain: 1.4 },')
r('float w = max(${f(L.edge)} * from, px);','''#if defined(PAINTED)
  float w = max(${f(L.edge.painted)} * from, px);
#else
  float w = max(${f(L.edge.bare)} * from, px);
#endif''')
r('/** A colour of the shade as the screen has it, its strongest part at 1. */\nconst shade = (hex: string): string => {\n  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));\n  return vec3(c.map((x) => x / Math.max(...c)));\n};','''/** A colour as the screen has it, at the brightness 1. */
const hueOf = (hex: string): string => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const l = c.reduce((sum, x, i) => sum + x * SEEN[i]!, 0);
  return vec3(c.map((x) => x / l));
};''')
r('''  vec3 sky = own * ${linear(L.shade.plum)} * ${f(L.sky)};''','''  vec3 sky = own * ${linear(L.sky.tint)} * ${f(L.sky.light)} * mix(1.0, ${f(L.sky.more)}, smoothstep(${L.sky.cold.map(f).join(", ")}, paint.g / max(paint.r, 0.001)));''')
a=s.index("/** A wall's shade between the lights"); b=s.index('#endif\n`;\n\n/** Round the dusk')
s=s[:a]+'''/** A wall at night in the one colour of its house (\\`hue\\`: its plaster's own), and no brighter than a wall is. */
vec3 neonHouse(vec3 color, vec3 hue, float night) {
  float red = smoothstep(${L.house.red.map(f).join(", ")}, hue.r / max(hue.g, 0.001));
  float blue = smoothstep(${L.house.blue.map(f).join(", ")}, hue.b / max(hue.r, 0.001) * 1.1);
  float wine = red * (1.0 - blue);
  float top = max(hue.r, max(hue.g, hue.b));
  float clear = (top - min(hue.r, min(hue.g, hue.b))) / max(top, 0.001);
  float plaster = max(red, 1.0 - smoothstep(${L.house.clear.map(f).join(", ")}, clear));
  float l = dot(color, ${EYE});
  float knee = ${f(L.knee.from)} * mix(1.0, ${f(L.knee.wine)}, wine);
  float room = ${f(L.knee.room)} * mix(1.0, ${f(L.knee.wine)}, wine);
  float over = max(l - knee, 0.0);
  float seen = l - over + over / (1.0 + over / room);
  vec3 house = mix(${hueOf(L.house.slate)}, mix(${hueOf(L.house.wine)}, ${hueOf(L.house.violet)}, blue), red);
  float share = mix(${f(L.house.dark)}, ${f(L.house.lit)}, smoothstep(${f(L.house.from)}, ${f(L.house.to)}, l)) * plaster;
  return mix(color, mix(color / max(l, 0.0001), house, share) * seen, night);
}
'''+s[b:]
r('  float neonDim = dot(albedo','  vec3 neonHue = albedo;\n  float neonDim = dot(albedo')
r('neonWall(neonShade(color, albedo, known), min(','neonWall(color, min(')
r('vWorldPos, n, known);\n    color','vWorldPos, n, known);\n    wall = neonHouse(wall, neonHue, neonNight);\n    color')
open(p,'w').write(s)
p='src/renderer/mapcity/neon-sources.ts'; s=open(p).read()
r('sign: { size: 1.7, gain: 1.5,','sign: { size: 1.7, gain: 0.85,')
r('own: { gain: 1.5, reach: 8 }','own: { gain: 2.8, reach: 9 }')
r('many times stronger than a board','many times stronger than a board of the map')
open(p,'w').write(s)
