"""Checks a character's card `chars/<id>/karta.json` (ADR-0132, E3): plain Python, no numpy and no Blender.

    python3 -I tools/blender/characters/card.py [chars/<id>/karta.json ...]     (default: every card)

Reports, one line each: a quote that is not word for word on its line of the `ink` file (with the line it moved to), a
missing field, a modification without a reason or a level 1-4, sections that are not 17 x 11, locks of hair that make
the scalloped cap of the trial, a height that is not the head's and the hair's, a cable too short for the head's turns in the clips the character plays or not as long
as its own path, a port under the collar, glasses off the nose or in it, an eyeball ahead of its lids, a housing not 12-15 L darker than lit skin, a gap
between the module's rings, a socket off its plate, a cable through the gland's side, numbers without `zrodlo`, triangle shares over
their limit. A card with only a body (`cialo`, no `glowa`) is checked by `karta.py`. Exit 0 when all is well, 1 with findings.
"""
import glob
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
import karta  # noqa: E402
import outline  # noqa: E402
import sketchhead  # noqa: E402

FIELDS = ('id', 'imie', 'rola', 'zawod', 'wiek', 'cytaty', 'modyfikacje', 'przeciwwskazania', 'postac', 'paleta', 'glowa')
BODY_FIELDS = ('id', 'imie', 'rola', 'wiek', 'cialo')
LOCKS_DEG = 132.0  # the hair spans 66 degrees to each side of the parting plane
LOCK_RATIO = 3.0  # the widest lock against the narrowest: equal ones read as a scalloped cap
WIDE, NARROW = 14.0, 7.0  # degrees: classes of locks, neighbours differ
SPARE = 1.02  # the cable's length over the furthest its ends come apart
SEAM_CM = 0.02  # a ring of the module starts at most this far above the end of the one before it
EDGE_CM = 0.1  # a socket keeps this far from the edge of its plate
TALL_CM = 0.05  # the declared height with the hair against the head's and the hair's own
PATH_CM = 0.3  # the drawn cable against its declared length
CLIPS = 'packages/engine/src/renderer/clips/body-clips.generated.ts'  # one clip a line, its head as quaternions
TOUCH_CM = 0.1  # the bridge rests on the nose: at most this far off its skin
RIM_CM = 0.1  # the rims keep this far off the nose's flanks
LID_CM = (0.1, 0.2)  # the eyeball's front behind the open lid's: closer it flickers, further it leaves a slit
CLOSED_CM = 0.5  # and at least this far behind the closed lid, whose sparse mesh cuts inside its sphere
DARKER_L = (12.0, 15.0)  # how much darker than lit skin an implant's housing is, in L of CIELAB


def quotes(card, root=ROOT):
    out = []
    for q in card.get('cytaty', ()):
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


def height(g):
    """The height with the hair is the head and the hair on its crown; a trial's own height stands under `proba`."""
    p, crown = g['proporcje'], g['wlosy']['grubosc_cm']['czubek']
    want = p['wysokosc_broda_ciemie_cm'] + crown
    if abs(p['wysokosc_z_wlosami_cm'] - want) > TALL_CM:
        return [f"proporcje: wysokosc_z_wlosami_cm {p['wysokosc_z_wlosami_cm']:g}, a głowa z włosami na czubku ma {want:g}"]
    return []


def clips_of(g, root=ROOT):
    """(names of the clips the character plays, findings): the lists (`lista`) or clips by name (`nazwy`) the card
    gives, looked up in the game's code."""
    names, out = [], []
    for entry in g['kabel']['klipy']:
        why = entry.get('bo')
        if why and why['tekst'] not in source(why['plik'], root):
            out.append(f"klipy: w {why['plik']} nie ma „{why['tekst']}”")
        if 'nazwy' in entry:  # the code picks between them without a list
            used = re.findall(r'BODY_CLIPS\.(\w+)', source(entry['plik'], root))
            out += [f"klipy: {entry['plik']} nie gra klipu {n}" for n in entry['nazwy'] if n not in used]
            names += [n for n in entry['nazwy'] if n in used and n not in names]
            continue
        # `const NAME: type = [...]` or a row `name: [...]` of a table
        found = re.search(r'\b%s(?:\s*:[^=;[]*(?:\[\])?\s*=|\s*=|\s*:)\s*\[([^\]]*)\]' % re.escape(entry['lista']), source(entry['plik'], root))
        clips = re.findall(r'BODY_CLIPS\.(\w+)', found[1]) if found else []
        if not clips:
            out.append(f"klipy: w {entry['plik']} nie ma listy {entry['lista']}")
        names += [c for c in clips if c not in names]
    return names, out


