"""The head's shapes for `sketch.py` (ADR-0132 E3): skull, face, hair, ear, implant, cable and glasses from the card.

Everything is in the head's centimetres (x to the character's right, y up from the chin, z to the front). A shape is
(name, role, colour, rings, layer, views): one ring is a flat polygon, more are a solid seen by its silhouette.
"""
import math

from outline import at, smooth

FRONT, BACK, SIDES = ('front',), ('back',), ('left', 'right')
RIGHT_ONLY = {'front': 5.5, 'back': 5.5, 'right': 5.5, 'left': -1, 'top': 4.0, 'bottom': -1}
JAW_ROW, EYE_ROW, CROWN_ROW = 4, 11, 12  # of the card's 17 sections: the jaw's edge, the brows, the widest skull
NECK_END = 8.5  # cm under the chin: lower down the shirt covers the neck
CENTRE = (0.0, 11.2, -1.2)  # the middle of the skull the hair grows away from


def pushed(p, c, mm):
    """A 2D point moved away from `c` by `mm`."""
    d = math.hypot(p[0] - c[0], p[1] - c[1]) or 1.0
    return p[0] + (p[0] - c[0]) / d * mm, p[1] + (p[1] - c[1]) / d * mm


def tube(path, r, n=8):
    """Circles across a 3D path: seen from any side they are as wide as the cable."""
    out = []
    for i, p in enumerate(path):
        a, b = path[max(i - 1, 0)], path[min(i + 1, len(path) - 1)]
        out.append(circle(p, tuple(y - x for x, y in zip(a, b)), r, n))
    return out


def circle(c, axis, r, n=24, squash=1.0):
    """A circle around `axis`; `squash` narrows it front to back."""
    k = math.sqrt(sum(x * x for x in axis)) or 1.0
    d = [x / k for x in axis]
    up = (0.0, 1.0, 0.0) if abs(d[1]) < 0.9 else (0.0, 0.0, 1.0)
    a = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]]
    k = math.sqrt(sum(x * x for x in a))
    a = [x / k for x in a]
    b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]]
    return [tuple(c[j] + r * (squash * math.cos(t) * a[j] + math.sin(t) * b[j]) for j in range(3))
            for t in (2 * math.pi * i / n for i in range(n))]


def skull(g, pal):
    half, front, back = g['obrysy']['pol_szerokosci_yx'], g['obrysy']['profil_przod_yz'], g['obrysy']['profil_tyl_yz']
    rows = g['przekroje']['punkty']
    skin = pal['skin']
    jaw = [(x, y) for x, y, _ in rows[JAW_ROW][:7]] + [(x, y) for y, x in half if y > 3]
    both = [(x, y, 0) for x, y in jaw] + [(-x, y, 0) for x, y in jaw[::-1]]
    neck = [(x, y, 0) for y, x in half if -NECK_END < y < 3]
    out = [('neck', 'skin', skin, [neck + [(-x, y, z) for x, y, z in neck[::-1]]], 0.5, FRONT + BACK),
           ('head', 'skin', skin, [both], 4.1, FRONT + BACK),
           ('neck', 'skin', skin, [[(0, y, z) for y, z in front if -NECK_END < y < 0.5] + [(0, y, z) for y, z in back[::-1] if -NECK_END < y < 6]], 0.5, SIDES),
           ('head', 'skin', skin, [[(0, y, z) for y, z in front if y > -1.1] + [(0, y, z) for y, z in back[::-1] if y > 4]], 4.1, SIDES)]
    under = [(x, y, 0) for x, y, _ in rows[JAW_ROW][:6]]
    low = [(x * 0.96, y - 2.3 + 0.32 * abs(x), 0) for x, y, _ in under]
    shade = [(-x, y, z) for x, y, z in under[::-1]] + under + low[::-1] + [(-x, y, z) for x, y, z in low]
    out.append(('jaw-shade', 'skin', pal['skora_cien'], [shade], 0.6, FRONT))
    seen = {'top': 4.1, 'bottom': -0.5}
    out.append(('head', 'skin', skin, [[(x, 0, z) for x, _, z in r] + [(-x, 0, z) for x, _, z in r[::-1]] for r in rows[7:15]], seen, tuple(seen)))
    nose = [(x, 0, z - 0.4) for x, z in ((-1.6, 9.4), (-1.0, 10.9), (0, 12.24), (1.0, 10.9), (1.6, 9.4))]
    out.append(('nose', 'skin', skin, [nose], {'top': 4.2, 'bottom': -0.4}, tuple(seen)))
    return out


