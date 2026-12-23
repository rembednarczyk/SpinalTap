"""The head's drawing (ADR-0132 pkt 10, E3b): pen lines from the bones and the mien, designed plates of shadow.

`Atlas` lays the parts out in two pictures: `skora` (the face, the neck and the ear) and `detal` (the eye, the mouth,
the module's face and one flat field per colour of the metal). The hair paints its own (`hair.py`).
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter

import face as faces
from canvas import Canvas
from face import ACROSS, UPWARD
from headmesh import curve, rgb, spread
from headmesh import smoothstep as ss

SKIN, DETAIL = 1024, 512
EAR_BOX = (.89, .02, 4.2)  # the ear, right of the face: left, top, cm across the strip's width
EYE_CM = 3.6  # across the eye's square of 256 px
FLAT = ('jama', 'zeby', 'oprawka', 'ciemny', 'miedz', 'obudowa', 'obudowa_2', 'dioda')
INNER = {'warga': '#4a2226', 'jezyk': '#6e3434', 'jama': '#3a161c', 'bialko': None}  # the walls behind lips and lids, under the ear
MOUTH = {'jama': '#3a161c', 'zeby': '#d8cfbe'}
FIELDS = 8  # the row of flat colours at the picture's bottom
# What the game shows on the lit side by day for a grey of the file, measured on a head of flat greys in
# `podglad:postac` (23.12): the shader and the grading darken like a gamma of 2.1 and pull colours apart, so a colour
# written as it is on the sheet came out almost black (the housing) or orange (the skin).
# The light is a little blue, so every channel has its own row.
SEEN = ((0, 7, 28, 67, 125, 206, 255), (0, 8, 29, 69, 130, 214, 255), (0, 9, 35, 82, 153, 254, 256))
FILE = (0, 40, 80, 120, 160, 200, 220)
BAKED = .55  # the share of the shadow map painted in the colour: today's shader does not read the map


def film(a):
    """The file's colours (0..255) that the game shows as the drawing's."""
    a = np.asarray(a)
    out = np.stack([np.interp(a[..., k].astype(float), SEEN[k], FILE) for k in range(3)], -1)
    return out.round().astype(np.uint8) if a.dtype == np.uint8 else out


class Atlas:
    def __init__(self, card):
        self.g, self.pal = card['glowa'], card['paleta']

    @staticmethod
    def face(uv):
        return np.stack([np.interp(uv[:, 0], *ACROSS), np.interp(uv[:, 1], *UPWARD)], 1)

    @staticmethod
    def ear(z, y):
        left, top, cm = EAR_BOX
        k = (1 - left) / cm
        return np.stack([left + (np.asarray(z, float) + 2.2) * k, top + (3.4 - np.asarray(y, float)) * k], 1)

    @staticmethod
    def eye(x, y):
        return np.stack([.25 + x / EYE_CM / 2, .25 - y / EYE_CM / 2], 1)

    @staticmethod
    def module(ab, r):
        """The module's face: points across its axis, `r` its radius with a little edge."""
        return np.stack([.75 + ab[:, 0] / r / 4.2, .25 - ab[:, 1] / r / 4.2], 1)

    @staticmethod
    def plate(k, st):
        """Plate `k` (0 temple, 1 cheek), s and t from 0 to 1 over it."""
        return np.stack([(k + .06 + .88 * st[:, 0]) / 4, .5 + (.06 + .88 * st[:, 1]) / 4], 1)

    @staticmethod
    def port(ab, r):
        return np.stack([.625 + ab[:, 0] / r / 8.6, .625 - ab[:, 1] / r / 8.6], 1)

    @staticmethod
    def inner(name):
        """A flat field of the skin's own picture: the walls of the mouth and the sockets go on from the skin."""
        return ((1 + EAR_BOX[0]) / 2, .5 + .1 * list(INNER).index(name))

    @staticmethod
    def flat(name):
        return ((FLAT.index(name) + .5) / FIELDS, .9375)


