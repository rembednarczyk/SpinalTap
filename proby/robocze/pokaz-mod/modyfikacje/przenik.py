"""Przenikanie: pary części, których trójkąty się przecinają, w pozie i nie w spoczynku; głębokość z promieni."""
from postac import *
def ev(o):
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles()
    V = [e.matrix_world @ v.co for v in me.vertices]; T = [tuple(t.vertices) for t in me.loop_triangles]
    g = np.zeros(len(V), int)
    if 'czesc' in me.attributes: me.attributes['czesc'].data.foreach_get('value', g)
    e.to_mesh_clear(); return V, T, g
def pieces(mods, others):
    out = {}
    for o in mods:
        V, T, g = ev(o); nm = list(o['czesci']); 
        for k in sorted(set(g)):
            t = [x for x in T if g[x[0]] == k]; out.setdefault(nm[k - 1] if nm[k - 1] not in out or True else 0, []).append((V, t))
    P = {}
    for n, L in out.items():
        VV, TT = [], []
        for V, t in L:
            ix = sorted({i for x in t for i in x}); mp = {i: j + len(VV) for j, i in enumerate(ix)}; VV += [V[i] for i in ix]; TT += [tuple(mp[i] for i in x) for x in t]
        P[n] = (VV, TT, BVHTree.FromPolygons(VV, TT))
    for n, o in others.items(): V, T, _ = ev(o); P[n] = (V, T, BVHTree.FromPolygons(V, T))
    return P
def pairs(P, others):
    N = list(P); r = {}
    for i, a in enumerate(N):
        for b in N[i + 1:]:
            if a in others and b in others: continue
            q = P[a][2].overlap(P[b][2])
            if q: r[(a, b)] = len(q)
    return r
def depth(P, a, b):
    """Najgłębszy wierzchołek a pod powierzchnią b (parzystość promienia w dwóch kierunkach), mm."""
    best = 0; t = P[b][2]
    for v in P[a][0]:
        ins = 0
        for d in (Vector((.31, .87, .38)), Vector((-.71, .22, .66))):
            p = v; c = 0
            while c < 40:
                h = t.ray_cast(p, d)
                if h[0] is None: break
                c += 1; p = h[0] + d * 1e-5
            ins += c % 2
        if ins == 2: best = max(best, (t.find_nearest(v)[0] - v).length * 1000)
    return best
def check(arm, mods, others, poses):
    pose(arm, {}); base = pairs(pieces(mods, others), others); out = {}
    for n, q in poses.items():
        pose(arm, q); P = pieces(mods, others); r = pairs(P, others)
        new = {k: v for k, v in r.items() if k not in base}
        out[n] = [(a, b, v, round(max(depth(P, a, b), depth(P, b, a)), 1)) for (a, b), v in new.items()]
    return base, out
