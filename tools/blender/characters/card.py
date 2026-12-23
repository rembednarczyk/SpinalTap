"""Checks a character's card `chars/<id>/karta.json` (ADR-0132, E3): plain Python, no numpy and no Blender.

    python3 -I tools/blender/characters/card.py [chars/<id>/karta.json ...]     (default: every card)

Reports, one line each: a quote that is not word for word on its line of the `ink` file (with the line it moved to), a
missing field, a modification without a reason or a level 1-4, sections that are not 17 x 11, locks of hair that make
the scalloped cap of the trial, a cable too short for the head's turns or not as long as its own path, a port under
the collar, triangle shares over their limit. Exit 0 when all is well, 1 with findings.
"""
import glob
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import outline  # noqa: E402
import sketchhead  # noqa: E402

FIELDS = ('id', 'imie', 'rola', 'zawod', 'wiek', 'cytaty', 'modyfikacje', 'przeciwwskazania', 'postac', 'paleta', 'glowa')
LOCKS_DEG = 132.0  # the hair spans 66 degrees to each side of the parting plane
LOCK_RATIO = 3.0  # the widest lock against the narrowest: equal ones read as a scalloped cap
WIDE, NARROW = 14.0, 7.0  # degrees: classes of locks, neighbours differ
SPARE = 1.02  # the cable's length over the furthest its ends come apart
PATH_CM = 0.3  # the drawn cable against its declared length


def quotes(card, root=ROOT):
    out = []
    for q in card['cytaty']:
        where = f"cytat {q['plik']}:{q['linia']}"
        path = os.path.join(root, q['plik'])
        if not os.path.isfile(path):
            out.append(f'{where}: nie ma pliku')
            continue
        with open(path, encoding='utf-8') as fh:
            lines = [ln.strip() for ln in fh.read().split('\n')]
        n = q['linia']
        if 1 <= n <= len(lines) and lines[n - 1] == q['tekst']:
            continue
        moved = [i + 1 for i, ln in enumerate(lines) if ln == q['tekst']]
        out.append(f'{where}: ' + (f'tekst jest teraz w linii {moved[0]}, popraw `linia`' if moved else 'takiego tekstu nie ma w pliku'))
    return out


def person(card):
    out = [f'brak pola {f}' for f in FIELDS if not card.get(f)]
    if out:
        return out
    if not (card['zawod'].get('pl') and card['zawod'].get('en')):
        out.append('zawod: potrzebne pl i en')
    if not isinstance(card['wiek'].get('lata'), int):
        out.append('wiek.lata: liczba całkowita')
    for m in card['modyfikacje']:
        if not m.get('powod'):
            out.append(f"modyfikacja {m.get('id')}: brak powodu")
        if m.get('poziom') not in (1, 2, 3, 4):
            out.append(f"modyfikacja {m.get('id')}: poziom 1-4")
        if m.get('strona') not in ('L', 'R', 'C'):
            out.append(f"modyfikacja {m.get('id')}: strona L, R albo C")
    return out


def sections(g):
    rows, out = g['przekroje']['punkty'], []
    if len(rows) != 17 or any(len(r) != 11 or any(len(p) != 3 for p in r) for r in rows):
        out.append('przekroje: potrzebne 17 wierszy po 11 punktów [x, y, z]')
    elif any(a[0][1] >= b[0][1] for a, b in zip(rows, rows[1:])) or any(r[0][0] or r[10][0] for r in rows):
        out.append('przekroje: wiersze rosną w y, a pierwszy i ostatni punkt leżą na osi')
    return out


def lock_class(w):
    return 'szeroki' if w >= WIDE else 'wąski' if w <= NARROW else 'średni'


def hair(g):
    w, out = g['wlosy']['kosmyki_deg'], []
    if abs(sum(w) - LOCKS_DEG) > 1e-6:
        out.append(f'kosmyki: suma {sum(w):g}, a nie {LOCKS_DEG:g} stopni')
    if len(g['wlosy']['cofniecie_cm']) != len(w):
        out.append('kosmyki: cofniecie_cm ma inną liczbę pasm')
    if max(w) < LOCK_RATIO * min(w):
        out.append('kosmyki: najszerszy ma mniej niż 3 szerokości najwęższego')
    out += [f'kosmyki {i + 1} i {i + 2}: ta sama klasa ({lock_class(a)})' for i, (a, b) in enumerate(zip(w, w[1:])) if lock_class(a) == lock_class(b)]
    return out


def turned(p, pivot, axis, deg):
    """A point of the head after a turn by `deg` around the axis 0, 1 or 2 through the head's bone."""
    i, j = (axis + 1) % 3, (axis + 2) % 3
    a, b, t = p[i] - pivot[i], p[j] - pivot[j], math.radians(deg)
    q = list(p)
    q[i], q[j] = pivot[i] + a * math.cos(t) - b * math.sin(t), pivot[j] + a * math.sin(t) + b * math.cos(t)
    return q


def reach(g, port):
    """The furthest the cable's start gets from a port over the poses of the card (the whole turn in the head's bone)."""
    k, pivot = g['kabel'], g['uklad']['kosc_glowy']
    a = k['obrot_glowy_deg']
    poses = [(0, a['do_przodu']), (0, -a['do_tylu']), (1, a['skret']), (1, -a['skret']), (2, a['na_bok']), (2, -a['na_bok']), (0, 0)]
    return max(math.dist(turned(k['od'], pivot, ax, d), g['porty'][port]) for ax, d in poses)


def cable(card):
    g, out = card['glowa'], []
    k, wear = g['kabel'], card['postac']['ubranie']
    if len(k['do']) != len(k['dlugosc_cm']):
        return ['kabel: jedna długość na port']
    trunk, branches = sketchhead.cable_paths(g)
    for port, declared, branch in zip(k['do'], k['dlugosc_cm'], branches):
        need, drawn = reach(g, port) * SPARE, outline.length(trunk) + outline.length(branch)
        if declared < need:
            out.append(f'kabel do {port}: {declared:g} cm, a obrót głowy potrzebuje {need:.2f} cm')
        if abs(drawn - declared) > PATH_CM:
            out.append(f'kabel do {port}: przebieg ma {drawn:.2f} cm, a karta podaje {declared:g} cm')
        if g['porty'][port][1] - g['porty']['promien'] < wear['dekolt_y_cm']:
            out.append(f"{port}: dolny brzeg pod kołnierzem (y = {wear['dekolt_y_cm']:g})")
    return out


def triangles(g):
    t = g['trojkaty']
    total, limit = sum(t['podzial_1200'].values()), t['okulary_i_wszczep']['limit']
    return [f'trójkąty: podział okularów i wszczepu daje {total}, limit {limit}'] if total > limit else []


def check(card, root=ROOT):
    out = person(card)
    if out:
        return out
    g = card['glowa']
    return quotes(card, root) + sections(g) + hair(g) + cable(card) + triangles(g)


def main(argv):
    paths = argv or sorted(glob.glob(os.path.join(HERE, 'chars', '*', 'karta.json')))
    bad = 0
    for path in paths:
        with open(path, encoding='utf-8') as fh:
            found = check(json.load(fh))
        bad += len(found)
        for f in found:
            print(f'{path}: {f}')
    print(f'KARTA {len(paths)} plików, {bad} uwag')
    return 1 if bad or not paths else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
