"""Zestaw brył: jawne wierzchołki i ściany (numpy, bez Blendera). Jedna siatka, wagi sztywne na część."""
import numpy as np, atlas
A = np.asarray
def unit(v): v = A(v, float); return v / np.linalg.norm(v)
class Frame:
    """o + x*e1 + y*e2 + z*e3; e1 wzdłuż części."""
    def __init__(s, o, e1, up): s.o = A(o, float); s.e1 = unit(e1); s.e3 = unit(A(up, float) - s.e1 * np.dot(up, s.e1)); s.e2 = np.cross(s.e3, s.e1)
    def p(s, x, y, z): return s.o + np.multiply.outer(x, s.e1) + np.multiply.outer(y, s.e2) + np.multiply.outer(z, s.e3)
    def at(s, x=0, y=0, z=0): f = Frame(s.o, s.e1, s.e3); f.o = s.p(x, y, z); return f
    def axis(s, e1, up): v = lambda e: s.e1 * e[0] + s.e2 * e[1] + s.e3 * e[2]; return Frame(s.o, v(e1), v(up))
class Mesh:
    def __init__(s): s.V = []; s.F = []; s.UV = []; s.W = []; s.G = []; s.glow = []; s.n = 0; s.g = 0; s.names = []; s.w = None
    def part(s, name, w): s.g += 1; s.names.append(name); s.w = {w: 1.} if isinstance(w, str) else w
    def add(s, V, F, uvs, glow=0., W=None):
        """uvs: (u, v) próbki albo tablica na wierzchołek."""
        V = A(V, float).reshape(-1, 3); uvs = A(uvs, float); uvs = np.tile(uvs, (len(V), 1)) if uvs.ndim == 1 else uvs
        s.V.append(V); s.UV.append(uvs); s.F += [tuple(int(i) + s.n for i in f) for f in F]; s.n += len(V)
        s.W += W or [s.w] * len(V); s.G += [s.g] * len(V); s.glow += [glow] * len(V)
    def sub(s): s.g += 1; s.names.append(s.names[-1])   # nowa grupa linii w tej samej części
    def tris(s, a=0): return sum(len(f) - 2 for f in s.F[a:])
def _uv(role, U, V):
    if role in atlas.P:
        a, b, c, d = atlas.rect(role); return np.stack([a + (c - a) * V, b + (d - b) * U], -1)
    return A(atlas.uv(role))
def grid(m, P, role, closed=False, flip=False, glow=0., ur=(0, 1)):
    """P: (rzędy, kolumny, 3); u po kolumnach, v po rzędach."""
    r, c = P.shape[:2]
    if closed: P = np.concatenate([P, P[:, :1]], 1); c += 1
    V, U = np.meshgrid(np.linspace(0, 1, r), np.linspace(0, 1, c), indexing='ij')
    F = []
    for i in range(r - 1):
        for j in range(c - 1):
            q = (i * c + j, i * c + j + 1, (i + 1) * c + j + 1, (i + 1) * c + j)
            F.append(q[::-1] if flip else q)
    u = _uv(role, ur[0] + (ur[1] - ur[0]) * U.ravel(), V.ravel()); m.add(P.reshape(-1, 3), F, u, glow)
def lathe(m, fr, prof, n=12, ell=1., cap=(1, 1), glow=0., phase=0.):
    """prof: [(x, r, rola)]; rola odcinka od tego punktu do następnego."""
    a = np.arange(n) * 2 * np.pi / n + phase
    ring = lambda x, r: fr.p(np.full(n, x), r * np.cos(a), r * np.sin(a) * ell)
    for (x0, r0, ro), (x1, r1, _) in zip(prof, prof[1:]):
        if abs(x0 - x1) + abs(r0 - r1) > 1e-6: grid(m, np.stack([ring(x0, r0), ring(x1, r1)]), ro, True, glow=glow if ro in ('glow', 'amber') else 0)
    for k, (x, r, ro) in ((0, prof[0]), (1, (*prof[-1][:2], prof[-1][2]))):
        if cap[k] and r > 1e-5:
            P = ring(x, r); f = list(range(n)); f = f if k else f[::-1]
            if cap[k] == 'disc':
                x0, y0, x1, y1 = atlas.rect('disc'); u = np.stack([(x0 + x1) / 2 + (x1 - x0) * .5 * np.cos(a), (y0 + y1) / 2 + (y1 - y0) * .5 * np.sin(a)], -1)
            else: u = A(atlas.uv(ro if ro in atlas.SW else 'dark'))
            m.add(P, [f], u, glow if ro in ('glow', 'amber') else 0)
def shell(m, fr, x0, x1, ts, r2, r3, a0, a1, n=12, thick=.005, q=.85, role='ivory', inner='dark', c2=0., c3=0., ur=(0, 1)):
    """Skorupa otwarta: kąt od a0 do a1 (0 = e2, 90 = e3; liczba albo para na początek i koniec, brzeg skośny), brzegi x0(a), x1(a), promienie r2, r3 w przekrojach ts, grubość."""
    ts = A(ts, float); e = lambda v: v[0] + (v[1] - v[0]) * ts if isinstance(v, tuple) else np.full(len(ts), float(v))
    a = np.radians(np.linspace(e(a0), e(a1), n + 1, axis=1)); X0 = x0(a) if callable(x0) else np.full(a.shape, x0); X1 = x1(a) if callable(x1) else np.full(a.shape, x1)
    ca, sa = np.cos(a), np.sin(a); ca = np.sign(ca) * np.abs(ca) ** q; sa = np.sign(sa) * np.abs(sa) ** q
    c2 = np.broadcast_to(c2, len(ts)); c3 = np.broadcast_to(c3, len(ts))
    def surf(d): return np.stack([fr.p(X0[i] + (X1[i] - X0[i]) * t, c2[i] + (r2[i] - d) * ca[i], c3[i] + (r3[i] - d) * sa[i]) for i, t in enumerate(ts)])
    O, I = surf(0), surf(thick); grid(m, O, role, ur=ur); grid(m, I, inner, flip=True)
    e = 'ivory2' if role in ('upper', 'fore', 'cap', 'ivory', 'hand', 'wing') else 'dark2'
    if abs(a[0, -1] - a[0, 0]) < 6.28: grid(m, np.stack([I[:, 0], O[:, 0]], 1), e); grid(m, np.stack([O[:, -1], I[:, -1]], 1), e)
    grid(m, np.stack([I[0], O[0]]), e); grid(m, np.stack([O[-1], I[-1]]), e)
