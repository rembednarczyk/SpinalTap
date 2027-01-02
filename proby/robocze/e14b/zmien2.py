import sys
def sub(f,pairs):
    s=open(f).read()
    for a,b in pairs:
        assert s.count(a)==1,(s.count(a),a[:70]);s=s.replace(a,b)
    open(f,'w').write(s)
sub('wardrobe.py',[
('''from the last whole ring of the leg down to the ankle, close to the skin."""''','''from the last whole ring of the leg down to the ankle, gathered in folds and then close to the skin."""'''),
('''    levels = np.linspace(p[edge, 1].mean(), LEG_END, 6)[1:]
''','''    top = p[edge, 1].mean()
    levels = np.linspace(top, LEG_END, 10)[1:]
'''),
('''        ring = edge[p[edge, 0] * s > 0]
        for k, y in enumerate(levels):
''','''        ring = edge[p[edge, 0] * s > 0]
        wide = None
        for y in levels:
'''),
('''            turn = np.arctan2(c[:, 0] - middle[0], c[:, 1] - middle[1])
            order = np.argsort(turn)
            r = np.interp(turns, turn[order], np.linalg.norm(c - middle, axis=1)[order], period=2 * np.pi) + LOOSE['nogawka']
''','''            around = lambda v: (lambda a, o: np.interp(turns, a[o], np.linalg.norm(v - middle, axis=1)[o], period=2 * np.pi))(a := np.arctan2(*(v - middle).T), np.argsort(a))
            wide = around(p[ring][:, [0, 2]]) if wide is None else wide
            r = around(c) + LOOSE['nogawka']
            r += (wide - r).clip(0) * (1 - soft(top - y, 0, GATHER)) + creased(y, turns * s)
'''),
('''def bridge(p, high''','''def creased(y, turns):
    """How far the folds over a hem stand out at one height: each goes most of the way round, a little aslant."""
    return sum(out * np.exp(-((y - at - .004 * np.cos(turns - where)) / .0055) ** 2) * (.55 + .45 * np.cos(turns - where)) for at, out, where in CREASES)


def bridge(p, high'''),
('''    dark, seam = plain(cloth, c * .4), plain(cloth, c * .55)
''','''    dark, seam, fold = plain(cloth, c * .4), plain(cloth, c * .55), plain(cloth, c * .7)
'''),
('''ribbon(cloth, round_at(cloth, LEG_END + .014, 1, 40, half), SEAM, seam)]
''','''ribbon(cloth, round_at(cloth, LEG_END + .014, 1, 40, half), SEAM, seam)]
        for at, _, where in CREASES:  # the shade under each fold, where it stands out most
            k = np.linspace(-1, 1, 14)
            turn = (where + 1.15 * k) * s
            rows = [round_at(cloth, at - .006 + .004 * np.cos(1.15 * v), 1, 180, half) for v in k]
            q = np.array([row[np.abs((np.arctan2(*(row - (row.min(0) + row.max(0)) / 2)[:, [0, 2]].T) - a + np.pi) % (2 * np.pi) - np.pi).argmin()] for row, a in zip(rows, turn)])
            out.append(ribbon(cloth, q, .0034 * (1 - k ** 2) ** .7 + .0002, fold, False))
'''),
('''def widened(cuff, body):
    """The boot's cuff moved out round the calf, so that its inside clears the skin up to its edge; its ribs stay."""
''','''def widened(cuff, shaft, body):
    """The boot's cuff moved out round the calf as one straight band, so that its inside clears the skin up to its edge; its ribs stay, and the
    shaft under it opens with it."""
'''),
('''    rows, mids = [], []
''','''    rows, mids, outs = [], [], []
'''),
('''        rows.append((hull + LOOSE['sciagacz'] - inside).clip(0))
''','''        outs.append(inside)
        rows.append((hull + LOOSE['sciagacz'] - inside).clip(0))
'''),
('''    need *= ((levels - .178) / .024).clip(0, 1)[:, None]
    mid = np.stack([np.interp(cuff.p[:, 1], levels, np.array(mids)[:, k]) for k in (0, 1)], 1)
    off = cuff.p[:, [0, 2]] - mid
    at = [(cuff.p[:, 1] - levels[0]) / .004, np.degrees(np.arctan2(off[:, 0], off[:, 1]) + np.pi) / 10]
    much = map_coordinates(np.pad(need, ((0, 0), (0, 1)), 'wrap'), at, order=1, mode='nearest')
    cuff.p[:, [0, 2]] += off / np.linalg.norm(off, axis=1, keepdims=True) * much[:, None]
    cuff.n = normals(cuff.p, cuff.t)
    print(f'  ściągacz szerzej o najwyżej {much.max() * 1000:.1f} mm')
''','''    need = np.maximum(need, (np.array(outs) + need)[-1] - LEAN * ((levels[-1] - levels) / (levels[-1] - levels[0]))[:, None] - outs)  # straight from its edge down
    need = gaussian_filter1d(need, .8, axis=1, mode='wrap').clip(need * .9)
    for q, share in ((cuff, None), (shaft, lambda y: soft(y, .100, .172))):
        mid = np.stack([np.interp(q.p[:, 1], levels, np.array(mids)[:, k]) for k in (0, 1)], 1)
        off = q.p[:, [0, 2]] - mid
        at = [(q.p[:, 1] - levels[0]) / .004, np.degrees(np.arctan2(off[:, 0], off[:, 1]) + np.pi) / 10]
        much = map_coordinates(np.pad(need, ((0, 0), (0, 1)), 'wrap'), at, order=1, mode='nearest')
        much *= 1 if share is None else share(q.p[:, 1])
        q.p[:, [0, 2]] += off / np.linalg.norm(off, axis=1, keepdims=True) * much[:, None]
        q.n = np.where((much > 1e-5)[:, None], normals(q.p, q.t), q.n)
        print(f'  {"ściągacz" if share is None else "cholewka"} szerzej o najwyżej {much.max() * 1000:.1f} mm')
'''),
('''    made = []
    for k in np.unique(kind):
        q = piece(shoes, kind == k)
        low, high = q.p[:, 1].min(), q.p[:, 1].max()
''','''    made, each = [], [piece(shoes, kind == k) for k in np.unique(kind)]
    for cuff in (q for q in each if q.p[:, 1].min() > .1):
        shaft = next(q for q in each if .05 < q.p[:, 1].max() and q.p[:, 1].min() < .1 and q.p[:, 0].mean() * cuff.p[:, 0].mean() > 0)
        widened(cuff, shaft, body)
    for q in each:
        low, high = q.p[:, 1].min(), q.p[:, 1].max()
'''),
('''        if low > .1:
            widened(q, body)
''',''),
])
