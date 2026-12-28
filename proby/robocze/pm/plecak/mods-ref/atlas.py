"""Atlas 512 x 512 plecaka: sześć pasów po 80 px, pas na kolor, w każdym ten sam układ. Kolor zmienia się więc samym przesunięciem v o 80 px.

Plecionka jest okresowa (20 px), dlatego płat dowolnej wielkości mieści się w małym panelu: każda ściana dostaje UV przesunięte o całe okresy.
"""
import json
import pathlib

import numpy as np
from PIL import Image

BOK, PAS, G = 512, 80, 4  # G: ile razy drobniej się rysuje
TU = pathlib.Path(__file__).parent
OKRES = .0198  # m: pasek 14 mm pod kątem 45 stopni powtarza się co 14 * pierwiastek z 2
# nazwa: (x, y w pasie, szerokość, wysokość) w pikselach
PANELE = {
    'plecionka': (0, 0, 72, 80), 'plecionka-dal': (72, 0, 56, 80), 'plecionka-mala': (128, 0, 56, 80), 'worek': (184, 0, 128, 80), 'kieszen': (312, 0, 64, 64),
    'pasek': (376, 0, 80, 16), 'lamowka': (376, 16, 80, 12), 'naszywka': (460, 0, 48, 40), 'szelka': (376, 28, 80, 12),
}
WLASNE = ('skora', 'styk-skory', 'wlosy')
ROLE = {'sr-plecionka': (376, 42, 22), 'sr-worek': (398, 42, 22), 'sr-kieszen': (420, 42, 18), 'sr-pasek': (438, 42, 18), 'sr-lamowka': (456, 42, 16), 'sr-szelka': (472, 42, 18), 'metal': (490, 42, 11), 'metal-ciemny': (501, 42, 11),
        'tyl': (376, 64, 22), 'sznurek': (398, 64, 16), 'brzeg': (414, 64, 16), 'spod': (430, 64, 16), 'czern': (446, 64, 16), 'worek-cien': (462, 64, 16), 'kieszen-bok': (478, 64, 16), 'koncowka': (494, 64, 16), 'rdzen': (312, 64, 32), 'metal-maly': (344, 64, 16), 'oslona': (360, 64, 16)}


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def odcienie(c):
    """Tony jednego koloru skóry; `c` to kolor bazowy, taki jak dziś widać go w grze."""
    c = rgb(c)
    zimny = np.array([.96, .97, 1.05])
    ku = lambda k, z, ile: c * k * (1 - ile) + np.array(z) * ile
    return dict(pas_a=c * 1.07, pas_b=c * .92, blik=ku(1.22, (255, 246, 230), .06), szpara=c * .40 * zimny, worek=c * .90, przetarcie=ku(1.06, (235, 225, 205), .10), fald=c * .68 * zimny, kieszen=c * .92,
                lamowka=ku(1.12, (238, 226, 200), .34), pasek=c * .58 * zimny, pasek_brzeg=c * .45 * zimny, nic=ku(1.05, (240, 228, 200), .45), tyl=c * .72, spod=c * .66, sznurek=ku(.95, (214, 198, 164), .50), cien=c * .62 * zimny)


def siatka(w, h):
    return np.meshgrid((np.arange(w * G) + .5) / G, (np.arange(h * G) + .5) / G)


