"""Wszystkie przecinające się pary części z RÓŻNYCH kości przy łokciu 0 i 90 stopni (także te, które stykają się już w spoczynku); głębokość w mm."""
import sys; sys.path.insert(0, '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/poziomy'); from cztery import *; import przenik
for n in (2,):
    s, arm, mods, rep, ob = nosiciel(n); o = mods[0]; nm = list(o['czesci']); a = np.empty(len(o.data.vertices), np.int32); o.data.attributes['czesc'].data.foreach_get('value', a); gn = [g.name for g in o.vertex_groups]; kosc = {}
    for i, v in enumerate(o.data.vertices): kosc.setdefault(nm[a[i] - 1], set()).add(gn[max(v.groups, key=lambda g: g.weight).group])
    for k in (0, 90):
        pose(arm, stoi(l=62, ell=k)); P = przenik.pieces(mods, ob); r = [(x, y, round(max(przenik.depth(P, x, y), przenik.depth(P, y, x)), 1)) for x, y in przenik.pairs(P, ob) if x in kosc and y in kosc and kosc[x] != kosc[y] and any('Arm' in b for b in kosc[x]) and any('Arm' in b for b in kosc[y])]
        print('REP', n, k, sorted(r, key=lambda q: -q[2]))