def source(path, root):
    path = os.path.join(root, path)
    if not os.path.isfile(path):
        return ''
    with open(path, encoding='utf-8') as fh:
        return fh.read()


def head_turns(names, root=ROOT):
    """{clip: [x, y, z, w a frame]} of the head in the chest's frame, whose axes are the card's (x to the right, z ahead)."""
    out = {}
    for line in source(CLIPS, root).split('\n'):
        name, _, body = line.strip().partition(': ')
        if name in names and body.startswith('{'):
            q = json.loads(body.rstrip(','))['head']
            out[name] = [q[i:i + 4] for i in range(0, len(q), 4)]
    return out


def turned(p, pivot, q):
    """A point of the head after the turn `q` (x, y, z, w) about the head's bone."""
    k = math.sqrt(sum(c * c for c in q))
    x, y, z, w = (c / k for c in q)
    a, b, c = (u - v for u, v in zip(p, pivot))
    s, t, r = 2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)
    return [pivot[0] + a + w * s + y * r - z * t, pivot[1] + b + w * t + z * s - x * r, pivot[2] + c + w * r + x * t - y * s]


def reach(g, port, turns):
    """(cm, clip, frame): the furthest the cable's start gets from a port over the clips' frames (the whole turn in the
    head's bone, as the game lays it; the port still)."""
    k, pivot = g['kabel'], g['uklad']['kosc_glowy']
    return max((math.dist(turned(k['od'], pivot, q), g['porty'][port]), clip, i) for clip, qs in turns.items() for i, q in enumerate(qs))


def cable_clips(g, root=ROOT):
    """(the turns of the head in every clip the character plays, findings)."""
    names, out = clips_of(g, root)
    turns = head_turns(names, root)
    return turns, out + [f'klipy: {n} nie ma obrotów głowy w {CLIPS}' for n in names if not turns.get(n)]


def cable(card, turns):
    g, out = card['glowa'], []
    k, wear = g['kabel'], card['postac']['ubranie']
    if not len(k['do']) == len(k['dlugosc_cm']) == len(k['owiniecie_cm']):
        return ['kabel: jedna długość i jedno owinięcie na port']
    trunk, branches = sketchhead.cable_paths(g)
    for port, declared, wrap, branch in zip(k['do'], k['dlugosc_cm'], k['owiniecie_cm'], branches):
        far, clip, frame = reach(g, port, turns)
        need, drawn = (far + wrap) * SPARE, outline.length(trunk) + outline.length(branch)
        if declared < need:
            out.append(f'kabel do {port}: {declared:g} cm, a obrót głowy w {clip} (klatka {frame}) potrzebuje {need:.2f} cm')
        if abs(drawn - declared) > PATH_CM:
            out.append(f'kabel do {port}: przebieg ma {drawn:.2f} cm, a karta podaje {declared:g} cm')
        if g['porty'][port][1] - g['porty']['promien'] < wear['dekolt_y_cm']:
            out.append(f"{port}: dolny brzeg pod kołnierzem (y = {wear['dekolt_y_cm']:g})")
    return out


