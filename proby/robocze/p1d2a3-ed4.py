p='packages/engine/src/npr/neon-look.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
i=s.index('  seen *= mix(1.0, mix(mix(${f(L.knee.bright.wine)}'); j=s.index('\n',i)+1
s=s[:i]+s[j:]
k='  float near = l.a * ${f(L.fall)};\n  float glow = smoothstep(${f(L.glow.from)}, ${f(L.glow.to)}, near) * known;\n'
r(k,'')
r('''  float plum = step(''',k+'''  float ochre = smoothstep(${L.knee.bright.clear.map(f).join(", ")}, clear) * (1.0 - glow);
  seen *= mix(1.0, mix(mix(${f(L.knee.bright.wine)}, ${f(L.knee.bright.ochre)}, ochre), mix(${f(L.knee.bright.violet)}, 1.0, glow), blue), red);
  float plum = step(''')
r('(`ochre`: a wine one of as clear a plaster). */','(`ochre`: a wine one of as clear a plaster), the last two but for the light by a sign. */')
open(p,'w').write(s)