def mniej(a):
    h, w = a.shape[:2]
    return a.reshape(h // G, G, w // G, G, 3).mean((1, 3))


def schodek(x, a, b):
    return np.clip((x - a) / (b - a), 0, 1)


def mix(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]


def plecionka(o, w, h, okres, spokoj=0.):
    """Ukośne paski na zmianę nad i pod: w parzystym polu widać pasek w jedną stronę, w nieparzystym w drugą."""
    x, y = siatka(w, h)
    a, b = (x + y) / okres, (x - y) / okres
    par = (np.floor(a) + np.floor(b)) % 2 < 1
    fa, fb = a % 1, b % 1
    wzdluz, wpoprzek = np.where(par, fa, fb), np.where(par, fb, fa)
    d, e = np.abs(wpoprzek - .5) * 2, np.abs(wzdluz - .5) * 2
    out = np.where(par[..., None], o['pas_a'], o['pas_b'])
    out = mix(out, o['blik'], (d < .30) * (e < .62) * .55 * np.where(par, 1, .45))
    out = mix(out, o['szpara'], schodek(e, .80, 1.) * .50)       # pasek chowa się pod sąsiada
    out = mix(out, o['szpara'], schodek(d, .80, .90) * .95)      # szczelina między paskami
    sr = out.mean((0, 1))
    return mniej(out * (1 - spokoj) + sr * spokoj), sr


def worek(o, w, h, faldy):
    """Pół obwodu: u to miejsce od środka tyłu (0) do przedniej krawędzi (1), v od góry w dół. Cienie leżą w dolinach fałd bryły."""
    x, y = siatka(w, h)
    u, v = x / w, y / h
    out = np.broadcast_to(o['worek'], (*x.shape, 3)).copy()
    for q in faldy:
        s = .020 * (1 - .75 * v) + .003
        out = mix(out, o['fald'], np.clip(1.4 - np.abs(u - q) / s, 0, 1) * np.clip(1.25 - 1.2 * v, 0, 1) * .42)
        out = mix(out, o['przetarcie'], np.clip(1.3 - np.abs(u - q - .062) / (s * .55), 0, 1) * np.clip(1.0 - 1.45 * v, 0, 1) * .40)
    out = mix(out, o['przetarcie'], np.clip(1.4 - np.abs(v - .915) / .022, 0, 1) * .55)
    out = mix(out, o['przetarcie'], np.clip(1.2 - np.abs(u - .72) / .016, 0, 1) * schodek(v, .30, .6) * .40)
    out = mix(out, o['fald'], schodek(v, .95, 1.) * .5)
    out = mix(out, o['nic'], (np.abs(v - .865) < .011) * ((x % 6) < 3.8) * .9)
    return mniej(out)


def kieszen(o, w, h):
    x, y = siatka(w, h)
    r = np.minimum(np.minimum(x, w - x), h - y)
    out = np.broadcast_to(o['kieszen'], (*x.shape, 3)).copy()
    out = mix(out, o['przetarcie'], np.clip(1.4 - np.abs(r - 5.5) / 1.6, 0, 1) * .55)
    out = mix(out, o['fald'], schodek(3.5, 0, 3.5) * schodek(-r, -3., 0) * .6)
    wzdluz = np.where(h - y <= np.minimum(x, w - x), x, y)
    out = mix(out, o['nic'], (np.abs(r - 10) < .8) * ((wzdluz % 6) < 3.8) * .9)
    out = mix(out, o['fald'], np.clip(1.2 - y / (h * .55), 0, 1) * .45)  # cień pod klapką
    return mniej(out)


def pasek(o, w, h, tlo='pasek', jasny=.55):
    """Pas z szwem po obu brzegach; u wzdłuż (jeden panel to 80 mm), v w poprzek."""
    x, y = siatka(w, h)
    r = np.minimum(y, h - y)
    out = np.broadcast_to(o[tlo], (*x.shape, 3)).copy()
    out = mix(out, o['pasek_brzeg'], schodek(-r, -1.6, -.4) * .8)
    out = mix(out, o['worek'], np.clip(1 - np.abs(y - h / 2) / (h * .3), 0, 1) * .16)
    return mniej(mix(out, o['nic'], (np.abs(r - 3.) < .6) * ((x % 8) < 5) * jasny))


def lamowka(o, w, h):
    x, y = siatka(w, h)
    out = np.broadcast_to(o['lamowka'], (*x.shape, 3)).copy()
    out = mix(out, o['worek'], schodek(-np.minimum(y, h - y), -2., 0) * .55)
    return mniej(mix(out, o['szpara'], (np.abs(y - h * .5) < .9) * ((x % 8) < 4.6) * .75))


def naszywka(o, w, h):
    """Prostokąt przeszyty dookoła i w X."""
    x, y = siatka(w, h)
    r = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y))
    out = np.broadcast_to(o['pasek'] * 1.12, (*x.shape, 3)).copy()
    out = mix(out, o['pasek_brzeg'], schodek(-r, -2.2, -.6) * .8)
    kr = (np.abs(r - 5) < .9) & (((x + y) % 7) < 4.8)
    t = (x - 5) / (w - 10)
    for z in (t, 1 - t):
        kr |= (np.abs(y - 5 - z * (h - 10)) < 1.15) & (r > 5) & ((x % 6) < 4.2)
    return mniej(mix(out, o['nic'], kr * .95))


