"""The metal of a head (ADR-0132 E3b): the hearing module with its plates, cable and ports, and the reading glasses.

Lines, screws and the diode are in the picture (`paint.py`); the mesh keeps what changes the outline: 1200 triangles for
all of it (the card's `trojkaty.podzial_1200`).
"""
import numpy as np

import sketchhead
from headmesh import Piece, across, curve, grid, normals, resample, tube, turned, unit
from headmesh import smoothstep as ss


def tubes(name, path, r, sides, uv, bone='head'):
    p, n, t = tube(path, r, sides)
    return Piece(name, 'detal', p, t, uv, n, bone)


def chain(rings):
    """The card's rings from the rim to the axis as one profile: a ring starts inside the one before, so its first point goes."""
    out = [tuple(p) for p in rings[0]['profil']]
    for ring in rings[1:]:
        out += [tuple(p) for p in ring['profil'][1:]]
    return out


def module(g, atlas):
    m = g['modul']
    rings = [r for r in m['pierscienie'] if r['kolor'] != 'dioda']  # the diode is drawn (`paint.draw_module`)
    p, n, t, ab = turned(m['srodek'], m['os'], chain(rings), 16, m['splaszczenie_z'], .5)
    return [Piece('modul', 'detal', p, t, atlas.module(ab, m['promien']), n)]


def plate(corners, height, scalp_x, atlas, k):
    """(a plate over the skin: a quadrilateral in (z, y) on a smooth surface fitted to the skin; x of its top at (z, y))."""
    a, b, c, d = np.array(corners, float)
    s, t = np.meshgrid(np.linspace(0, 1, 4), np.linspace(0, 1, 3))
    s, t = s.ravel()[:, None], t.ravel()[:, None]
    q = (a * (1 - s) + b * s) * (1 - t) + (d * (1 - s) + c * s) * t
    lo, hi = q.min(0), q.max(0)
    zy = np.stack([v.ravel() for v in np.meshgrid(np.linspace(lo[0], hi[0], 12), np.linspace(lo[1], hi[1], 12))], 1)
    basis = lambda w: np.stack([1 + 0 * w[:, 0], w[:, 0], w[:, 1], w[:, 0] ** 2, w[:, 0] * w[:, 1], w[:, 1] ** 2], 1)
    fit = np.linalg.lstsq(basis(zy), scalp_x(zy), rcond=None)[0]
    lift = (scalp_x(zy) - basis(zy) @ fit).max()  # no skin through the plate
    height_over = height + lift
    top = np.column_stack([basis(q) @ fit + height_over, q[:, 1], q[:, 0]])
    ring = [0, 1, 2, 3, 7, 11, 10, 9, 8, 4]
    rim, low = top[ring], top[ring] - [height_over + .35, 0, 0]
    middle = top.mean(0)
    n = np.concatenate([normals(top, grid(3, 4)), *[unit((rim - middle) * [0, 1, 1])] * 2])
    n[:12] *= np.sign(n[:12, :1].mean())
    m = len(ring)
    tri = np.concatenate([grid(3, 4), grid(2, m, True) + 12])
    uv = np.concatenate([atlas.plate(k, np.hstack([s, t]))] + [np.tile(atlas.flat('oprawka'), (m, 1))] * 2)
    height = lambda z, y: float(basis(np.array([[z, y]], float))[0] @ fit + height_over)
    return Piece('plytka', 'detal', np.concatenate([top, rim, low]), tri, uv, n), height


def plates(g, scalp_x, atlas):
    m, out = g['modul'], []
    shape = m['gniazdo']
    tops = {}
    for k, name in enumerate(('skron', 'policzek')):
        piece, tops[name] = plate(m[f'plytka_{name}_zy'], m['plytka_grubosc'][k], scalp_x, atlas, k)
        out.append(piece)
    for socket in m['gniazda']:
        z, y = socket['zy']
        at = np.array([tops[socket['plytka']](z, y), y, z]) - unit(shape['os']) * shape['zaglebienie_cm']
        p, n, t, _ = turned(at, shape['os'], shape['profil'], 6)
        out.append(Piece('gniazdo', 'detal', p, t, atlas.flat(socket['kolor']), n))
    return out


def cable_share(g, at_port):
    """The head's share of the weight at every point of the cable: 1 at the module, the skin's own at the port."""
    trunk, branches = sketchhead.cable_paths(g)
    long = lambda p: np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.asarray(p, float), axis=0), axis=1))])
    a, tails = long(trunk), [long(b) for b in branches]
    whole = a[-1] + max(b[-1] for b in tails)
    fork = 1 - ss(0, whole, a[-1])
    main = 1 - (1 - fork) * ss(0, 1, a / a[-1]) if fork < 1 else np.ones(len(a))
    return trunk, main, [(b, fork + (end - fork) * ss(0, 1, s / s[-1])) for b, s, end in zip(branches, tails, at_port)]


