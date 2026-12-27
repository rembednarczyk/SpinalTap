import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-air.ts',("clear: 1.15, pale: 0.12,","clear: 0.95, pale: 0.04,"),("under: 0.42","under: 0.6"))
T='packages/engine/test/neon-look.test.ts'
ed(T,("10% darker if not","14% darker if not"),("[1, 0.95, 0.9, 0.9]","[1, 0.93, 0.86, 0.86]"),("toBeGreaterThan(0.9005)","toBeGreaterThan(0.8605)"),("{ known: 0.5 })).toBeCloseTo(0.95, 4)","{ known: 0.5 })).toBeCloseTo(0.93, 4)"),("toBeCloseTo(0.9 / 1.28, 3)","toBeCloseTo(0.86 / 1.28, 3)"))