# --- the face
def tones(cv, pal):
    red, ink = rgb('#c9785c'), rgb(pal['tusz'])
    cv.fill([(3.6, 9.9), (5.2, 9.7), (5.4, 8.6), (4.2, 7.8), (3.0, 8.6)], red, .20, 40, True)
    cv.oval((0, 7.9), (1.5, .8), red, alpha=.35, blur=10)
    half = [(0, 6.35), (1.5, 6.45), (2.6, 5.6), (3.15, 4.6), (4.1, 5.0), (5.3, 6.6), (6.1, 8.4), (6.9, 8.6), (6.9, 4), (5.6, 1.8), (3.4, .2), (1.6, -.6), (0, -.8)]
    cv.fill(half + [(-x, y) for x, y in half[::-1]][1:-1], rgb('#b58c7a'), .34, 70)
    for x, y, length, lean, grey in faces.stubble(520):
        a = abs(x)
        top = np.interp(a, [0, 1.5, 2.6, 3.2, 4.1, 5.3, 6], [6.2, 6.3, 5.5, 4.4, 4.8, 6.4, 8])
        if y > top - .1 or y < np.interp(a, [0, 2.6, 3.9, 5, 6], [0, .4, 1.1, 2, 3.6]) or (a < 2.5 and 3.3 < y < 5.55):
            continue
        cv.stroke([(x, y), (x + lean, y - length)], .05, rgb('#ddd8d2') if grey else ink, .75 if grey else .5, (.5, .1))


def plates(cv):
    """The shapes of shadow that make the bones: under the nose, the lip and the brow, beside the nose."""
    cv.shade([(0, 7.35), (1.0, 7.3), (1.75, 7.25), (1.55, 6.95), (.9, 6.75), (0, 6.6), (-.9, 6.75), (-1.55, 6.95), (-1.75, 7.25), (-1.0, 7.3)], 30)
    cv.shade([(-1.5, 3.65), (-.6, 3.45), (.6, 3.45), (1.5, 3.65), (.9, 3.05), (0, 2.85), (-.9, 3.05)], 15)
    cv.shade([(1.0, 12.9), (1.9, 13.35), (3.4, 13.35), (4.7, 12.9), (5.1, 12.0), (4.5, 12.45), (3.1, 12.72), (1.9, 12.45), (1.35, 11.7)], 25, mirror=True)
    cv.shade([(-2.1, 4.62), (-.9, 4.75), (0, 4.62), (.9, 4.75), (2.2, 4.8), (1.0, 5.28), (.3, 5.42), (0, 5.3), (-.3, 5.42), (-1.0, 5.2)], 45)
    # the bag's lower edge, the hollow under the cheek bone, the dent before the jowl
    cv.shade([(2.0, 11.0), (3.2, 10.72), (4.5, 11.0), (4.0, 10.5), (3.0, 10.32), (2.2, 10.6)], 60, mirror=True)
    cv.shade([(5.9, 8.9), (4.9, 8.3), (4.1, 7.2), (3.75, 5.9), (4.35, 6.2), (5.2, 7.2), (6.1, 7.9)], 100, blur=14, mirror=True)
    cv.shade([(3.25, 3.2), (3.65, 2.5), (3.85, 1.5), (3.35, .9), (3.05, 1.8)], 60, blur=3, mirror=True)


