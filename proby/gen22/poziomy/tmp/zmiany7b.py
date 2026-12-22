D='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/poziomy/'
def ed(f,*p):
    s=open(D+f).read()
    for a,b in p:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+f,'w').write(s)
ed('proteza.py',
("def proteza(B, cut","""def tasma(m, fr, R, x0, x1, d, n, role, przes=0., obrot=0.):
    \"\"\"Pierścień z panelem atlasu rozwiniętym na cały obwód (rząd perforacji, taśma z rozdarciami).\"\"\"
    a = np.linspace(-90, 270, n + 1); f = lambda x, e: fr.p(np.full(n + 1, x), *[(R(x - przes, a - obrot) + .004 + e) * t(rad(a)) for t in (np.cos, np.sin)]); grid(m, np.stack([f(x0, d), f(x1, d)], 1), role, flip=True)
def proteza(B, cut"""),
("pierscien(m, fl, Rl, x0, x1, -.0018, 18, 'collar')","""tasma(m, fl, Rl, x0, x1, -.0014, 20, 'collar')
            m.part('os_lokcia_zlota', L); r = Rl(0., 90) - .001; lathe(m, fl.at(0, 0, r).axis((0, 0, 1), (1, 0, 0)), [(-.006, .0130, 'copper'), (.0020, .0130, 'copper'), (.0032, .0112, 'ivory2'), (.0032, .0085, 'black'), (.0020, .0080, 'black'), (.0020, .0048, 'copper'), (.0040, .0040, 'copper')], 14, cap=(0, 1)); m.part('mankiet_brzeg', L)"""),
("m.part('opaska', L); pierscien(m, fl, Rl, x, x + b, e, 16, role, d, o_)","m.part('opaska', L); (tasma if role == 'tasma' else pierscien)(m, fl, Rl, x, x + b, e, 16, role, d, o_)"),
)
ed('atlas.py',("box('skora', (.917, 0), (.932, 1), 0, 'copper')","box('skora', (.876, 0), (.884, 1), 0, 'copper'); box('skora', (.972, 0), (1, 1), 0, 'copper')"),
("(.392, 0), (.4035, 1), 0, 'copper'); box('skora', (.3965, 0), (.399, 1)","(.390, 0), (.4035, 1), 0, 'copper'); box('skora', (.3950, 0), (.3985, 1)"))
ed('widoki.py',("K_('styk', S(","K_('pacha', S((.13, 0, 1.33), 5, 2.2, 460, 460, 6.5, -12)); K_('tyl', S((.19, -.0, 1.12), 160, 2.6, 480, 760, 16)); K_('styk', S("))
