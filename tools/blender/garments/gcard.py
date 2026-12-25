"""The cards of the elements and the garments, and what is wrong with them (ADR-0132 E3e): plain Python, so CI asks it too.

    python3 -I tools/blender/garments/gcard.py        (every card of the library; exit 1 with the faults)
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SLOTS = ('glowa', 'tors', 'nogi')  # `GarmentSlot` of the game: the places do not multiply, the layers are for looks
KINDS = ('panel', 'mankiet', 'kolnierz', 'kieszen', 'listwa', 'pasek', 'klamra', 'nogawki', 'fartuch')
JOINS = ('szew', 'zakladka', 'zapiecie')
MATERIALS = ('Tops', 'Bottoms')
BODY = ('tulow', 'reka', 'szyja', 'nogi')
THICK_MM, LOOSE_MM = (1, 12), (0, 40)
ELEMENT = ('klucz', 'opis', 'czesc', 'rodzaj', 'kroj', 'luz_mm', 'grubosc_mm', 'brzeg', 'szew', 'rola', 'material')
GARMENT = ('klucz', 'nazwa', 'miejsce', 'warstwa', 'kroj', 'elementy', 'polaczenia', 'kolory', 'limit_trojkatow', 'zrodlo')


def read(folder):
    """{key: card} of the folder `elements` or `garments`."""
    out = {}
    for path in sorted(glob.glob(os.path.join(HERE, folder, '*.json'))):
        with open(path, encoding='utf-8') as fh:
            out[os.path.basename(path)[:-5]] = json.load(fh)
    return out


def element_faults(key, e):
    out = [f'{key}: brak pola {k}' for k in ELEMENT if k not in e]
    if out:
        return out
    if e['klucz'] != key:
        out.append(f"{key}: klucz {e['klucz']} inny niż nazwa pliku")
    for name, own, known in (('rodzaj', e['rodzaj'], KINDS), ('material', e['material'], MATERIALS), ('czesc', e['czesc'], BODY)):
        if own not in known:
            out.append(f'{key}: {name} {own} nieznane')
    for name, (low, high) in (('grubosc_mm', THICK_MM), ('luz_mm', LOOSE_MM)):
        if not low <= e[name] <= high:
            out.append(f'{key}: {name} {e[name]} poza {low} do {high}')
    return out


def garment_faults(key, g, elements):
    out = [f'{key}: brak pola {k}' for k in GARMENT if k not in g]
    if out:
        return out
    if g['klucz'] != key:
        out.append(f"{key}: klucz {g['klucz']} inny niż nazwa pliku")
    if g['miejsce'] not in SLOTS:
        out.append(f"{key}: miejsce {g['miejsce']} nieznane")
    ids = [e['id'] for e in g['elementy']]
    out += [f'{key}: element {i} dwa razy' for i in sorted({i for i in ids if ids.count(i) > 1})]
    for i, e in enumerate(g['elementy']):
        base = elements.get(e['element'])
        if base is None:
            out.append(f"{key}.{e['id']}: elementu {e['element']} nie ma w bibliotece")
            continue
        out += element_faults(e['element'], {**base, **{k: v for k, v in e.items() if k in ('luz_mm', 'grubosc_mm', 'material')}})
        if 'na' in e and e['na'] not in ids[:i]:
            out.append(f"{key}.{e['id']}: leży na {e['na']}, którego przed nim nie ma")
        if e.get('rola', base.get('rola')) not in g['kolory']:
            out.append(f"{key}.{e['id']}: rola {e.get('rola', base.get('rola'))} bez koloru")
    joined = set()
    for j in g['polaczenia']:
        out += [f'{key}: połączenie z {k}, którego nie ma' for k in (j['a'], j['b']) if k not in ids]
        if j['rodzaj'] not in JOINS:
            out.append(f"{key}: połączenie {j['rodzaj']} nieznane")
        joined |= {j['a'], j['b']}
    out += [f'{key}.{i}: element z niczym nie połączony' for i in ids if len(ids) > 1 and i not in joined]
    out += [f'{key}: kolor {role} {c} to nie #rrggbb' for role, c in g['kolory'].items() if not re.fullmatch(r'#[0-9a-f]{6}', c)]
    return out


def faults(elements, garments):
    out = [f for k, e in elements.items() for f in element_faults(k, e)] + [f for k, g in garments.items() for f in garment_faults(k, g, elements)]
    layers = [g.get('warstwa') for g in garments.values()]
    return out + [f'warstwa {n} dwa razy' for n in sorted({n for n in layers if layers.count(n) > 1})]


def main():
    elements, garments = read('elements'), read('garments')
    out = faults(elements, garments)
    print('\n'.join(out) or f'{len(elements)} elementów, {len(garments)} ubrania: w porządku')
    return 1 if out else 0


if __name__ == '__main__':
    sys.exit(main())
