import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-field.ts',
("    for (const c of [0, 1, 2] as const) this.sumStreet[4 * o + c]! += (s.color[c] + (F.white[c] - s.color[c]) * pale) * f;","    // By the square of its strength: the strongest light there gives the hue, or three signs side by side would be one grey.\n    for (const c of [0, 1, 2] as const) this.sumStreet[4 * o + c]! += (s.color[c] + (F.white[c] - s.color[c]) * pale) * f * f;"),
("    for (let k = 0; k < side; k++) for (let i = 0; i < 4 * side; i++) this.street[4 * ((cz + k) * cells + cx) + i] = Math.round(255 * Math.sqrt(Math.min(1, this.sumStreet[4 * k * side + i]! / F.most)));\n",
"""    const lit = this.sumStreet;
    for (let k = 0; k < side; k++) for (let i = 0; i < side; i++) {
      const [from, to] = [4 * (k * side + i), 4 * ((cz + k) * cells + cx + i)];
      const most = lit[from + 3]! / Math.max(lit[from]!, lit[from + 1]!, lit[from + 2]!, 1e-9);
      for (let c = 0; c < 4; c++) this.street[to + c] = Math.round(255 * Math.sqrt(Math.min(1, (lit[from + c]! * (c < 3 ? most : 1)) / F.most)));
    }
"""),
("neon: { street: 4.5,","neon: { street: 3.5,"),("own: { street: 1.9,","own: { street: 1.3,"),("shop: { street: 0.45,","shop: { street: 0.35,"),("lamp: { street: 0.7,","lamp: { street: 0.55,"))
ed(B+'neon-look.ts',('gain: [0, 0.7], hue: [0.66, 0.66]','gain: [-0.1, 0.7], hue: [0.55, 0.66]'))
ed(B+'neon-air.ts',("dark: 1.1, knee: 5","dark: 2.2, knee: 7"),("light: 0.0032 * 30,","light: 0.0032 * 40,"),("  held: 1.5,","  held: 3,"))