def nose_and_mouth(cv, pal, line):
    ink, thin = rgb(pal['tusz']), rgb(pal['skora_gleboki_cien'])
    s = cv.stroke
    s([(1.0, 8.35), (1.62, 8.25), (1.92, 7.75), (1.75, 7.25), (1.3, 7.12)], .13, ink, ends=(.0, .4), mirror=True)
    cv.oval((.78, 7.12), (.36, .15), ink, -12, mirror=True)
    s([(-.45, 6.98), (0, 6.88), (.45, 6.98)], .09, ink, .9)
    # the folds from the nose to the mouth and on to the jowl
    s([(1.98, 8.0), (2.5, 7.0), (2.95, 5.8), (3.05, 4.8)], .12, ink, .95, (.1, 0), mirror=True)
    s([(2.95, 4.4), (3.15, 3.6), (3.0, 2.7)], .09, ink, .8, mirror=True)
    s([(3.55, 3.75), (3.8, 2.85), (4.2, 2.05), (4.9, 1.75)], .085, ink, .75, (0, .1), mirror=True)
    s([(-1.0, 3.12), (0, 2.92), (1.0, 3.12)], .09, ink, .8)
    c = np.linspace(-1, 1, 13)
    y, w = cv.mouth
    yl = y + line(c)
    cv.fill([(-1.9, 4.55), (-.8, 4.5), (0, 4.42), (.8, 4.5), (1.95, 4.72), (1.2, 3.95), (.5, 3.72), (-.5, 3.72), (-1.2, 3.9)], rgb(pal['usta']), .50, 3)
    cv.fill([(-1.9, 4.66), (-.9, 4.8), (0, 4.7), (.9, 4.8), (2.0, 4.85), (.9, 5.22), (.32, 5.38), (0, 5.26), (-.32, 5.38), (-.9, 5.18)], rgb('#a85a50'), .5, 3)
    s(np.stack([w * c, yl], 1), .15, ink, ends=(.55, .55))
    s([(w * .96, yl[-1] - .12), (w * 1.07, yl[-1] + .10), (w * 1.06, yl[-1] + .34)], .10, ink, .95)
    s([(-w * .98, yl[0] + .10), (-w * 1.07, yl[0] - .20)], .10, ink, .9)
    s([(-.85, 3.62), (0, 3.5), (.85, 3.62)], .07, ink, .55)
    for x in (-1.45, -.75, .7, 1.4):  # short creases over the upper lip
        s([(x, 5.55), (x * 1.04, 6.0)], .04, thin, .6)


def round_eyes(cv, g, pal, lids):
    ink, thin = rgb(pal['tusz']), rgb(pal['skora_gleboki_cien'])
    (ex, ey), ew = g['oko']['srodek'], g['oko']['pol_szerokosci']
    t = np.linspace(-1, 1, 17)
    for sg in (1, -1):
        up, low = lids(t, sg)
        x = ex + ew * t
        at = lambda a, b: np.stack([sg * np.asarray(a), ey + np.asarray(b)], 1)
        s = cv.stroke
        s(at(np.append(x, x[-1] + .30), np.append(up + .07, up[-1] - .14)), .25, ink, ends=(.30, .25), belly=.6)
        s(at(x[4:], low[4:] - .03), .065, ink, .9, (.0, .6))
        # the lid's fold comes down over the lashes at the temple: the hanging lid of sixty
        s(at(np.append(x[1:], x[-1] + .42), np.append(up[1:] + .37 - .26 * ss(.1, 1, t[1:]), up[-1] - .16)), .06, thin, .95, (.1, .1))
        s(at(x[3:-1], up[3:-1] + .62 - .22 * ss(0, 1, t[3:-1])), .055, thin, .8)
        # the bag: its upper crease and its edge
        s(at(x[2:-2], low[2:-2] - .40), .07, ink, .75)
        s(at(x[3:] - .05, low[3:] - .92 + .10 * t[3:] ** 2), .085, ink, .7, (0, .1))
        s(at(x[6:] + .1, low[6:] - 1.20 + .16 * t[6:] ** 2), .05, thin, .7)
        far = ex + ew + .58
        for dy, long, bold in ((.30, .85, 0), (-.05, 1.10, 1), (-.42, .95, 1), (-.72, .7, 0)):
            s([(sg * far, ey + dy * .5), (sg * (far + long * .5), ey + dy + .02), (sg * (far + long), ey + dy * 1.9 - .06)], .07, ink if bold else thin, .85, (.2, 0))


def brows(cv, g, pal):
    for name, sg in (('prawa', 1), ('lewa', -1)):
        p = np.array(g['brwi'][name])
        top, low = curve(p[:5], 12), curve(p[4:][::-1], 12)
        cv.fill(np.concatenate([top, low[::-1]]) * [sg, 1], rgb(pal['brow']), soft=False)
        for i in range(26):  # single hairs, mostly grey, some over the edge
            a, k, long = int((len(top) - 15) * (.5 + .5 * spread(i, sg, 1))) + 2, .5 + .55 * spread(i, sg, 2), 8 + int(6 * abs(spread(i, sg, 3)))
            b = min(a + long, len(top) - 1)
            p0, p1 = top[a] * k + low[a] * (1 - k), top[b] * (k * .8 + .25) + low[b] * (.75 - k * .8)
            tone = '#d6d2ce' if i % 3 == 0 else '#b0abac' if i % 3 == 1 else '#5a545a'
            cv.stroke(np.array([p0, (p0 + p1) / 2 + [0, .05], p1]) * [sg, 1], .09, rgb(tone), ends=(.4, 0))