def lids(sg, eye, c):
    """The upper and lower edge of the eye at `c` from the nose (-1) to the temple (1), the upper lid aged (card)."""
    q = max(0.0, 1 - c * c)
    top = (0.40 if sg > 0 else 0.33) - (0.08 * c if c > 0 else 0.0)
    return eye[1] + top * q ** 0.55 * (1 - 0.1 * c) - 0.05 * c, eye[1] - 0.34 * q ** 0.7 * (1 + 0.18 * c) - 0.05 * c


def face(g, pal):
    eye, out = g['oko'], []
    depth = sorted((x, z) for x, _, z in g['przekroje']['punkty'][EYE_ROW][:7])
    ex, hw = eye['srodek'][0], eye['pol_szerokosci']
    for sg, side in ((1, 'R'), (-1, 'L')):
        cs = [i / 8 - 1 for i in range(17)]
        up = [(sg * (ex + hw * c), lids(sg, eye['srodek'], c)[0], 0) for c in cs]
        lo = [(sg * (ex + hw * c), lids(sg, eye['srodek'], c)[1], 0) for c in cs]
        out.append((f'eye_{side}', 'eye', pal['bialko'], [up + lo[::-1]], 6, FRONT))
        r, cx = eye['promien_teczowki'], sg * ex + eye['patrzy'][0]
        for name, k, fill in (('iris', 1.0, pal['eye']), ('pupil', 0.45, pal['tusz'])):
            ring = []
            for x, y, _ in circle((cx, eye['srodek'][1] + eye['patrzy'][1], 0), (0, 0, 1), r * k, 20):
                a, b = lids(sg, eye['srodek'], (abs(x) - ex) / hw)
                ring.append((x, min(max(y, b), a), 0))
            out.append((f'{name}_{side}', 'eye', fill, [ring], 6.1, FRONT))
        out.append((f'lid_{side}', 'eye', pal['tusz'], [up + [(x, y + 0.13, z) for x, y, z in up[::-1]]], 6.2, FRONT))
        brow = g['brwi']['prawa' if sg > 0 else 'lewa']
        out.append((f'brow_{side}', 'brow', pal['brow'], [[(sg * x, y, 0) for x, y in smooth([tuple(p) for p in brow[:5]], 4) + smooth([tuple(p) for p in brow[4:]], 4)]], 6, FRONT))
        view = ('right' if sg > 0 else 'left',)
        out.append((f'brow_{side}', 'brow', pal['brow'], [[(0, y, at(depth, x) + 0.15) for x, y in brow]], 6, view))
        out.append((f'eye_{side}', 'eye', pal['bialko'], [[(0, 11.62, 7.15), (0, 12.18, 7.95), (0, 11.86, 8.1), (0, 11.52, 7.9)]], 6, view))
        out.append((f'iris_{side}', 'eye', pal['eye'], [[(0, 12.12, 7.85), (0, 11.86, 8.08), (0, 11.56, 7.88), (0, 11.85, 7.7)]], 6.1, view))
        fold = [(x, y, 0) for y, x in g['pola_wysokosci']['bruzda_nosowo_wargowa_yx']]
        out.append((f'fold_{side}', 'skin', pal['skora_gleboki_cien'], [[(sg * x, y, 0) for x, y, _ in fold] + [(sg * (x + 0.12), y, 0) for x, y, _ in fold[::-1]]], 6, FRONT))
    m, hm = g['usta']['y'], g['usta']['pol_szerokosci']
    nose = [(0, 7.35), (1.0, 7.3), (1.75, 7.25), (1.55, 6.95), (0.9, 6.75), (0, 6.6), (-0.9, 6.75), (-1.55, 6.95), (-1.75, 7.25), (-1.0, 7.3)]
    lips = [(-hm, m - 0.02), (-0.9, m + 0.5), (-0.32, m + 0.7), (0, m + 0.58), (0.32, m + 0.7), (0.9, m + 0.54), (hm, m + 0.34), (1.2, m - 0.73), (0.5, m - 0.96), (-0.5, m - 0.96), (-1.2, m - 0.78)]
    line = [(hm * c, m - 0.066 * math.cos(math.pi * c) + (0.34 * ((c - 0.35) / 0.65) ** 2 if c > 0.35 else 0)) for c in (i / 6 - 1 for i in range(13))]
    for name, fill, pts, layer in (('nose-shade', pal['skora_cien'], nose, 6), ('lips', pal['usta'], lips, 6),
                                   ('mouth', pal['tusz'], line + [(x, y - 0.12) for x, y in line[::-1]], 6.1)):
        out.append((name, 'skin', fill, [[(x, y, 0) for x, y in pts]], layer, FRONT))
    out.append(('mouth', 'skin', pal['tusz'], [[(0, 4.74, 9.35), (0, 4.78, 7.9), (0, 4.62, 7.9), (0, 4.62, 9.35)]], 6.1, SIDES))
    return out


