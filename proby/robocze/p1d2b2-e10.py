import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-field.ts',("neon: { street: 6,","neon: { street: 5.2,"),("air: 1.4, tell: 2.5 }","air: 1.4, tell: 3 }"))
ed(B+'neon-air.ts',("knee: 7.5, under: 0.7","knee: 9.5, under: 0.55"))