def lines_of_age(cv, pal):
    ink, thin = rgb(pal['tusz']), rgb(pal['skora_gleboki_cien'])
    s = cv.stroke
    s([(.6, 15.75), (1.9, 16.05), (3.4, 16.15), (4.7, 15.75)], .085, ink, .8)
    s([(1.4, 16.8), (2.8, 17.05), (4.0, 16.9)], .07, thin, .9)
    s([(-3.5, 15.45), (-1.8, 15.6), (-.3, 15.35)], .07, ink, .7)
    s([(.62, 14.4), (.74, 13.7), (.5, 13.05)], .10, ink, .85, (0, .1))
    s([(-.75, 14.1), (-.62, 13.35)], .08, ink, .8)
    cv.fill([(-.22, 8.55), (.02, 8.75), (-.02, 8.25), (-.25, 8.1)], (255, 240, 220), .9)
    cv.fill([(-1.05, 4.18), (-.5, 4.22), (-.2, 4.12), (-.6, 4.05)], (255, 220, 203), .8)


def throat(cv, pal):
    ink, thin = rgb(pal['tusz']), rgb(pal['skora_gleboki_cien'])
    s = cv.stroke
    for sg in (1, -1):
        s([(sg * 4.7, -2.2), (sg * 3.7, -4.6), (sg * 2.3, -7.8)], .09, ink, .75, (0, .1))
        s([(sg * .75, -1.2), (sg * .95, -2.4), (sg * .8, -3.7)], .08, ink, .7)
        s([(sg * 1.0, -3.9), (sg * .75, -4.9), (sg * .35, -5.4)], .07, ink, .7)
    s([(-3.2, -2.7), (-1.6, -3.05), (0, -3.15), (1.8, -3.0), (3.4, -2.6)], .06, thin, .8)


def under_jaw(sh, x):
    """The deepest shade under the jaw from the texel's place on the head, so its edge is one curve."""
    a, y, z = np.abs(x[..., 0]), x[..., 1], x[..., 2]
    edge = np.interp(z, [-3, -1.3, -.4, 2.2, 5.2, 7.6], [7.6, 5.6, 3.3, 1.6, .15, -.25])
    d, wide = edge - y, 3.0 * ss(-1.2, 2.5, z) - .55 * a / 5
    m = (d > .10) & (d < np.maximum(wide, 0)) & (z > -3) & (y < 6) & (z < 8.6)
    return sh * (1 - .85 * gaussian_filter(m.astype(float), 1.2))


def draw_ear(im, sh, g, pal):
    left, top, cm = EAR_BOX
    n, o = SKIN, g['malzowina']
    w = int(round((1 - left) * n))
    h = int(7.4 / cm * w)
    k = 4 * w / cm
    skin = Image.new('RGB', (4 * w, 4 * h), rgb(pal['skin']))
    dark = Image.new('L', skin.size, 128)
    ink, d, e = rgb(pal['tusz']), ImageDraw.Draw(skin), ImageDraw.Draw(dark)
    px = lambda p: [((z + 2.2) * k, (3.4 - y) * k) for z, y in p]
    for name in ('cien_muszla_zy', 'cien_rowek_zy'):
        p = px(curve(o[name], 8, True))
        d.polygon(p, fill=rgb(pal['skora_cien']))
        e.polygon(p, fill=0)
    d.polygon(px(curve([(.35, .7), (-.25, .85), (-.75, .2), (-.45, -.75), (.25, -.85), (.3, -.2)], 8, True)), fill=rgb(pal['skora_gleboki_cien']))

    def pen(p, wide):
        q = curve(p, 10)
        for i in range(len(q) - 1):
            d.line(px(q[i:i + 2]), fill=ink, width=max(1, int(wide * (.3 + .7 * np.sin(np.pi * (i + .5) / len(q))) * k)))
    pen([(.95, 1.2), (.7, 2.2), (-.2, 2.6), (-1.15, 2.0), (-1.5, .9), (-1.4, -.3), (-1.0, -1.3)], .12)
    pen([(.3, 1.2), (-.4, 1.15), (-.95, .4), (-.8, -.7), (-.2, -1.45), (.5, -1.15)], .10)
    x0, y0 = n - w, int(round(top * n))
    im[y0:y0 + h, x0:] = np.asarray(skin.resize((w, h), Image.BOX), float)
    sh[y0:y0 + h, x0:] = np.asarray(dark.resize((w, h), Image.BOX), float)