def hair_points(g, lam, table):
    """The point [x, y, z] of a hairline of the card at an angle `lam`, negative to the left."""
    rows = list(zip(g['linia_wlosow']['lam'], g['linia_wlosow'][table]))
    x, y, z = (at([(a, p[i]) for a, p in rows], abs(lam)) for i in range(3))
    return math.copysign(x, lam) if lam else 0.0, y, z


def locks(g):
    """[(first angle, last angle, how far the hairline steps back)] of the card's locks, from the right ear."""
    out, a = [], 66.0
    for w, back in zip(g['wlosy']['kosmyki_deg'], g['wlosy']['cofniecie_cm']):
        out.append((a, a - w, back))
        a -= w
    return out


def hairline(g):
    """The front edge: each lock ends in a tip, the gaps between them step back by the card's amounts."""
    pts = [hair_points(g, 70, 'cel')]
    for a, b, back in locks(g):
        for t in (0.0, 0.25, 0.5, 0.75):
            x, y, z = hair_points(g, a + (b - a) * t, 'cel')
            k = back * abs(2 * t - 0.9) * min(1.0, max(0.0, (58 - abs(a)) / 20))
            pts.append((x * (1 - 0.02 * k), y + 0.6 * k, z - 0.5 * k))
    return pts + [hair_points(g, -70, 'cel')]


def outer(pts, thick, centre):
    """The hair's outline over the skull's (2D, from the front or side to the crown): thicker towards the crown."""
    out = []
    for p in pts:
        lift = max(0.0, min(1.0, (p[1] - 14) / 8))
        out.append(pushed(p, centre, thick['bok'] + (thick['czubek'] - thick['bok']) * lift))
    return out


def hair(g, pal):
    half, front, back = g['obrysy']['pol_szerokosci_yx'], g['obrysy']['profil_przod_yz'], g['obrysy']['profil_tyl_yz']
    thick, fill, out = g['wlosy']['grubosc_cm'], pal['hair'], []
    dome = outer([(x, y) for y, x in half if y > 10.9], thick, CENTRE[:2])
    dome = dome + [(0.0, g['proporcje']['wysokosc_broda_ciemie_cm'] + thick['czubek'])] + [(-x, y) for x, y in dome[::-1]]
    line = hairline(g)
    out.append(('hair', 'hair', fill, [[(x, y, 0) for x, y, _ in line] + [(x, y, 0) for x, y in dome[::-1]]], 5, FRONT))
    nape = g['linia_wlosow']['kark']
    low = [(x, y) for x, y, _ in nape[:0:-1]] + [(-x, y) for x, y, _ in nape]
    out.append(('hair', 'hair', fill, [[(x, y, 0) for x, y in low] + [(x, y, 0) for x, y in dome[::-1]]], 5, BACK))
    inner = [(p[2], p[1]) for p in (hair_points(g, a, 'cel') for a in range(0, 71, 5))] + [(z, y) for _, y, z in nape[::-1]]
    over = outer([(z, y) for y, z in back if y > 5], thick, (CENTRE[2], CENTRE[1])) + [(z, y) for z, y in
                 outer([(z, y) for y, z in front[::-1] if y > 20], thick, (CENTRE[2], CENTRE[1]))]
    out.append(('hair', 'hair', fill, [[(0, y, z) for z, y in inner + over]], 5, SIDES))
    crown = [(x, z) for x, _, z in g['przekroje']['punkty'][CROWN_ROW][5:]]
    ring = [pushed(p, (0, CENTRE[2]), thick['bok']) for p in crown]
    top = [(x, z) for x, _, z in line if abs(x) < 6.3] + [(-x, z) for x, z in ring] + ring[::-1]
    out.append(('hair', 'hair', fill, [[(x, 0, z) for x, z in top]], {'top': 5, 'bottom': -0.6}, ('top', 'bottom')))
    return out + strands(g, pal, inner, over)