def glasses(g):
    """The bridge on the ridge of the nose, the rims clear of its flanks."""
    o, out = g['okulary'], []
    path = sketchhead.bridge(o)
    _, y, z = path[len(path) // 2]
    gap = z - o['promien_zausznika'] - outline.at(sorted(g['pola_wysokosci']['grzbiet_nosa_yz']), y)
    if not 0 <= gap <= TOUCH_CM:
        out.append(f'okulary: mostek {gap:.2f} cm przed nosem, a ma go dotykać (0 do {TOUCH_CM:g})')
    nose = lambda x, y: outline.at([(row, outline.at(list(zip(o['nos_x'], zs)), x)) for row, zs in o['nos_yz']], y)
    edge = [(x, y, z) for x, y, z in sketchhead.rim(o, 1, o['promien_oprawki']) if x <= o['nos_x'][-1]]
    clear = min((z - o['promien_oprawki'] - nose(x, y) for x, y, z in edge), default=RIM_CM)
    if clear < RIM_CM:
        out.append(f'okulary: oprawka {clear:.2f} cm od skrzydła nosa, a ma być co najmniej {RIM_CM:g}')
    return out


def lid_gap(eye, off):
    """How far (cm, along z) the eyeball lies behind the sphere of the lids, `off` cm from the eye's centre."""
    lid, ball = (eye[k]['srodek_z'] + math.sqrt(max(0.0, eye[k]['promien'] ** 2 - off * off)) for k in ('kula_powiek', 'galka'))
    return lid - ball


def eyes(g):
    """The eyeball stays behind the lids: in front, along the opening's edge and when it draws back in a blink."""
    eye, out, (low, high) = g['oko'], [], LID_CM
    (_, y0), hw, front = eye['srodek'], eye['pol_szerokosci'], round(lid_gap(eye, 0), 6)
    if not low <= front <= high:
        out.append(f'oko: przód gałki {front:.2f} cm za powieką, a ma być {low:g} do {high:g}')
    edge = min(lid_gap(eye, math.hypot(hw * c, y - y0)) for sg in (1, -1) for c in (i / 8 - 1 for i in range(17)) for y in sketchhead.lids(sg, eye['srodek'], c))
    if edge < 0:
        out.append(f'oko: gałka wystaje {-edge:.3f} cm przed brzeg powiek')
    closed = round(front + eye['galka']['cofniecie_przy_mrugnieciu_cm'], 6)
    if closed < CLOSED_CM:
        out.append(f'oko: przy mrugnięciu gałka {closed:.2f} cm za powieką, a ma być co najmniej {CLOSED_CM:g}')
    return out


def lightness(colour):
    """L of CIELAB (D65), 0 to 100, of a colour `#rrggbb`."""
    r, g, b = (c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in (int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)))
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    return 116 * y ** (1 / 3) - 16 if y > 216 / 24389 else y * 24389 / 27


def housing(skin, first, second):
    """The implant's base colours against lit skin: the shader's shadow comes on top and does not make up for them."""
    out, (low, high), darker = [], DARKER_L, lightness(skin) - lightness(first)
    if not low <= darker <= high:
        out.append(f'paleta: obudowa {first} ciemniejsza od skóry o {darker:.1f} L, a ma być o {low:g} do {high:g}')
    if lightness(second) >= lightness(first):
        out.append(f'paleta: obudowa_2 {second} ma być ciemniejsza od obudowy {first}')
    return out


def module(g):
    """The module's rings from the rim to the axis without a gap, the sockets sunk in their plates."""
    m, s, out = g['modul'], g['modul']['gniazdo'], []
    rings = [r['profil'] for r in m['pierscienie']]
    for i, (a, b) in enumerate(zip(rings, rings[1:]), 2):
        if b[0][0] < a[-1][0]:
            out.append(f'moduł: szpara przed pierścieniem {i}, promień {b[0][0]:g} w otworze {a[-1][0]:g}')
        if round(b[0][1] - a[-1][1], 6) > SEAM_CM:
            out.append(f'moduł: pierścień {i} wisi {b[0][1] - a[-1][1]:.2f} cm nad poprzednim')
    if rings[-1][-1][0]:
        out.append('moduł: ostatni pierścień nie zamyka środka')
    for name, i in (('promien', 0), ('wystaje', 1)):
        if m[name] != max(p[i] for r in rings for p in r):
            out.append(f'moduł: {name} {m[name]:g} nie zgadza się z pierścieniami')
    radius, top = (max(p[i] for p in s['profil']) for i in (0, 1))
    for socket in m['gniazda']:
        gap = inside(socket['zy'], m[f"plytka_{socket['plytka']}_zy"]) - radius
        if gap < EDGE_CM:
            out.append(f"gniazdo {socket['plytka']}: {gap:.2f} cm od brzegu płytki, a ma być co najmniej {EDGE_CM:g}")
    if not 0 <= s['zaglebienie_cm'] < top:
        out.append(f"gniazda: zagłębienie {s['zaglebienie_cm']:g}, a ma być od 0 do wysokości gniazda ({top:g})")
    return out


