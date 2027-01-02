D='/home/user/SpinalTap/.claude/worktrees/ubranie-do-ciala/tools/blender/characters/seki/'
def r(f,a,b):
    t=open(D+f).read();assert t.count(a)==1,(f,t.count(a),a[:60]);open(D+f,'w').write(t.replace(a,b))
r('wholebody.py','''def inside(p, t, figure, field):
    """No skin nearer than `LEAST` under the cloth: what is over goes in, and its neighbours some of the way."""
''','''def pressed(p, figure, field):
    """How much nearer than `LEAST` under the cloth, or over it, every place of the skin is, and its way in."""
''')
r('wholebody.py','''    much[much > MOST_IN] = 0
    near = spread''','''    much[much > MOST_IN] = 0
    return much, way


def inside(p, t, figure, field):
    """No skin nearer than `LEAST` under the cloth: what is over goes in, and its neighbours some of the way."""
    much, way = pressed(p, figure, field)
    near = spread''')
r('build.py','''    closer.closer(figure, field)
    body = wholebody.made(figure, field, BASE)
''','''    body = wholebody.made(figure, field, BASE)
    closer.closer(figure, field)
''')
r('closer.py','from wholebody import LEG, TRUNK, slice_at','from wholebody import LEG, TRUNK, pressed, slice_at')
r('closer.py','import numpy as np\nfrom','import numpy as np\nfrom',)
r('closer.py','CHEST = 1.14, 1.23   # over it the shoulders, the collar and the lapels stay\n','''CHEST = 1.14, 1.23   # over it the shoulders, the collar and the lapels stay
WIDE, TIMES = .022, 3   # where the cloth would press the body it gives way: over so many metres round the place, so many times over
''')
r('closer.py','''def closer(figure, field):
''','''def eased(figure, field, carried):
    """The cloth out again where it would press the body, with all that lies on it: a wide shallow rise."""
    body = figure.plain[0]
    for _ in range(TIMES):
        much, way = pressed(body, figure, field)
        k = np.flatnonzero(much > .0001)
        if not len(k):
            return
        for part in carried:
            near = cKDTree(body[k]).query_ball_point(part.p, 2.5 * WIDE)
            for i in np.flatnonzero([len(q) > 0 for q in near]):
                q = k[near[i]]
                share = np.exp(-(np.linalg.norm(body[q] - part.p[i], axis=1) / WIDE) ** 2)
                most = (much[q] * share).argmax()
                part.p[i] -= way[q[most]] * much[q[most]] * share[most]


def closer(figure, field):
''')
t=open(D+'closer.py').read()
t=t.replace("from scipy.ndimage import gaussian_filter1d\n","from scipy.ndimage import gaussian_filter1d\nfrom scipy.spatial import cKDTree\n")
t=t.rstrip()+"\n    eased(figure, field, [figure.part(k) for k in ('Bottoms', 'Accessory_02', 'Tops', 'Accessory_01')])\n"
open(D+'closer.py','w').write(t)