def strip(a, b):
    return [(x, y, z) for x, y, z in a] + [(x, y, z) for x, y, z in b[::-1]]


def strands(g, pal, inner, over):
    """The locks' direction of combing: dark gaps and grey bands of the card's widths, front and sides."""
    out = []
    for i, (a, b, _) in enumerate(locks(g)):
        if abs(a) > 36 or abs(b) > 36:
            continue
        for name, t0, t1, fill in (('gap', 0.0, 0.10, pal['wlosy_ciemne']), ('grey', 0.35, 0.8, (pal['wlosy_siwe'], pal['wlosy_srednie'])[i % 2])):
            edge = []
            for t in (t0, t1):
                x, y, _ = hair_points(g, a + (b - a) * t, 'cel')
                edge.append([(x + (x * 0.62 - 0.9 - x) * s, y + 0.5 + (23.2 - 0.045 * x * x - y - 0.5) * s, 0) for s in (0.0, 0.35, 0.7, 0.97)])
            mid = [tuple((p + q) / 2 for p, q in zip(u, v)) for u, v in zip(*edge)]
            pinch = lambda e: [mid[0]] + e[1:3] + [mid[3]]
            out.append((f'{name}{i}', 'hair', fill, [strip(pinch(edge[0]), pinch(edge[1]))], 5.2, FRONT))
    n = 12

    def path(f):
        """A line over the side of the head, `f` of the way from the ear's edge to the crown's outline."""
        a, b = inner[9:], over[::-1]
        pick = lambda p, s: p[min(int(s * (len(p) - 1) + 0.5), len(p) - 1)]
        line = [tuple(u + (v - u) * f for u, v in zip(pick(a, s), pick(b, s))) for s in (0.9 * i / n for i in range(n + 1))]
        _, y, z = hair_points(g, 45 * (1 - f), 'cel')  # it grows from the hairline, 0.3 cm behind the edge
        away = z - 0.3 - line[0][0], y - line[0][1]
        return [tuple(p + d * max(0.0, 1 - i / 4) for p, d in zip(q, away)) for i, q in enumerate(line)]
    f = 0.12
    for i, w in enumerate(g['wlosy']['kosmyki_deg'][:9]):
        step = w / 110
        for name, a, b, fill in (('gap', f, f + 0.018, pal['wlosy_ciemne']), ('grey', f + step * 0.4, f + step * 0.75, (pal['wlosy_siwe'], pal['wlosy_srednie'])[i % 2])):
            u, v = smooth(path(a), 3), smooth(path(b), 3)
            out.append((f'{name}{i}', 'hair', fill, [[(0, y, z) for z, y in u] + [(0, y, z) for z, y in v[-2:0:-1]]], 5.2, SIDES))
        f += step
    return out


