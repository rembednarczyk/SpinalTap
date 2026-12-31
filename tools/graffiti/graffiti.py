#!/usr/bin/env python3
"""Wzornik graffiti Lublina 2077 (ADR-0143 P3i): rysuje wzory z ziarna i układa je w jeden atlas.

  python3 tools/graffiti/graffiti.py              atlas, atlas telefonu i tabele TypeScript
  python3 tools/graffiti/graffiti.py --arkusz A.png [wzór ...]   każdy wzór duży na tynku, w trzech wiekach
  python3 tools/graffiti/graffiti.py --proba      próba własna: dwa razy ten sam wzór, bajt w bajt

Potrzebuje numpy, PIL, scipy i shapely. Ten sam zestaw wersji daje ten sam plik co do bajtu.
"""

import argparse
import hashlib
import re
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from farba import *

import duze, murale, szablony, tagi, wrzuty

REPO = Path(__file__).resolve().parents[2]
TEKSTURY = REPO / "packages/app/public/textures"
SZER, MARGINES = 2048, 10
# Kolejność jest numerem wzoru w kaflach mapy: nowy wzór tylko na koniec.
# nazwa: (rodzaj, szerokość w atlasie, szerokość na ścianie od i do w metrach)
SPIS = {
    "remur": ("piece", 832, 4.6, 6.2), "nana": ("piece", 832, 3.8, 6.0), "akira": ("piece", 768, 3.8, 5.8),
    "mzyk": ("piece", 672, 3.6, 5.0), "kabel": ("piece", 768, 4.4, 6.0), "zgrzyt": ("wild", 832, 4.8, 6.6),
    "kleks": ("throwup", 480, 2.2, 3.6), "bzik": ("throwup", 448, 2.0, 3.2), "pyk": ("throwup", 432, 1.8, 2.8), "mgla": ("throwup", 480, 2.2, 3.6), "neko": ("throwup", 384, 1.6, 2.6),
    "gzyms": ("roller", 640, 4.5, 11.5), "jutro": ("roller", 768, 5.0, 12.0),
    "tag-remur": ("tag", 416, 1.3, 2.0), "tag-nana": ("tag", 384, 1.2, 1.8), "tag-akira": ("tag", 352, 1.1, 1.6), "tag-mzyk": ("tag", 352, 0.9, 1.5), "tag-kleks": ("tag", 352, 0.9, 1.5),
    "hebi": ("hebi", 384, 1.2, 2.0), "tag-ameonna": ("tag", 320, 0.9, 1.4), "tag-oko": ("tag", 320, 0.8, 1.4),
    "koziolek": ("stencil", 320, 0.7, 1.2), "porty": ("stencil", 304, 0.7, 1.1), "cebularz": ("stencil", 304, 0.7, 1.1), "kod": ("stencil", 304, 0.7, 1.1), "hebi-szablon": ("hebi", 288, 0.8, 1.3),
    "plakat-oko": ("poster", 304, 0.7, 0.9), "plakat-deszcz": ("poster", 304, 0.7, 0.9), "vlepki": ("poster", 384, 0.8, 1.1),
    "zamal-nie": ("buff", 512, 2.4, 3.6), "zamal": ("buff", 512, 2.4, 3.6),
    "karp": ("mural", 832, 6.0, 9.5), "zuraw": ("mural", 832, 6.0, 12.5),
    "zamal-bylo": ("buff", 448, 2.2, 3.2), "zamal-walek": ("buff", 416, 2.4, 3.8), "zamal-neko": ("buff", 384, 1.9, 2.8),
}
WZORY = {**duze.WZORY, **wrzuty.WZORY, **tagi.WZORY, **szablony.WZORY, **murale.WZORY}


