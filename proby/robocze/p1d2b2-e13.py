import sys
def ed(p,*rs):
    s=open(p).read()
    for a,b,*n in rs:
        assert s.count(a)==(n[0] if n else 1),(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w').write(s)
B='packages/engine/src/npr/'
ed(B+'neon-field.ts',("neon: { street: 5.2,","neon: { street: 4.6,"),("lamp: { street: 0.24,","lamp: { street: 0.2,"),
("  /** Over the street the light on it is taken (m). */","  /** A map's boards hang high and are weak: on the street this power of their light, or none of it would come three metres off the wall. */\n  low: 0.7,\n  /** Over the street the light on it is taken (m). */"),
("    const f = this.through(s, dx, s.y - job.street[o]!, dz, flat, this.way) * F.share[s.by ?? \"neon\"].street * (amber ? F.amber : 1);\n    if (f <= 0) return;","    const its = this.through(s, dx, s.y - job.street[o]!, dz, flat, this.way) * F.share[s.by ?? \"neon\"].street * (amber ? F.amber : 1);\n    if (its <= 0) return;\n    const f = s.by ? its : its ** F.low;"))
ed(B+'neon-air.ts',("dark: 2.1, knee: 10.5","dark: 1.9, knee: 10.5"))
ed(B+'neon-look.ts',("gain: [-0.1, 0.7]","gain: [-0.14, 0.7]"))