def inside(p, poly):
    """How far a point lies inside a convex outline, below 0 outside."""
    sides = [((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / math.dist(a, b) for a, b in zip(poly, poly[1:] + poly[:1])]
    return max(min(sides), -max(sides))


def beside(p, c, axis):
    """(how far along `axis` from `c` a point lies, how far from the axis)."""
    k = math.sqrt(sum(a * a for a in axis))
    along = sum((x - y) * a / k for x, y, a in zip(p, c, axis))
    return along, math.dist(p, [y + along * a / k for y, a in zip(c, axis)])


def gland(g):
    """The gland comes out of the housing's rim, and the cable out of the gland's mouth and not of its side."""
    k, m, out = g['kabel'], g['modul'], []
    c, axis, profile = k['dlawik']['srodek'], k['dlawik']['os'], k['dlawik']['profil']
    end = max(h for _, h in profile)
    room = max(r for r, h in profile if h == end) - k['promien']
    n = math.sqrt(sum(a * a for a in axis))
    first, last = (beside([x + h * a / n for x, a in zip(c, axis)], m['srodek'], m['os'])[1] for h in (profile[0][1], end))
    if not first < m['promien'] < last:
        out.append(f"dławik: od {first:.2f} do {last:.2f} cm od osi modułu, a ma wychodzić przez brzeg obudowy ({m['promien']:g})")
    path = [beside(p, c, axis) for p in sketchhead.cable_paths(g)[0]]
    if not 0 <= path[0][0] <= end:
        out.append(f'dławik: kabel zaczyna się {path[0][0]:.2f} cm wzdłuż jego osi, a ma w środku (0 do {end:g})')
    off = max([path[0][1], outline.at(path, end)])
    if off > room:
        out.append(f'dławik: kabel {off:.2f} cm od osi, przebija ściankę (luz {room:.2f})')
    return out


def sources(card):
    """Every part of the card that holds numbers says where they come from."""
    parts = {**card['glowa'], 'ubranie': card['postac']['ubranie'], 'postac': card['postac'], 'wiek': card['wiek']}
    number = lambda v: any(map(number, v.values())) if isinstance(v, dict) else any(map(number, v)) if isinstance(v, list) else isinstance(v, (int, float))
    return [f'{name}: liczby bez `zrodlo`' for name, part in parts.items() if isinstance(part, dict) and number(part) and not part.get('zrodlo')]


def triangles(g):
    t = g['trojkaty']
    total, limit = sum(t['podzial_1200'].values()), t['okulary_i_wszczep']['limit']
    return [f'trójkąty: podział okularów i wszczepu daje {total}, limit {limit}'] if total > limit else []


def check(card, root=ROOT):
    if not card.get('glowa'):  # a card of a body alone (E3c)
        return [f'brak pola {f}' for f in BODY_FIELDS if not card.get(f)] or karta.sprawdz(card) + quotes(card, root)
    out = person(card) or karta.sprawdz(card)
    if out:
        return out
    g, pal = card['glowa'], card['paleta']
    turns, out = cable_clips(g, root)
    found = quotes(card, root) + sources(card) + sections(g) + hair(g) + height(g) + eyes(g) + glasses(g) + module(g) + gland(g) + housing(pal['skin'], pal['obudowa'], pal['obudowa_2'])
    return found + (out or cable(card, turns)) + triangles(g)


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