def rysuj(nazwa):
    """Wzór w wielkości atlasu, przycięty do farby: RGBA 0..255, barwa nieprzemnożona."""
    o = WZORY[nazwa]().oddaj()
    a = o[..., 3]
    ys, xs = np.nonzero(a > 0.02)
    o = o[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    w = SPIS[nazwa][1]
    h = round(o.shape[0] * w / o.shape[1])
    p = np.dstack([o[..., :3] * o[..., 3:], o[..., 3]]).astype(np.float32)
    p = np.dstack([np.asarray(Image.fromarray(p[..., k]).resize((w, h), Image.BOX if w < p.shape[1] / 2 else Image.HAMMING)) for k in range(4)])
    a = p[..., 3:]
    return np.clip(np.where(a > 1e-3, np.concatenate([p[..., :3] / np.maximum(a, 1e-3), a], 2), 0) * 255 + 0.5, 0, 255).astype(np.uint8)


def poukladaj(obrazy):
    """Każdy wzór w najniższe wolne miejsce; z 400 kolejności najciaśniejsza. Zwraca miejsca i wysokość (wielokrotność 128)."""
    nazwy = sorted(obrazy, key=lambda n: (-obrazy[n].shape[0], n))
    los, najlepsze = np.random.default_rng(1), None
    for proba_ in range(400):
        waga = {n: obrazy[n].shape[0] * (1 + 0.6 * los.random() * (proba_ > 0)) for n in nazwy}
        miejsca, dol = {}, np.full(SZER // 8, MARGINES)
        for n in sorted(nazwy, key=lambda n: -waga[n]):
            h, w = obrazy[n].shape[:2]
            k = -(-(w + MARGINES) // 8)
            y, x = min((int(dol[x : x + k].max()), x) for x in range(1, SZER // 8 - k + 1))
            dol[x : x + k] = y + h + MARGINES
            miejsca[n] = (x * 8, y, w, h)
        if najlepsze is None or dol.max() < najlepsze[1]:
            najlepsze = (miejsca, int(dol.max()))
    return najlepsze[0], -(-najlepsze[1] // 128) * 128


def rozlej(im):
    """Pod przezroczystym tłem barwa najbliższej farby, żeby mipmapy nie ciemniały na brzegach."""
    i = nd.distance_transform_edt(im[..., 3] < 40, return_distances=False, return_indices=True)
    out = im.copy()
    out[..., :3] = im[..., :3][i[0], i[1]]
    return out


def jasnosc(im):
    """Średnia jasność farby, liniowo 0..1: od niej zależy, na jakim tynku ją widać."""
    a = im[..., 3].astype(np.float32)
    return round(float(((im[..., :3] / 255.0) ** 2.2 @ np.array([0.2126, 0.7152, 0.0722]) * a).sum() / a.sum()), 2)


def tabele(miejsca, wys, jasne):
    rdzen = ["export const GRAFFITI_TABLE: readonly GraffitiDesign[] = ["]
    silnik = ["/** Written by `tools/graffiti/graffiti.py`; do not edit. Where each design is in the atlas (texels: left, top, width, height), in the order of `GRAFFITI_TABLE`; `left` is the least of theirs, which the shader tells paint by. */",
              f"export const GRAFFITI_ATLAS = {{ width: {SZER}, height: {wys}, left: {min(m[0] for m in miejsca.values())} }} as const;", "", "export const GRAFFITI_RECTS: readonly (readonly [number, number, number, number])[] = ["]
    for n, (rodz, _, od, do) in SPIS.items():
        x, y, w, h = miejsca[n]
        rdzen.append(f'  {{ name: "{n}", kind: "{rodz}", aspect: {round(w / h, 4)}, from: {od}, to: {do}, light: {jasne[n]} }},')
        silnik.append(f"  [{x}, {y}, {w}, {h}],")
    # W pliku z układem wariantu, bo narzędzia mapy czytają go przez node, a rdzeń nie importuje z rozszerzeniem.
    uklad = REPO / "packages/core/src/world/decals.ts"
    uklad.write_text(re.sub(r"export const GRAFFITI_TABLE.*?\n\];\n", lambda _: "\n".join(rdzen + ["];", ""]), uklad.read_text(), count=1, flags=re.S))
    (REPO / "packages/engine/src/renderer/mapcity/graffiti-atlas.generated.ts").write_text("\n".join(silnik + ["];", ""]))


def atlas(procesy):
    with ProcessPoolExecutor(procesy) as p:
        obrazy = dict(zip(SPIS, p.map(rysuj, SPIS)))
    miejsca, wys = poukladaj(obrazy)
    pole = np.zeros((wys, SZER, 4), np.uint8)
    for n, (x, y, w, h) in miejsca.items():
        pole[y : y + h, x : x + w] = obrazy[n]
    pole = rozlej(pole)
    maly = np.asarray(Image.fromarray(pole).reduce(2))
    for nazwa, im in (("graffiti.webp", pole), ("graffiti-low.webp", maly)):
        Image.fromarray(im).save(TEKSTURY / nazwa, quality=88, alpha_quality=80, method=6, exact=True)
        print(nazwa, im.shape[1], "x", im.shape[0], (TEKSTURY / nazwa).stat().st_size, "B")
    tabele(miejsca, wys, {n: jasnosc(im) for n, im in obrazy.items()})
    print(len(SPIS), "wzorów, zajęte", round(sum(w * h for _, _, w, h in miejsca.values()) / (wys * SZER), 3))


def tynk(h, w, ziarno, b="#77695f"):
    return (barwa(b) * (1 + 0.16 * (szum((h, w), 90, ziarno, 4) - 0.5) + 0.1 * (szum((h, w), 2.5, ziarno + 1, 2) - 0.5))[..., None]).astype(np.float32)


def vnoise(x, y):
    """Szum shadera gry (`toon-shader.ts`), ta sama siatka i wygładzenie."""
    los = lambda a, b: (np.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1
    i, j = np.floor(x), np.floor(y)
    f, g = x - i, y - j
    f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
    return (los(i, j) * (1 - f) + los(i + 1, j) * f) * (1 - g) + (los(i, j + 1) * (1 - f) + los(i + 1, j + 1) * f) * g


PLATY = ((0.3, 0.05), (0.7, 0.24))
UBYTEK = (0.235, 0.115)


def platy(h, w, wiek, x0=0, y0=0):
    """Gdzie farba odpadła (1), jak w `wall-graffiti.ts`: płatki węższe niż pół kreski tagu."""
    y, x = np.mgrid[y0 : y0 + h, x0 : x0 + w].astype(np.float64) + 0.5
    n = sum(m * vnoise(x * k, y * k) for m, k in PLATY)
    return krok(0.0, 0.05, UBYTEK[0] + UBYTEK[1] * wiek - n) * (wiek > 0)


def postarz(o, wiek, ziarno):
    """Wiek 0..1 jak w materiale gry: farba głównie blednie, odpada drobnymi płatkami."""
    h, w = o.shape[:2]
    a = o[..., 3] * (1 - platy(h, w, wiek, ziarno * 97))
    szary = o[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)
    k = o[..., :3] * (1 - 0.42 * wiek) + (0.8 * szary[..., None] + 0.12) * 0.42 * wiek
    return np.dstack([k, a]).astype(np.float32)


def arkusz(plik, nazwy):
    rzedy = []
    for i, n in enumerate(nazwy or SPIS):
        o = rysuj(n).astype(np.float32) / 255
        komorki = []
        for wiek in (0, 0.5, 1):
            t = tynk(o.shape[0] + 30, o.shape[1] + 30, i)
            q = postarz(o, wiek, i)
            t[15:-15, 15:-15] = q[..., :3] * q[..., 3:] + t[15:-15, 15:-15] * (1 - q[..., 3:])
            komorki.append(t)
        rzedy.append(np.concatenate(komorki, 1))
    szer = max(r.shape[1] for r in rzedy)
    im = np.concatenate([np.pad(r, ((0, 0), (0, szer - r.shape[1]), (0, 0)), constant_values=0.2) for r in rzedy])
    Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(plik)


def proba():
    for n in ("tag-kleks", "neko"):
        a, b = (hashlib.sha256(rysuj(n).tobytes()).hexdigest() for _ in range(2))
        assert a == b, f"{n}: dwa różne obrazy"
        print(n, a[:16], "powtarzalny")
    assert len(SPIS) >= 28 and set(SPIS) == set(WZORY)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--arkusz", metavar="PLIK")
    p.add_argument("--proba", action="store_true")
    p.add_argument("--procesy", type=int, default=2)
    p.add_argument("wzory", nargs="*")
    a = p.parse_args()
    proba() if a.proba else arkusz(a.arkusz, a.wzory) if a.arkusz else atlas(a.procesy)