def ear(g, pal):
    e = g['malzowina']
    k, a, (x0, y0, z0) = e['skala'], math.radians(e['odchylenie_deg']), e['srodek']

    def place(rows, lift=0.0):
        ring = []
        for z, y in rows:
            y = y - max(0.0, -y - 2.0) * 0.36  # the lobe 0.4 cm longer (wiek_60)
            back = (1.15 - z) * k
            ring.append((x0 - back * math.sin(a) - lift, y0 + y * k, z0 + 1.15 * k - back * math.cos(a) - 0.16 * y * k))
        return ring
    seen = {'left': 5.5, 'front': 4.0, 'back': 4.0, 'right': -1, 'top': 4.0, 'bottom': -1}
    out = [('ear', 'skin', pal['skin'], [place(smooth([tuple(p) for p in e['obrys_zy']], 3))], seen, None)]
    for name in ('muszla', 'rowek'):
        out.append((f'ear-{name}', 'skin', pal['skora_cien'], [place(e[f'cien_{name}_zy'], 0.05)], {'left': 5.6, 'front': 4.05}, ('left', 'front')))
    return out


def turned(c, axis, profile, n, squash=1.0):
    """A turned part of the card: its [radius, height along `axis`] as circles, the points on the axis left out."""
    k = math.sqrt(sum(x * x for x in axis))
    return [circle([p + h * a / k for p, a in zip(c, axis)], axis, r, n, squash) for r, h in profile if r > 0]


def lifted(by):
    """The implant's layers with a part `by` above or below the others."""
    return {v: (n + by if n > 0 else n) for v, n in RIGHT_ONLY.items()}


def implant(g, pal):
    m, out = g['modul'], []
    c, d = m['srodek'], m['os']
    top = -math.inf
    for i, ring in enumerate(m['pierscienie']):
        high = max(h for _, h in ring['profil'])  # a ring sunk in the ones before it shows from his right alone
        rings = turned(c, d, [(r, max(h, top)) for r, h in ring['profil']], 24, m['splaszczenie_z'])
        out.append((f'module{i}', 'accessory', pal[ring['kolor']], rings, lifted(i * 0.01), None if high > top else ('right',)))
        top = max(top, high)
    half = g['obrysy']['pol_szerokosci_yx']
    for name, fill, h in (('skron', 'obudowa', m['plytka_grubosc'][0]), ('policzek', 'obudowa_2', m['plytka_grubosc'][1])):
        poly = [(at(half, y) - max(0.0, z - 1.0) * 0.25, y, z) for z, y in m[f'plytka_{name}_zy']]
        rings = [[(x + dx, y, z) for x, y, z in poly] for dx in (-0.2, h)]
        out.append((f'plate-{name}', 'accessory', pal[fill], rings, lifted(-0.05), None))
        for s in (s for s in m['gniazda'] if s['plytka'] == name):
            z, y = s['zy']
            base = (at(half, y) - max(0.0, z - 1.0) * 0.25 + h - m['gniazdo']['zaglebienie_cm'], y, z)
            out.append((f'socket-{name}', 'accessory', pal[s['kolor']], turned(base, m['gniazdo']['os'], m['gniazdo']['profil'], 14), lifted(-0.04), None))
    return out + cable(g, pal)


def cable_paths(g):
    """The cable's lines: the trunk to the fork, then one branch to each port."""
    k = g['kabel']
    trunk = smooth([tuple(p) for p in (k['od'], *k['przez'], k['rozgalezienie'])], 6)
    return trunk, [smooth([tuple(p) for p in (k['rozgalezienie'], *k['galezie'][port], g['porty'][port])], 5) for port in k['do']]


def cable(g, pal):
    k, p, out = g['kabel'], g['porty'], []
    trunk, branches = cable_paths(g)
    gland = k['dlawik']
    out.append(('gland', 'accessory', pal[gland['kolor']], turned(gland['srodek'], gland['os'], gland['profil'], 14), lifted(-0.02), None))
    low = {'front': 4.5, 'back': 0.4, 'right': 0.95, 'left': -1, 'top': 0.5, 'bottom': -1}
    out.append(('cable', 'accessory', pal['ciemny'], tube(trunk, k['promien']), {**lifted(-0.03), 'back': 0.4}, None))
    for name, path in zip(k['do'], branches):
        out.append((f'cable-{name}', 'accessory', pal['ciemny'], tube(path, k['promien_za_rozgalezieniem']), low, None))
        for part, fill, r, h in (('ring', 'miedz', p['promien'], p['wystaje']), ('hole', 'ciemny', p['otwor'], p['wystaje'] + 0.01)):
            c = p[name]
            rings = [circle([c[j] + x * p['os'][j] for j in range(3)], p['os'], r, 18) for x in (-0.3, h)]
            seen = {v: (n + (0.02 if part == 'hole' else 0.01) - (0.1 if n > 0 else 0)) for v, n in low.items()}
            out.append((f'{name}-{part}', 'accessory', pal[fill], rings, seen, None))
    return out


