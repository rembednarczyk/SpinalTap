import re
p='packages/engine/src/npr/neon-look.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r('''mauve one (red over green by `red`, blue over red by `blue`), `wine` a tan, a red or a brick one. A paint clearer than''','''mauve one (red over green by `red`, blue over red by `blue`), `wine` a tan, a red or a brick one, `plum` every other cold one
   * (by its `seed`: two blue houses side by side are no longer one). A paint clearer than''')
r('''wine: "#502033", red:''','''wine: "#502033", plum: "#46284a", seed: 0.5, red:''')
r('''  /** A wall is no lamp:''','''  /**
   * By a sign: light of these strengths and up is a neon's close by. There the wall is up to `gain` brighter over all of the
   * above, and its house's colour goes over to the light's by `hue`; `wide` is how much it does so in any light of a neon,
   * told by how clear its colour is (\`clear\`: a street lamp's is pale).
   */
  glow: { from: 0.4, to: 1.4, gain: 0.6, hue: 0.42, wide: 0.12, clear: [0.7, 0.95] },
  /** A wall is no lamp:'''.replace('\\`','`'))
r('trim: [1.45, 1.22]','trim: [1.45, 1.4]')
r('''/** A wall's colour with the neons' light on it; paint = the wall's own, not dimmed by the dusk, known = \\`neonKnown\\` by night. */
vec3 neonWall(vec3 color, vec3 paint, vec3 p, vec3 n, float known) {
  vec4 l = neonAround(p + n * ${f(L.off)});
''','''/** A wall's colour with the neons' light \\`l\\` on it; paint = the wall's own, not dimmed by the dusk, known = \\`neonKnown\\` by night. */
vec3 neonWall(vec3 color, vec3 paint, vec4 l, float known) {
''')
r('''/** A wall at night in the one colour of its house (\\`hue\\`: its plaster's own), no brighter than a wall is, its stucco lighter. */
vec3 neonHouse(vec3 color, vec3 hue, float stucco, float night) {
''','''/** A wall at night in the one colour of its house (\\`hue\\`: its plaster's own), no brighter than a wall is, its stucco lighter; by a sign in that one's light \\`l\\`. */
vec3 neonHouse(vec3 color, vec3 hue, vec4 l, float seed, float stucco, float known, float night) {
''')
i=s.index('vec3 neonHouse('); j=s.index('#endif\n`;',i); h=s[i:j]
h=h.replace('float l = dot(color,','float seen0 = dot(color,').replace('max(l - knee','max(seen0 - knee').replace('(l - over','(seen0 - over').replace(', l)',', seen0)').replace('max(l, 0.0001)','max(seen0, 0.0001)')
h=h.replace('''  vec3 house = mix(${hueOf(L.house.slate)},''','''  float plum = step(${f(L.sky.cold[1])}, hue.g / max(hue.r, 0.001)) * step(seed, ${f(L.house.seed)});
  vec3 house = mix(mix(${hueOf(L.house.slate)}, ${hueOf(L.house.plum)}, plum),''')
h=h.replace('''* plaster;
''','''* plaster;
  float bright = max(l.r, max(l.g, l.b));
  float near = l.a * ${f(L.fall)};
  float glow = smoothstep(${f(L.glow.from)}, ${f(L.glow.to)}, near) * known;
  float neon = smoothstep(${L.glow.clear.map(f).join(", ")}, 1.0 - min(l.r, min(l.g, l.b)) / max(bright, 0.0001)) * smoothstep(0.02, 0.2, near) * known;
  vec3 light = pow(l.rgb / max(bright, 0.0001), vec3(${f(1 / FILM.gamma)}));
  light /= max(dot(light, ${EYE}), 0.05);
  house = mix(house, light, max(${f(L.glow.wide)} * neon, ${f(L.glow.hue)} * glow));
  share = mix(share, ${f(L.house.dark)} * plaster, glow);
  seen *= 1.0 + ${f(L.glow.gain)} * glow;
''',1)
s=s[:i]+h+s[j:]
r('''    vec3 wall = neonWall(color, min(albedo * pow(neonDim, ${f(L.pastel)}), vec3(1.0)), vWorldPos, n, known);
    wall = neonHouse(wall, neonHue, neonStucco(vUV, vUV2, n, dist), neonNight);''','''    vec4 l = neonAround(vWorldPos + n * ${f(L.off)});
    vec3 wall = neonWall(color, min(albedo * pow(neonDim, ${f(L.pastel)}), vec3(1.0)), l, known);
    wall = neonHouse(wall, neonHue, l, floor(fract(vUV2.y) * 256.0) / 256.0, neonStucco(vUV, vUV2, n, dist), known, neonNight);''')
open(p,'w').write(s)

p='packages/engine/src/renderer/mapcity/neon-sources.ts'; s=open(p).read()
r('''  /** A hologram, a pane of light half as strong as a board. */''','''  /** The wall right by a board of the map is as bright as by one of the game's: so strong and so far (m). */
  close: { gain: 4, reach: 3 },
  /** A hologram, a pane of light half as strong as a board. */''')
r('for (const heap of heaps.values()) out.push(ofHeap(heap));','for (const heap of heaps.values()) out.push(...ofHeap(heap));')
r('ofHeap = ({ area, x, y, z, n, color, what }: Heap): NeonSource =>','ofHeap = ({ area, x, y, z, n, color, what }: Heap): NeonSource[] =>')
r('return { ...at, power: P.lantern.power, reach: P.lantern.reach };','return [{ ...at, power: P.lantern.power, reach: P.lantern.reach }];')
r('return { ...at, power: P.rod.power, reach: P.rod.reach };','return [{ ...at, power: P.rod.power, reach: P.rod.reach }];')
r('return { x: at.x + out[0] * S.out, y: at.y + out[1] * S.out, z: at.z + out[2] * S.out, color: at.color, power, reach: S.reach, n: out };','''const board: NeonSource = { x: at.x + out[0] * S.out, y: at.y + out[1] * S.out, z: at.z + out[2] * S.out, color: at.color, power, reach: S.reach, n: out };
  return what === "holo" ? [board] : [board, { ...board, power: power * P.close.gain, reach: P.close.reach }];''')
open(p,'w').write(s)
