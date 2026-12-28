"""Łączy parametry modyfikacji. Tu i tylko tu występuje nazwa poziomu; budowniczowie części dostają gotowe wartości.

Kolejność od najsłabszego: domyślne rodzaju, poziom, część z karty, wyjątek karty dla poziomu, ziarno egzemplarza.
W wartości części `"@nazwa_mm"` wskazuje parametr karty na tym poziomie (mm zamieniane na metry), `"gdy"` pomija część, gdy jest zerem.
"""
import copy
import hashlib
import json
import pathlib

TU = pathlib.Path(__file__).parent
ODZYSK, SERYJNY, SLUZBOWY, NA_MIARE = POZIOMY = ('odzysk', 'seryjny', 'sluzbowy', 'na-miare')
# Udział pełnej gęstości w kolejnych wersjach odległości (limity katalogu, rozdział 6).
GESTOSCI = (1., .45, .15, .05)

DOMYSLNE = {
    'kolnierz': {'szerokosc': .012, 'wystep': .004, 'styk': 'opaska', 'ile': 0, 'rola': 'rdzen', 'rola_styku': 'stal', 'blizna': 0},
    'skorupa': {'odsuniecie': .004, 'grubosc': .004, 'fasety': 14, 'rola': 'oslona', 'krzywizna': 0, 'brzeg_z_daleka': .006},
    'plyta': {'wysokosc': .004, 'faza': .002, 'rola': 'oslona', 'szczelina': 0},
    'kabel': {'przekroj': 'okragly', 'srednica': .008, 'boki': 6, 'rola': 'guma'},
    'oprawa': {'typ': 'sruba', 'rola': 'stal', 'srednica': .008},
    'staw': {},
    'plecak': {'waga': 'plecy', 'miekkosc': .8, 'zakres_wag': [-.36, .02], 'rola': 'oslona'},
}


def podpis(nazwa):
    """Nazwa poziomu dla ludzi, z numerem."""
    return '%d. %s' % (POZIOMY.index(nazwa) + 1, {ODZYSK: 'z odzysku', SERYJNY: 'seryjny', SLUZBOWY: 'służbowy', NA_MIARE: 'na miarę'}[nazwa])


def wczytaj(katalog, nazwa):
    return json.loads((TU / katalog / (nazwa + '.json')).read_text())


def naloz(a, b):
    """Słownik a z wartościami b na wierzchu, w głąb."""
    out = dict(a)
    for k, v in b.items():
        out[k] = naloz(out[k], v) if isinstance(v, dict) and isinstance(out.get(k), dict) else copy.deepcopy(v)
    return out


def ulamek(ziarno, *klucze):
    """Liczba 0-1 z ziarna egzemplarza i nazwy miejsca; nie zależy od kolejności pytań."""
    h = hashlib.sha256('|'.join(map(str, (ziarno, *klucze))).encode()).digest()
    return int.from_bytes(h[:6], 'big') / 2 ** 48


def _wartosc(v, par):
    if isinstance(v, str) and v.startswith('@'):
        w = par[v[1:]]
        return w * 1e-3 if v.endswith('_mm') else w
    if isinstance(v, dict):
        return {k: _wartosc(x, par) for k, x in v.items()}
    if isinstance(v, list):
        return [_wartosc(x, par) for x in v]
    return v


def polacz(karta, poziom, wyjatki, ziarno=0):
    """`poziom` i `wyjatki` to już słowniki, więc sztuczny poziom z wymieszanych wartości działa tak samo jak prawdziwy."""
    par = wyjatki['parametry']
    czesci = []
    inne = wyjatki.get('czesci', {})
    lista = karta['czesci'] + wyjatki.get('dodatkowe', [])
    for c in sorted(lista, key=lambda c: c['kolej']):
        w = inne.get(c['id'], {})
        if w is None:
            continue
        r = c['rodzaj']
        p = naloz(naloz(naloz(DOMYSLNE[r], poziom.get('domyslne', {}).get(r, {})), c), w)
        p = _wartosc(p, par)
        if 'gdy' in p and not p['gdy']:
            continue
        for k, (a, b) in sorted(p.pop('rozrzut', {}).items()):
            p[k] = p.get(k, 0.) + a + (b - a) * ulamek(ziarno, karta['id'], c['id'], k)
        czesci.append(p)
    palety = poziom['palety']
    return dict(id=karta['id'], gniazdo=karta['gniazdo'], strona=karta.get('strona', 'L'), czesci=czesci, paleta=palety[int(ulamek(ziarno, karta['id'], 'paleta') * len(palety)) if ziarno else 0], ubranie=naloz(karta.get('ubranie', {}), wyjatki.get('ubranie', {})))


def parametry(id_karty, nazwa, ziarno=0):
    karta = wczytaj('karty', id_karty)
    return polacz(karta, wczytaj('poziomy', nazwa), karta['poziomy'][nazwa], ziarno)


def wymieszany(id_karty, przesuniecie=0):
    """Sztuczny piąty poziom: każda wartość z innego poziomu, na zmianę. Skład (które części są i na czym wiszą) idzie w całości z jednego,
    bo część bez nośnika nie jest wartością do wymieszania, tylko błędem, który `zbuduj` odrzuca."""
    karta, zr = wczytaj('karty', id_karty), [wczytaj('poziomy', n) for n in POZIOMY]
    licz = [przesuniecie]

    def mieszaj(xs):
        out = {}
        for k in sorted({k for x in xs for k in x}):
            maja = [x[k] for x in xs if x.get(k) is not None]
            if not maja:
                continue
            if all(isinstance(m, dict) for m in maja):
                out[k] = mieszaj(maja)
            else:
                out[k] = maja[licz[0] % len(maja)]
                licz[0] += 1
        return out
    wyj = [karta['poziomy'][n] for n in POZIOMY]
    out, sklad = mieszaj(wyj), wyj[przesuniecie % len(wyj)]
    out['dodatkowe'] = sklad.get('dodatkowe', [])
    czesci = out.setdefault('czesci', {})
    for k in set(czesci) | set(sklad.get('czesci', {})):
        c = sklad.get('czesci', {}).get(k, {})
        czesci[k] = None if c is None else {**{x: y for x, y in czesci.get(k, {}).items() if x != 'na'}, **({'na': c['na']} if 'na' in c else {})}
    return polacz(karta, mieszaj(zr), out)


def rzecz(id_karty, wariant, paleta=0):
    """Zwykła rzecz noszona: bez poziomów i bez losowania, za to w wariantach wielkości; `paleta`: numer koloru z karty."""
    karta = wczytaj('karty', id_karty)
    p = polacz(karta, {'palety': karta['palety']}, karta['warianty'][wariant])
    return dict(p, paleta=karta['palety'][paleta % len(karta['palety'])])
