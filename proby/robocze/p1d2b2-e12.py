import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-field.ts',("own: { street: 1.2, air: 1.4, tell: 3 }","own: { street: 1.15, air: 1.4, tell: 9 }"),("lamp: { street: 0.27,","lamp: { street: 0.24,"))