def texels(sculpt):
    """The head's point under every texel of the face's part of `skora`; outside it the nearest."""
    a = (np.arange(SKIN) + .5) / SKIN
    u = np.interp(a, ACROSS[1], ACROSS[0])
    v = np.interp(-a, -np.array(UPWARD[1]), UPWARD[0])
    q = np.stack([c.ravel() for c in np.meshgrid(u, v)], 1)
    return sculpt.at(q).reshape(SKIN, SKIN, 3)


def draw_inner(im, sh, pal):
    for name, colour in INNER.items():
        x, y = (int(v * SKIN) for v in Atlas.inner(name))
        im[y - 24:y + 24, x - 24:x + 24], sh[y - 24:y + 24, x - 24:x + 24] = rgb(colour or pal[name]), 128


def skin_picture(sculpt, card, hairline):
    """(colour, shadow map) of `skora`, uint8. `hairline(points)` gives (share of hair, its colour) per texel."""
    g, pal = card['glowa'], card['paleta']
    place = lambda view: (lambda p: Atlas.face(view(p)))
    cv = Canvas(SKIN, place(sculpt.front), {sg: place(v) for sg, v in sculpt.side.items()}, rgb(pal['skin']))
    cv.mouth = g['usta']['y'], g['usta']['pol_szerokosci']
    tones(cv, pal)
    plates(cv)
    nose_and_mouth(cv, pal, lambda c: faces.lip_line(c, .34))
    round_eyes(cv, g, pal, faces.lids)
    brows(cv, g, pal)
    lines_of_age(cv, pal)
    throat(cv, pal)
    im, sh = cv.out()
    x = texels(sculpt)
    sh = under_jaw(sh, x)
    draw_ear(im, sh, g, pal)
    k = BAKED * (1 - sh.clip(0, 128) / 128)[..., None]
    im = im * (1 - k) + im * np.array(rgb(pal['skora_cien'])) / np.array(rgb(pal['skin'])) * k
    share, colour = hairline(x.reshape(-1, 3))
    share = share.reshape(SKIN, SKIN, 1)
    share[:, int(ACROSS[1][-1] * SKIN):] = 0
    im = im * (1 - share) + colour.reshape(SKIN, SKIN, 3) * share
    draw_inner(im, sh, pal)
    return im.round().clip(0, 255).astype(np.uint8), sh.round().clip(0, 255).astype(np.uint8)


# --- the details
def draw_eye(d, g, pal, n):
    k, r = n / EYE_CM, g['oko']['promien_teczowki']
    x, y = g['oko']['patrzy']
    at = lambda q, dx=0., dy=0.: [((EYE_CM / 2 + x + dx - q) * k), ((EYE_CM / 2 - y - dy - q) * k), ((EYE_CM / 2 + x + dx + q) * k), ((EYE_CM / 2 - y - dy + q) * k)]
    d.rectangle([0, 0, n, n], fill=rgb(pal['bialko']))
    d.rectangle([0, 0, n, (EYE_CM / 2 - .15) * k], fill=(146, 128, 130))
    d.ellipse(at(r), fill=(34, 24, 26))
    d.ellipse(at(r * .86), fill=rgb(pal['eye']))
    d.pieslice(at(r * .86), 180, 360, fill=(58, 40, 36))
    d.chord(at(r * .8), 35, 145, fill=(150, 116, 80))
    d.ellipse(at(r * .42), fill=(18, 14, 18))
    d.ellipse(at(.13, .21, .10), fill=(250, 250, 245))


