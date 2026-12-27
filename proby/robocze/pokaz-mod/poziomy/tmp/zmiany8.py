D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/poziomy/'
def ed(f,*p):
    s=open(D+f).read()
    for a,b in p:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+f,'w').write(s)
s=open(D+'cztery.py').read(); i=s.index("        def naskora(h, d):"); j=s.index("        cast = lambda o, d:")
s=s[:i]+"""        def naskora(h, d):
            \"\"\"h: odległość od płaszczyzny cięcia, liczba albo 24 wartości na obwodzie.\"\"\"
            H = c + np.outer(np.broadcast_to(h, 24), N0); o = []
            for k in range(24):
                hit = t.ray_cast(Vector(H[k]), Vector(rd[k]))[0]; x = np.array(hit) if hit else H[k] + ring[k] - c
                if np.linalg.norm(x - H[k]) > 1.35 * r[k]: x = H[k] + ring[k] - c
                o.append(x)
            l = np.linalg.norm(np.array(o) - H, axis=1)
            for _ in range((8 if np.ndim(h) else 4) * (d > 0)): l = np.maximum(l, (np.roll(l, 1) + 2 * l + np.roll(l, -1)) / 4)
            return H + rd * (l + d)[:, None]
"""+s[j:]
s=s.replace("wagi = lambda p: smooth_weights(caly, p, .02)","wagi = lambda p, r=.02: smooth_weights(caly, p, r)"); open(D+'cztery.py','w').write(s)
i=(s:=open(D+'proteza.py').read()).index("        W = [wagi(q) for q in naskora(.012, 0)]"); j=s.index("        if P['mankiet']:")
s=s[:i]+"""        rd = (ring - c) / np.linalg.norm(ring - c, axis=1)[:, None]; hk = sz * (1 - .62 * np.clip(-rd[:, 2] * 1.25, 0, 1) ** 1.5); hd = -.004 * np.clip(-rd[:, 2], 0, 1)   # pod pachą węższa
        Q = naskora(hd + hk / 2, .001); W = [wagi(q, .05) for q in Q]; k = len(W); W = [{b: sum(W[(i + e) % k].get(b, 0) for e in (-1, 0, 1)) / 3 for b in {b for e in (-1, 0, 1) for b in W[(i + e) % k]}} for i in range(k)]
        def pas(h0, h1, d, role):
            b = len(m.W); grid(m, np.stack([naskora(h0, .0004), naskora(h0 + .0005, d), naskora(h1 - .0005, d), naskora(h1, .0004)]), role, True); m.W[b:] = [W[i % k] for _ in range(4) for i in range(k + 1)]
        m.part('bizuteria', W[0]); b = len(m.W); q = np.stack([naskora(hd + .0005, .0045), naskora(hd + hk - .0005, .0045)], 1); grid(m, np.concatenate([q, q[:1]]), 'collar', flip=True); m.W[b:] = [W[i % k] for i in range(k + 1) for _ in range(2)]
        for h0, h1 in ((hd, hd + .0045), (hd + hk - .0045, hd + hk)): m.sub(); pas(h0, h1, .0062, 'copper')
"""+s[j:]; open(D+'proteza.py','w').write(s)
ed('proteza.py',("r = Rl(0., 90) - .001; lathe(m, fl.at(0, 0, r)","r = Rl(0., 90) + .0035; lathe(m, fl.at(.002, 0, r)"),("[(-.006, .0130, 'copper'), (.0020, .0130, 'copper'), (.0032, .0112, 'ivory2'), (.0032, .0085, 'black'), (.0020, .0080, 'black'), (.0020, .0048, 'copper'), (.0040, .0040, 'copper')]","[(-.014, .0125, 'copper'), (.0010, .0125, 'copper'), (.0022, .0108, 'copper'), (.0022, .0085, 'black'), (.0012, .0080, 'black'), (.0012, .0050, 'copper'), (.0030, .0040, 'copper')]"))
ed('parametry.py',("dod('polysk',            0.,             0.,         .25,         .75)","dod('polysk',            0.,             0.,         .25,         .5)"))
ed('atlas.py',("box('skora', (.972, 0), (1, 1), 0, 'copper')","box('skora', (.990, 0), (1, 1), 0, 'copper')"),
("6, '#dca27c') for u in [i / 14 for i in range(14)]","3, '#dca27c') for u in [i / 9 for i in range(9)]"),
("('copper', '#5e3424')[i % 2])) for i in range(16)","('#6d3f2c', '#4a2f26')[i % 2])) for i in range(16)"))
ed('widoki.py',("ST = Z[0] == 'stroj'","ST = Z[0] in ('stroj', 'samo'); SAMO = Z[0] == 'samo'   # samo: ubranie i postawa bez protezy"),
("nosiciel(n, stroje","nosiciel(0 if SAMO else n, stroje"),("if z == 'stroj':","if z in ('stroj', 'samo'):"),
("ps = {'stoi'","ps = {**({'stroj%d' % k: __import__('stroje').poz(k) for k in (min(n, 4),)}), 'stoi'"))
