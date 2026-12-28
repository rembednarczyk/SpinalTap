"""Zakłada zbudowaną modyfikację na osobę: tnie skórę, nogawkę i włosy w miejscach z karty, dokłada siatkę i zapisuje plik."""
import io

import numpy as np

import staw
from atlas import Atlas
from bryly import unit

A = np.asarray


def hexy(c):
    return '#%02x%02x%02x' % tuple(int(np.clip(round(v), 0, 255)) for v in c)


def kolory_osoby(osoba):
    """Odcień skóry łydki albo szyi i włosów tej osoby z jej tekstur: wiersz atlasu dla ról `skora`, `styk-skory`, `wlosy`."""
    def sredni(q, on):
        _, im = osoba.obraz(q['imat'])
        a = np.asarray(im)
        u = q['U'][np.unique(q['T'][on])] % 1
        c = a[(u[:, 1] * a.shape[0]).astype(int) % a.shape[0], (u[:, 0] * a.shape[1]).astype(int) % a.shape[1]]
        return np.median(c[c[:, 3] > 200][:, :3], 0)
    cialo = next(q for q in osoba.prym if 'Body_00_SKIN' in q['mat'])
    sr = cialo['P'][cialo['T']].mean(1)
    udo = osoba.poz['J_Bip_L_LowerLeg'][1]
    s = sredni(cialo, np.abs(sr[:, 1] - udo - .10) < .06)
    w = sredni(next(q for q in osoba.prym if '_HAIR' in q['mat']), slice(None))
    return {'skora': hexy(s), 'styk-skory': hexy(s * [.90, .69, .65]), 'wlosy': hexy(w)}


def wlosy(osoba, kolor):
    """Przemalowuje włosy na `kolor` z zachowaniem pasm (gra robi to samo swoim odcieniem)."""
    for q in osoba.prym:
        if '_HAIR' in q['mat']:
            i, im = osoba.obraz(q['imat'])
            a = np.asarray(im).astype(float)
            l = a[..., :3].mean(-1, keepdims=True)
            a[..., :3] = (l / np.median(l[a[..., 3:] > 200]) * np.array(kolor)).clip(0, 255)
            from PIL import Image
            osoba.ustaw_obraz(i, Image.fromarray(a.round().astype(np.uint8)))
            return


def png(im):
    b = io.BytesIO()
    im.save(b, 'PNG', optimize=True)
    return b.getvalue()


def mankiet(osoba, G, u, wys):
    """Podwinięty brzeg nogawki: pierścień z materiału spodni, 3 mm grubszy od nogawki, zamyka jej przecięcie od dołu."""
    q = next((x for x in osoba.prym if 'Bottoms' in x['mat']), None)
    if q is None:
        return
    p = q['P'][q['T']].mean(1)
    on = (p[:, 0] * G.znak > 0) & (np.abs(p[:, 1] - G.osiowy(u)[1]) < .03)
    if not on.any():
        return
    kat, d = np.arange(0, 360, 22.5), wys / G.dl
    r, sk = np.maximum(G.r(u - .004, kat, 'ubranie'), G.r(u, kat) + .002), G.r(u, kat)
    prof = [(u - d, r - .001), (u - d * .8, r + .004), (u - d * .1, r + .004), (u, np.maximum(r - .004, sk + .0005)), (u - d, np.maximum(r - .006, sk))]
    v = np.stack([G.punkt(a, kat, b) for a, b in prof], 1)
    n, k = v.shape[:2]
    osr = G.osiowy(u - d / 2)
    t = A([(i * k + j, i * k + (j + 1) % k, (i + 1) % n * k + (j + 1) % k, (i + 1) % n * k + j) for i in range(n) for j in range(k)])
    t = np.concatenate([t[:, [0, 1, 2]], t[:, [0, 2, 3]]])
    P = v.reshape(-1, 3)
    # Środek przekroju rozstrzyga, w którą stronę patrzy ściana.
    sr = np.repeat(v.mean(1), k, 0)
    nn = unit(P - sr)
    x = P[t]
    zle = np.einsum('nc,nc->n', np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), nn[t].mean(1)) < 0
    t[zle] = t[zle][:, ::-1]
    i = np.unique(q['T'][on])
    j = i[np.argmin(((q['P'][i][None] - osr) ** 2).sum(-1).ravel())]
    kosc = osoba.kosci(q['skora']).index(G.kosc)
    dolny = len(q['P'])
    for pole, w in dict(P=P, N=nn, U=np.tile(q['U'][j], (len(P), 1)), J=np.tile([kosc, 0, 0, 0], (len(P), 1)), W=np.tile([1, 0, 0, 0], (len(P), 1))).items():
        q[pole] = np.concatenate([q[pole], w.astype(q[pole].dtype)])
    q['T'], q['zmiana'] = np.concatenate([q['T'], t + dolny]), True


def zaloz(osoba, m, ciecia, G, ubranie, atlas_png):
    """`ciecia` z budowy; `ubranie` z karty. Osoba jest zmieniana w miejscu."""
    if any(c['co'] == 'lokiec' for c in ciecia):
        staw.zaloz(osoba, G, ciecia)
    for c in ciecia:
        if c['co'] == 'lokiec':
            continue
        if c['co'] == 'noga':
            po_stronie = lambda s: (s[:, 0] * G.znak > 0) & (s[:, 1] < G.kolano[1] + .06)
            pl = lambda u: [(-G.os, float(-G.os @ G.osiowy(u)))]
            osoba.tnij(lambda n: 'Body_00_SKIN' in n or 'Shoes' in n, pl(c['u']), po_stronie)
            u = ubranie['nogawka']
            spodnie = any('Bottoms' in q['mat'] and q['P'][np.unique(q['T'])][:, 1].min() < G.osiowy(u)[1] for q in osoba.prym)
            if spodnie:
                osoba.tnij(lambda n: 'Bottoms' in n, pl(u), po_stronie)
                mankiet(osoba, G, u, ubranie['podwiniecie_mm'] * 1e-3)
        else:
            osoba.tnij(lambda n: '_HAIR' in n, c['plaszczyzny'])
    osoba.dodaj(m, atlas_png)


def atlas_dla(osoby):
    """Atlas z wierszem na każdą osobę: `osoby` {nazwa: Osoba}."""
    return Atlas({n: kolory_osoby(o) for n, o in osoby.items()})
