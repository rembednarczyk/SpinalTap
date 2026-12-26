p='packages/engine/src/npr/neon-look.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
i=s.index('  /**\n   * By a sign:'); j=s.index('  /** A wall is no lamp:')
s=s[:i]+'''  /**
   * By a sign: light of these strengths and up is a neon's close by. There the wall is up to `gain` brighter over all of the
   * above (a wine house by the second), and its house's colour goes over to the light's by `hue` (so too); `wide` is how much
   * it does so in any light of a neon, told by how clear its colour is (`clear`: a street lamp's is pale). The light of a pale
   * cold sign is `lilac`, as the vision's white boards are.
   */
  glow: { from: 0.18, to: 0.95, gain: [0.5, 0.4], hue: [0.42, 0.66], wide: [0.08, 0.22], clear: [0.7, 0.95], lilac: "#e29cff" },
'''+s[j:]
r('''and is this much darker all over. */
  knee: { from: 0.13, room: 0.25, wine: 0.55, dim: 0.88 },''','''and a house of each colour is so bright all over (\`ochre\`: a wine one of as clear a plaster). */
  knee: { from: 0.13, room: 0.25, wine: 0.55, bright: { violet: 1.18, wine: 0.88, ochre: 1.15, clear: [0.44, 0.5] } },'''.replace('\\`','`'))
r('''(1.0 + over / room)) * mix(1.0, ${f(L.knee.dim)}, wine);''','''(1.0 + over / room));
  seen *= mix(1.0, mix(mix(${f(L.knee.bright.wine)}, ${f(L.knee.bright.ochre)}, smoothstep(${L.knee.bright.clear.map(f).join(", ")}, clear)), ${f(L.knee.bright.violet)}, blue), red);''')
r('''  light /= max(dot(light, ${EYE}), 0.05);
  house = mix(house, light, max(${f(L.glow.wide)} * neon, ${f(L.glow.hue)} * glow));''','''  light = mix(${screen(L.glow.lilac)}, light, max(neon, smoothstep(0.9, 1.1, l.r / max(l.b, 0.0001))));
  light /= max(dot(light, ${EYE}), 0.05);
  house = mix(house, light, max(mix(${L.glow.wide.map(f).join(", ")}, wine) * neon, mix(${L.glow.hue.map(f).join(", ")}, wine) * glow));''')
r(''' * glow + ${f(L.glow.far)} * wine * neon * (1.0 - glow);''',' * glow;')
r('''/** A colour as linear light. */''','''/** A colour as the screen has it. */
const screen = (hex: string): string => vec3([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
/** A colour as linear light. */''')
open(p,'w').write(s)
p='packages/engine/src/renderer/mapcity/neon-sources.ts'; s=open(p).read()
r('close: { gain: 4, own: 1.8','close: { gain: 3.3, own: 1.8')
open(p,'w').write(s)
p='packages/engine/src/renderer/mapcity/prop-halo.ts'; s=open(p).read()
r('const FRAGMENT = /* glsl */ `','/** `glow`: how strong the light in the air round a lamp is, as GLSL; its pool on the ground stays. */\nconst fragment = (glow: string) => /* glsl */ `')
r('pow(k, 2.2) * 0.85 + pow(k, 9.0) * 0.7 :','${glow} :')
r('fragmentSource: FRAGMENT','fragmentSource: fragment(soft ? `${HALO.soft} * pow(k, 2.2) + ${HALO.core} * pow(k, 9.0)` : "pow(k, 2.2) * 0.85 + pow(k, 9.0) * 0.7")')
r('constructor(scene: Scene) {','constructor(scene: Scene, soft = false) {')
r('''/**
 * The street lamps' halos''','''/** Among the neons (ADR-0143 P1d-2) a lamp's wide light is this much, or it turns the front behind it brown; its core stays. */
const HALO = { soft: 0.53, core: 0.7 };

/**
 * The street lamps' halos''')
open(p,'w').write(s)
p='packages/engine/src/renderer/mapcity/lamp-halos.ts'; s=open(p).read()
r('new PropHaloMaterial(scene)','new PropHaloMaterial(scene, materials.cityLook.neons)')
open(p,'w').write(s)
