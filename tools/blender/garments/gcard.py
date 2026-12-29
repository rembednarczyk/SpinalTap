"""The cards of the materials, the elements and the garments, and what is wrong with them (ADR-0132 E3e, E3f): plain Python, so CI asks it too.

    python3 -I tools/blender/garments/gcard.py        (every card of the library; exit 1 with the faults)
"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SLOTS = ('glowa', 'tors', 'nogi')  # `GarmentSlot` of the game: the places do not multiply, the layers are for looks
KINDS = ('panel', 'mankiet', 'kolnierz', 'kieszen', 'listwa', 'pasek', 'klamra', 'nogawki', 'fartuch', 'podeszwa', 'przyszwa', 'cholewka', 'gumka')
HANGING = ('panel', 'nogawki')  # what hangs off the layer under it with the room of its material; the rest is sewn onto cloth
JOINS = ('szew', 'zakladka', 'zapiecie')
MATERIALS = ('Tops', 'Bottoms', 'Shoes')
BODY = ('tulow', 'reka', 'szyja', 'nogi', 'stopa')
THICK_MM, LOOSE_MM = (1, 12), (0, 40)
SPAN = {'grubosc_mm': (.1, 4), 'ciezar_g_m2': (30, 2500), 'zgiecie_uNm': (.5, 2000), 'tarcie': (0, 1), 'luz_mm': LOOSE_MM, 'luz_w_ruchu_mm': LOOSE_MM}  # silk to thick rubber
EDGES = ('wszyty', 'cięty', 'złożony', 'podwinięty', 'podwinięty dwa razy')  # how an edge of cloth is finished; `metal` is no cloth and has a thickness of its own
MATERIAL = ('klucz', 'opis', *SPAN, 'brzeg_mm', 'zrodlo')
ELEMENT = ('klucz', 'opis', 'czesc', 'rodzaj', 'kroj', 'brzeg', 'szew', 'rola', 'material')
GARMENT = ('klucz', 'nazwa', 'miejsce', 'warstwa', 'tkanina', 'kroj', 'elementy', 'polaczenia', 'kolory', 'podtrzymanie', 'limit_trojkatow', 'zrodlo')  # and `rysunek`, the lines of `drawing.py`


def read(folder):
    """{key: card} of the folder `materials`, `elements` or `garments`."""
    out = {}
    for path in sorted(glob.glob(os.path.join(HERE, folder, '*.json'))):
        with open(path, encoding='utf-8') as fh:
            out[os.path.basename(path)[:-5]] = json.load(fh)
    return out


def sewn(entry, garment, elements, materials):
    """The library's element as an entry of a garment has it: its own changes, and from its cloth (`tkanina` of the entry or of the garment) the thickness its edge
    is drawn with and, where it hangs, the room to the layer under it."""
    e = {**elements[entry['element']], **{k: v for k, v in entry.items() if k in ('rola', 'material', 'brzeg')}}
    cloth = materials[entry.get('tkanina', garment['tkanina'])]
    return {'grubosc_mm': cloth['brzeg_mm'].get(e['brzeg']), 'luz_mm': cloth['luz_mm'], **e, 'tkanina': cloth}


def material_faults(key, m):
    out = [f'{key}: brak pola {k}' for k in MATERIAL if k not in m]
    if out:
        return out
    if m['klucz'] != key:
        out.append(f"{key}: klucz {m['klucz']} inny niż nazwa pliku")
    out += [f'{key}: {name} {m[name]} poza {low} do {high}' for name, (low, high) in SPAN.items() if not low <= m[name] <= high]
    if m['luz_w_ruchu_mm'] < m['luz_mm']:
        out.append(f'{key}: luz w ruchu mniejszy niż w spoczynku')
    if not m['brzeg_mm']:
        out.append(f'{key}: żadnego brzegu')
    for name, thick in m['brzeg_mm'].items():
        if name not in EDGES:
            out.append(f'{key}: brzeg {name} nieznany')
        if not max(THICK_MM[0], m['grubosc_mm']) <= thick <= THICK_MM[1]:
            out.append(f'{key}: brzeg {name} {thick} mm cieńszy niż tkanina albo poza {THICK_MM[0]} do {THICK_MM[1]}')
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
    if e['brzeg'] not in (*EDGES, 'metal'):
        out.append(f"{key}: brzeg {e['brzeg']} nieznany")
    if ('grubosc_mm' in e) != (e['brzeg'] == 'metal'):
        out.append(f'{key}: grubość ma karta materiału, a własną tylko metal')
    if ('luz_mm' in e) == (e['rodzaj'] in HANGING):
        out.append(f'{key}: luz ma karta materiału, a własny tylko element naszyty na tkaninie')
    for name, (low, high) in (('grubosc_mm', THICK_MM), ('luz_mm', LOOSE_MM)):
        if name in e and not low <= e[name] <= high:
            out.append(f'{key}: {name} {e[name]} poza {low} do {high}')
    return out


def garment_faults(key, g, elements, materials):
    out = [f'{key}: brak pola {k}' for k in GARMENT if k not in g]
    if out:
        return out
    if g['klucz'] != key:
        out.append(f"{key}: klucz {g['klucz']} inny niż nazwa pliku")
    if not 0 <= g['podtrzymanie'] < 1:  # what share of the soft tissue's movement under it a garment takes away (E3d)
        out.append(f"{key}: podtrzymanie {g['podtrzymanie']} poza 0 do 1")
    if g['miejsce'] not in SLOTS:
        out.append(f"{key}: miejsce {g['miejsce']} nieznane")
    strange = sorted({k for k in (g['tkanina'], *(e.get('tkanina', g['tkanina']) for e in g['elementy'])) if k not in materials})
    if strange:
        return out + [f'{key}: tkaniny {k} nie ma w bibliotece' for k in strange]
    ids = [e['id'] for e in g['elementy']]
    out += [f'{key}: element {i} dwa razy' for i in sorted({i for i in ids if ids.count(i) > 1})]
    for i, e in enumerate(g['elementy']):
        base = elements.get(e['element'])
        if base is None:
            out.append(f"{key}.{e['id']}: elementu {e['element']} nie ma w bibliotece")
            continue
        out += [f"{key}.{e['id']}: {k} należy do karty materiału albo elementu" for k in ('grubosc_mm', 'luz_mm') if k in e]
        own = sewn(e, g, elements, materials)
        if own['grubosc_mm'] is None:
            out.append(f"{key}.{e['id']}: {own['tkanina']['klucz']} nie ma brzegu {own['brzeg']}")
        if own['material'] not in MATERIALS:
            out.append(f"{key}.{e['id']}: material {own['material']} nieznane")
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


def faults(elements, garments, materials):
    out = [f for k, m in materials.items() for f in material_faults(k, m)] + [f for k, e in elements.items() for f in element_faults(k, e)]
    out += [] if out else [f for k, g in garments.items() for f in garment_faults(k, g, elements, materials)]
    layers = [g.get('warstwa') for g in garments.values()]
    return out + [f'warstwa {n} dwa razy' for n in sorted({n for n in layers if layers.count(n) > 1})]


def main():
    elements, garments, materials = read('elements'), read('garments'), read('materials')
    out = faults(elements, garments, materials)
    print('\n'.join(out) or f'{len(materials)} materiałów, {len(elements)} elementów, {len(garments)} ubrania: w porządku')
    return 1 if out else 0


if __name__ == '__main__':
    sys.exit(main())