def cable(g, atlas, share_of_head):
    """The strain relief, the cable to the fork and a branch to each port; `share_of_head(points)`: the skin's weights."""
    k = g['kabel']
    ports = [np.array(g['porty'][p]) for p in k['do']]
    trunk, main, branches = cable_share(g, [share_of_head(p[None])[0] for p in ports])
    dark = atlas.flat('ciemny')
    gland = k['dlawik']
    p, n, t, _ = turned(gland['srodek'], gland['os'], gland['profil'], 7)
    out = [Piece('dlawik', 'detal', p, t, atlas.flat(gland['kolor']), n)]

    def run(name, path, share, r, rings, sides):
        s = np.linspace(0, len(path) - 1, rings)
        pick = lambda v: np.stack([np.interp(s, np.arange(len(path)), v[:, j]) for j in range(v.shape[1])], 1)
        return tubes(name, pick(np.asarray(path, float)), r, sides, dark, np.repeat(np.interp(s, np.arange(len(path)), share), sides))
    out.append(run('kabel', trunk, main, k['promien'], 11, 4))
    out += [run('kabel', path, share, k['promien_za_rozgalezieniem'], 7, 4) for path, share in branches]
    return out


def ports(g, atlas, share_of_head):
    p0, out = g['porty'], []
    r, wide = p0['promien'], p0['otwor']
    for name in g['kabel']['do']:
        c = np.array(p0[name], float)
        p, n, t, ab = turned(c, p0['os'], [(r, -.35), (r, p0['wystaje']), (wide, p0['wystaje']), (wide * .85, -.05), (0, -.05)], 10)
        out.append(Piece('port', 'detal', p, t, atlas.port(ab, r), n, np.full(len(p), share_of_head(c[None])[0])))
    return out


def glasses(g, atlas):
    """Thin frames of three-sided tube, flat lenses, the bridge on the nose, one arm behind the ear, one to the plate."""
    o, out, metal = g['okulary'], [], atlas.flat('oprawka')
    r = o['promien_oprawki'] * 1.25  # three sides look thinner than the round tube of the trial
    for sg, side in ((1, 'R'), (-1, 'L')):
        ring = np.array(sketchhead.rim(o, sg, r))[::2]
        n, sides = len(ring), 3
        g_ = unit(np.roll(ring, -1, 0) - np.roll(ring, 1, 0))
        a = unit(np.cross(g_, [0, 0, 1.]))
        ang = 2 * np.pi * np.arange(sides) / sides
        v = np.cos(ang)[None, :, None] * a[:, None] + np.sin(ang)[None, :, None] * np.cross(g_, a)[:, None]
        pts = (ring[:, None] + v * r).reshape(-1, 3)
        tri = grid(n + 1, sides, True) % (n * sides)
        out.append(Piece('oprawka', 'detal', pts, tri, metal, v.reshape(-1, 3)))
        lens = np.array(sketchhead.rim(o, sg, 0))[::2]
        glass = Piece('szklo', 'szklo', lens, [[0, i, i + 1] for i in range(1, n - 1)], (.5, .5), np.tile([0., 0., 1.], (n, 1)))
        glass.uv = np.stack([.5 + (lens[:, 0] - sg * o['srodek_x']) / 2.2 / o['pol_szerokosci'], .5 - (lens[:, 1] - o['srodek_y']) / 2.2 / o['pol_wysokosci']], 1)
        out.append(glass)
        x0, y0 = o['srodek_x'] + o['pol_szerokosci'], o['srodek_y'] + .28
        arm = [(x0, y0, sketchhead.lens_z(o, x0, o['srodek_y']))] + [tuple(p) for p in o[f'zausznik_{side}']]
        out.append(tubes('zausznik', resample(curve(arm, 6), 6) * [sg, 1, 1], o['promien_zausznika'] * 1.2, 3, metal))
    out.append(tubes('mostek', resample(sketchhead.bridge(o), 5), o['promien_zausznika'] * 1.2, 3, metal))
    return out


def lens_picture():
    """16 x 16 RGBA: a faint green glass with two slanting reflections."""
    y, x = np.mgrid[0:64, 0:64] / 64
    im = np.empty((64, 64, 4), np.uint8)
    im[:] = (168, 226, 226, 34)
    s = x + .28 * y
    im[((s > .42) & (s < .58)) | ((s > .66) & (s < .71))] = (236, 250, 250, 110)
    return im