def lens_z(o, x, y):
    """How far ahead the glasses' bent and tilted plane is at (x, y)."""
    return o['przod_z'] - 0.028 * max(abs(x) - 1, 0) ** 2 + (y - o['srodek_y']) * o['pochylenie']


def rim(o, sg, grow):
    """The outline of the lens on the side `sg` (1 his right), `grow` cm outside the glass."""
    ring = []
    for t in (2 * math.pi * i / 32 for i in range(32)):
        c, s = math.cos(t), math.sin(t)
        x = sg * o['srodek_x'] + (o['pol_szerokosci'] + grow) * math.copysign(abs(c) ** 0.72, c)
        y = o['srodek_y'] + (o['pol_wysokosci'] + grow) * math.copysign(abs(s) ** 0.78, s) * (0.86 if s > 0 else 1)
        ring.append((x, y, lens_z(o, x, y)))
    return ring


def bridge(o):
    """The bridge's line from the right lens over the nose to the left one; its middle point lies on the axis."""
    x, y = o['srodek_x'] - o['pol_szerokosci'], o['srodek_y'] + 0.3
    bx, by, bz = o['mostek']
    return smooth([(-x, y, lens_z(o, x, o['srodek_y'])), (-bx, by, bz), (bx, by, bz), (x, y, lens_z(o, x, o['srodek_y']))], 4)


def glasses(g, pal):
    o, out = g['okulary'], []
    x0, cy = o['srodek_x'] + o['pol_szerokosci'], o['srodek_y']
    seen = {'front': 7, 'back': -1, 'left': 7, 'right': 7, 'top': 7, 'bottom': -1}
    for sg, side in ((1, 'R'), (-1, 'L')):
        for name, fill, grow in (('rim', 'oprawka', 0.11), ('lens', 'szklo', 0.0)):
            out.append((f'{name}_{side}', 'accessory', pal[fill], [rim(o, sg, grow)], {**seen, 'front': 7.0 if name == 'rim' else 7.1}, None))
        arm = [(x0, cy + 0.28, lens_z(o, x0, cy))] + [tuple(p) for p in o[f'zausznik_{side}']]
        hidden = {**seen, ('left' if sg > 0 else 'right'): -1, 'front': 6.9}
        out.append((f'arm_{side}', 'accessory', pal['oprawka'], tube([(sg * x, y, w) for x, y, w in smooth(arm, 4)], o['promien_zausznika'] + 0.03), hidden, None))
    out.append(('bridge', 'accessory', pal['oprawka'], tube(bridge(o), o['promien_zausznika'] + 0.03), seen, None))
    return out


def collar(card, pal):
    wear = card['postac']['ubranie']
    y, cut, w = wear['dekolt_y_cm'], wear['rozciecie_y_cm'], wear['rozciecie_pol_szerokosci_cm']
    ring = lambda rx, rz, h: [(rx * math.sin(t), h + 0.6 * -math.cos(t), -1.9 + rz * math.cos(t)) for t in (2 * math.pi * i / 28 for i in range(28))]
    seen = {'front': 2, 'back': 2, 'left': 0.8, 'right': 0.8, 'top': 2, 'bottom': -1}
    return [('collar', 'top', pal['kolnierz'], [ring(7.6, 6.8, y - 2.6), ring(6.0, 5.5, y)], seen, None),
            ('neckline', 'skin', pal['skin'], [[(-w, y + 0.7, 0), (w, y + 0.7, 0), (0.3, cut, 0), (-0.3, cut, 0)]], 2.5, FRONT)]


def shapes(card):
    g, pal = card['glowa'], card['paleta']
    return skull(g, pal) + face(g, pal) + hair(g, pal) + ear(g, pal) + implant(g, pal) + glasses(g, pal) + collar(card, pal)