def shell2(m, fr, x0, x1, ts, r2, r3, a0, a1, s, gap, n=(6, 6), **k):
    """Dwie płyty z główną szczeliną z geometrii: s = (kąt na początku, kąt na końcu), gap w stopniach. Za szczeliną widać ciemny środek."""
    f = lambda v: (v - a0) / (a1 - a0); g = gap / 2; c = f(sum(s) / 2)
    shell(m, fr, x0, x1, ts, r2, r3, a0, (s[0] - g, s[1] - g), n[0], ur=(0, c), **k); m.sub(); shell(m, fr, x0, x1, ts, r2, r3, (s[0] + g, s[1] + g), a1, n[1], ur=(c, 1), **k)
def slab(m, fr, poly, z0, z1, ch=.003, role='ivory', top=None, inset=None):
    """Płyta o dowolnym wypukłym obrysie (x, y) przeciwnie do zegara, od z0 do z1, z fazą ch; top: panel atlasu na wierzchu."""
    p = A(poly, float); k = len(p); c = p.mean(0); d = p - c; ln = np.linalg.norm(d, axis=1)[:, None]; q = c + d * (1 - (inset or ch) * 1.3 / ln)
    R = [fr.p(p[:, 0], p[:, 1], np.full(k, z0)), fr.p(p[:, 0], p[:, 1], np.full(k, z1 - ch)), fr.p(q[:, 0], q[:, 1], np.full(k, z1))]
    S_ = A(atlas.uv(role if role in atlas.SW else 'ivory'))
    for i in range(2):
        for j in range(k): m.add(np.stack([R[i][j], R[i][(j + 1) % k], R[i + 1][(j + 1) % k], R[i + 1][j]]), [(0, 1, 2, 3)], S_)
    u = S_
    if top: n = (q - p.min(0)) / (p.max(0) - p.min(0)); u = _uv(top, n[:, 1], n[:, 0])
    m.add(R[2], [tuple(range(k))], u)
def oval(lx, ly, n=12, q=.75, c=(0, 0)):
    a = np.arange(n) * 2 * np.pi / n + np.pi / n; ca, sa = np.cos(a), np.sin(a); return np.stack([c[0] + lx / 2 * np.sign(ca) * np.abs(ca) ** q, c[1] + ly / 2 * np.sign(sa) * np.abs(sa) ** q], -1)
def block(m, fr, lx, ly, lz, ch=.004, role='dark', top=None, taper=1., x0=0., bev=None):
    """Klocek ze ściętymi krawędziami wzdłuż e1 od x0; taper: skala końca. top: panel atlasu na ścianie +e3."""
    b = ch if bev is None else bev
    def ring(x, k, s): 
        y, z, c = ly / 2 * s - k, lz / 2 * s - k, ch
        o = [(y, -z + c), (y, z - c), (y - c, z), (-y + c, z), (-y, z - c), (-y, -z + c), (-y + c, -z), (y - c, -z)]
        o = A(o); return fr.p(np.full(8, x), o[:, 0], o[:, 1])
    st = [(x0, b, 1.), (x0 + b, 0, 1.), (x0 + lx - b, 0, taper), (x0 + lx, b, taper)]; R = [ring(*s) for s in st]; S = _uv(role, A(.5), A(.5)) if role in atlas.SW else A(atlas.uv('dark'))
    for i in range(3):
        for j in range(8):
            q = np.stack([R[i][j], R[i][(j + 1) % 8], R[i + 1][(j + 1) % 8], R[i + 1][j]])
            u = S
            if top and i == 1 and j == 2: u = _uv(top, A([1., 0, 0, 1]), A([0., 0, 1, 1]))
            m.add(q, [(0, 1, 2, 3)], u)
    m.add(R[0], [tuple(range(8))[::-1]], S); m.add(R[-1], [tuple(range(8))], S)
def tube(m, pts, r, n=6, role='rubber', W=None, cap=False):
    pts = A(pts, float); k = len(pts); t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
    u = unit(np.cross(t[0], (.31, .52, .79))); R = []; r = np.broadcast_to(r, k); a = np.arange(n) * 2 * np.pi / n
    for i in range(k):
        u = unit(u - t[i] * np.dot(u, t[i])); v = np.cross(t[i], u); R.append(pts[i] + r[i] * (np.outer(np.cos(a), u) + np.outer(np.sin(a), v)))
    b = len(m.W); grid(m, np.stack(R), role, True)
    if W: m.W[b:] = [W[i] for i in range(k) for _ in range(n + 1)]
def bez(p0, p1, p2, p3, n): t = np.linspace(0, 1, n)[:, None]; p0, p1, p2, p3 = map(A, (p0, p1, p2, p3)); return (1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3
