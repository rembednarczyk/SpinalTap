import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-field.ts',
("neon: { street: 3.5, air: 1.8 }, own: { street: 1.3, air: 1.4 }, venue: { street: 1.3, air: 1.4 }, shop: { street: 0.35, air: 1 }, lamp: { street: 0.55, air: 0.6 } }","neon: { street: 4.5, air: 1.8, tell: 2 }, own: { street: 1.4, air: 1.4, tell: 4 }, venue: { street: 1.4, air: 1.4, tell: 1 }, shop: { street: 0.3, air: 1, tell: 1 }, lamp: { street: 0.4, air: 0.6, tell: 1 } }"),
("tell, as in the vision. On","tell, as in the vision; `tell`: its colour counts for so much where several fall. On"),
("s.color[c]) * pale) * f * f;","s.color[c]) * pale) * f * f * F.share[s.by ?? \"neon\"].tell;"))
ed(B+'neon-air.ts',("strong: 0.6, clear: 1.6","strong: 0.52, clear: 1.15"),('stone: "#6d6878"','stone: "#6c6a72"'),("light: 0.0032 * 40,","light: 0.0032 * 35,"))