class Atlas:
    def __init__(self, osoby=None):
        d = json.loads((TU / 'palety.json').read_text())
        self.kolory, self.osoby, self.faldy = d['kolory'], osoby or {}, d['faldy']
        self.wlasne = d.get('wlasne', {})  # tony, które kolor ma inne niż z przepisu
        self.nr = {n: i for i, n in enumerate(self.kolory)}

    def probka(self, rola, paleta):
        x, y, a = ROLE[rola]
        return (x + a / 2) / BOK, (self.nr[paleta[0]] * PAS + y + min(a, PAS - y) / 2) / BOK

    def uv(self, nazwa, paleta, u, v, zapas=1.):
        """UV w panelu; u, v od 0 do 1 od lewego górnego rogu."""
        x, y, w, h = PANELE[nazwa]
        return np.stack([x + zapas + np.asarray(u, float) * (w - 2 * zapas), self.nr[paleta[0]] * PAS + y + zapas + np.asarray(v, float) * (h - 2 * zapas)], -1) / BOK

    def splot(self, paleta, st, dal=False, mala=False):
        """UV ściany plecionki: `st` (rogi, 2) w metrach na płacie; całe okresy w bok i w pion, żeby ściana leżała w panelu."""
        x, y, w, h = PANELE['plecionka-dal' if dal else 'plecionka-mala' if mala else 'plecionka']
        o = 10. if dal else 20.
        q = np.asarray(st, float) / OKRES * o
        z = 3.
        q = q - np.floor((q.min(0) - z) / o) * o
        if (q.max(0) > (w - 1, h - 1)).any():
            raise ValueError('ściana plecionki za duża: %s' % (q.max(0) - q.min(0)))
        return (q + [x, self.nr[paleta[0]] * PAS + y]) / BOK

    def obraz(self):
        im = np.zeros((BOK, BOK, 3)) + 70
        for n, i in self.nr.items():
            o = {**odcienie(self.kolory[n]), **{k: rgb(v) for k, v in self.wlasne.get(n, {}).items()}}
            p = np.zeros((PAS, BOK, 3)) + o['worek']

            def klej(nazwa, a):
                x, y, w, h = PANELE[nazwa]
                p[y:y + h, x:x + w] = a
            a, sr = plecionka(o, 72, 80, 20., .28)
            klej('plecionka', a)
            klej('plecionka-dal', plecionka(o, 56, 80, 10., .80)[0])
            klej('plecionka-mala', plecionka(o, 56, 80, 20., .52)[0])  # klapki kieszeni: z daleka dawały cętki
            klej('worek', worek(o, 128, 80, self.faldy))
            klej('kieszen', kieszen(o, 64, 64))
            klej('pasek', pasek(o, 80, 16))
            klej('szelka', pasek(o, 80, 12, 'cien', .4))
            klej('lamowka', lamowka(o, 80, 12))
            klej('naszywka', naszywka(o, 48, 40))
            metal = rgb('#b08f55')
            kol = {'sr-plecionka': sr, 'sr-worek': o['worek'], 'sr-kieszen': o['kieszen'], 'sr-pasek': o['pasek'], 'sr-lamowka': o['lamowka'], 'sr-szelka': o['cien'], 'metal': metal, 'metal-ciemny': metal * .55, 'metal-maly': metal * .62 + o['pasek'] * .38, 'tyl': o['tyl'], 'sznurek': o['sznurek'],
                   'brzeg': o['pasek_brzeg'], 'spod': o['spod'], 'czern': rgb('#14131a'), 'worek-cien': o['cien'], 'kieszen-bok': o['kieszen'] * .86, 'koncowka': o['pasek'], 'rdzen': o['cien'], 'oslona': rgb(self.kolory[n])}
            for r, (x, y, a) in ROLE.items():
                p[y:y + a, x:x + a] = kol[r]
            im[i * PAS:(i + 1) * PAS] = p
        im[6 * PAS:] = im[6 * PAS - 1:6 * PAS]
        return Image.fromarray(im.clip(0, 255).round().astype(np.uint8))
