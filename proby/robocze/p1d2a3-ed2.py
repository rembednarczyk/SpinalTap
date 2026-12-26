p='packages/engine/src/npr/neon-look.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r('dark: 0.88, lit: 0.5, from','dark: 0.88, lit: 0.5, wine: 0.72, from')
r('''and by `lit` in the full light, between these brightnesses; the''','''and by `lit` (\`wine\`: a wine one, or the lamps turned it brown) in the full light, between these brightnesses; the'''.replace('\\`','`'))
r('''  glow: { from: 0.22, to: 1, gain: 0.6, hue: 0.42, wide: 0.12, clear: [0.7, 0.95] },''','''  glow: { from: 0.22, to: 0.9, gain: [0.6, 0.4], hue: 0.58, wide: 0.2, far: 0.3, clear: [0.7, 0.95] },''')
r('''   * told by how clear its colour is (`clear`: a street lamp's is pale).''','''   * told by how clear its colour is (`clear`: a street lamp's is pale). A wine house has the second gain, and is so much
   * brighter by \`far\` in any light of a neon, up to its roof.'''.replace('\\`','`'))
r('''mix(${f(L.house.dark)}, ${f(L.house.lit)}, smoothstep''','''mix(${f(L.house.dark)}, mix(${f(L.house.lit)}, ${f(L.house.wine)}, wine), smoothstep''')
r('''seen *= 1.0 + ${f(L.glow.gain)} * glow;''','''seen *= 1.0 + mix(${L.glow.gain.map(f).join(", ")}, wine) * glow + ${f(L.glow.far)} * wine * neon * (1.0 - glow);''')
open(p,'w').write(s)
p='packages/engine/src/renderer/mapcity/neon-sources.ts'; s=open(p).read()
r('own: { gain: 7.2, reach: 11 }','own: { gain: 5.4, reach: 11 }')
r('close: { gain: 4, own: 1, reach: 3.2 }','close: { gain: 4, own: 1.8, reach: 3.2 }')
open(p,'w').write(s)