def draw_module(d, g, pal, n):
    """The module's face: lines of its panels, the screws, wear, the diode (the rings themselves are geometry)."""
    m = g['modul']
    k = n / 2 / (m['promien'] * 1.05)
    c = n + n / 2
    ring = lambda r, **a: d.ellipse([c - r * k, n / 2 - r * k, c + r * k, n / 2 + r * k], **a)
    edge = rgb('#5d574c')
    d.rectangle([n, 0, 2 * n, n], fill=rgb(pal['obudowa']))
    ring(m['promien'], fill=rgb(pal['obudowa']), outline=edge, width=int(.10 * k))
    ring(2.78, outline=rgb('#a39c8b'), width=int(.10 * k))
    radii = {r['kolor']: r['profil'][0][0] for r in m['pierscienie'][:4]}
    ring(radii['ciemny'], fill=rgb(pal['ciemny']))
    ring(radii['obudowa_2'], fill=rgb(pal['obudowa_2']), outline=edge, width=int(.07 * k))
    ring(1.42, outline=rgb('#979080'), width=int(.08 * k))
    ring(radii['miedz'], fill=rgb(pal['miedz']), outline=rgb('#6d3a1c'), width=int(.08 * k))
    ring(.64, fill=rgb('#241f28'))
    ring(.40, outline=rgb('#3f7f7c'), width=int(.10 * k))
    ring(.27, fill=rgb(pal['dioda']))
    screws = m['sruby']
    for i in range(screws['ile']):
        t = np.radians(screws['pierwsza_deg'] + screws['co_deg'] * i)
        for r, fill in ((screws['promien'] + .04, '#1f1d27'), (screws['promien'], '#a49c8a')):
            x, y = c + screws['odleglosc_od_osi'] * k * np.cos(t), n / 2 - screws['odleglosc_od_osi'] * k * np.sin(t)
            d.ellipse([x - r * k, y - r * k, x + r * k, y + r * k], fill=rgb(fill))
    for a in (62, 188, 304):  # seams of the shell's three segments
        t = np.radians(a)
        d.line([(c + r * k * np.cos(t), n / 2 - r * k * np.sin(t)) for r in (2.3, 3.0)], fill=edge, width=int(.08 * k))


def draw_plates(d, pal, n):
    h = n // 2
    for i, name in enumerate(('obudowa', 'obudowa_2')):
        x, y, edge = i * h, n, rgb('#5d574c')
        d.rectangle([x, y, x + h, y + h], fill=rgb(pal[name]))
        d.rectangle([x + .1 * h, y + .1 * h, x + .9 * h, y + .9 * h], outline=edge, width=max(1, h // 40))
        d.line([(x + .1 * h, y + .36 * h), (x + .62 * h, y + .36 * h), (x + .74 * h, y + .1 * h)], fill=edge, width=max(1, h // 40))
        for sx, sy in ((.2, .8), (.8, .8)):
            d.ellipse([x + (sx - .05) * h, y + (sy - .05) * h, x + (sx + .05) * h, y + (sy + .05) * h], fill=rgb('#2b2a33'))
    c, r = 2.5 * h, h / 2  # the port: copper, a dark hole, a pin
    d.rectangle([2 * h, n, 3 * h, n + h], fill=rgb(pal['miedz']))
    for q, fill in ((.66, '#6d3a1c'), (.60, pal['ciemny']), (.22, '#8f5a34')):
        d.ellipse([c - q * r, n + h / 2 - q * r, c + q * r, n + h / 2 + q * r], fill=rgb(fill))


def detail_picture(card):
    g, pal = card['glowa'], card['paleta']
    n = DETAIL * 2  # drawn at 1024 and halved
    im = Image.new('RGB', (n, n), rgb(pal['obudowa']))
    d = ImageDraw.Draw(im)
    draw_module(d, g, pal, n // 2)
    draw_eye(d, g, pal, n // 2)
    draw_plates(d, pal, n // 2)
    for i, name in enumerate(FLAT):
        d.rectangle([i * n // FIELDS, n * 7 // 8, (i + 1) * n // FIELDS, n], fill=rgb(MOUTH.get(name) or pal[name]))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.6)).resize((DETAIL, DETAIL), Image.BOX))
