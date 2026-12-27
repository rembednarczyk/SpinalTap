import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-field.ts',("own: { street: 1.4,","own: { street: 1.2,"),("venue: { street: 1.4,","venue: { street: 2,"),("shop: { street: 0.25,","shop: { street: 0.2,"),("lamp: { street: 0.32,","lamp: { street: 0.27,"),("white: [0.62, 0.54, 0.86]","white: [0.5, 0.38, 0.95]"))
ed(B+'neon-air.ts',('knee: 9.5, under: 0.55, violet: "#2e2550", night: 0.9','knee: 10.5, under: 0.42, violet: "#2b1f58", night: 1'))
