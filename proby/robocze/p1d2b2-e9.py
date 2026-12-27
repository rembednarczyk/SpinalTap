import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-field.ts',
("neon: { street: 4.5, air: 1.8, tell: 2 }, own: { street: 1.4, air: 1.4, tell: 4 }","neon: { street: 6, air: 1.8, tell: 3 }, own: { street: 1.4, air: 1.4, tell: 2.5 }"),("shop: { street: 0.3,","shop: { street: 0.25,"),("lamp: { street: 0.4,","lamp: { street: 0.32,"))
ed(B+'neon-air.ts',("strong: 0.52, clear: 1.15, dark: 2.2, knee: 7","strong: 0.48, clear: 1.15, dark: 2.1, knee: 7.5, under: 0.7"),
("the point lights' pools go flat) and","the point lights' pools go flat; `under` of it goes in full light, whose colour the wet stone shows) and"),
("  vec3 lit = pow(max(dark, 0.0),","  dark *= 1.0 - ${f(A.street.under)} * smoothstep(0.0, 1.0, light) * known;\n  vec3 lit = pow(max(dark, 0.0),"))
