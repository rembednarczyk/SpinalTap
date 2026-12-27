import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-field.ts',("neon: { street: 4.6,","neon: { street: 3.6,"),("own: { street: 1.15,","own: { street: 1.02,"))
ed(B+'neon-air.ts',("clear: 1.15, dark: 1.9, knee: 10.5","clear: 1.15, pale: 0.12, dark: 1.8, knee: 11"),
("how much clearer its hues are than the mix, how light","how much clearer its hues are than the mix and how much of them is plain white, how light"),
("vec3(${f(A.street.clear)}));\n","vec3(${f(A.street.clear)}));\n  hue = mix(hue, vec3(0.8), ${f(A.street.pale)});\n"))
