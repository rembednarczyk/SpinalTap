"""The body's numbers in a character's card `chars/<id>/karta.json`, section `cialo` (ADR-0132 E3c): plain Python.

    python3 -I tools/blender/characters/karta.py [chars/<id>/karta.json ...]     (default: every card)

`WYMIARY` is the schema: what each number means, its unit, its range and where the range comes from. A number the card
leaves out comes from the preset's row of `STARTY` (a table of starting values, nothing else knows a preset's name), then
from the body's template (`SZABLONY`), moved by the card's `masa` and `umiesnienie`. A number the card gives is what the
finished mesh has to measure (`bodymeasure.py`). Exit 0 when every card is well, 1 with findings.
"""
import glob
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ANSUR = 'ANSUR II (2012, dane publiczne): 1. centyl kobiet i 99. centyl mężczyzn'
DOROSLY = 18
TYLKO_DOROSLI = ('biust', 'biodra', 'posladki', 'talia')  # a child's card with any of these is refused

# name: unit, from, to, what is measured, the source of the range. Where VRoid's drawn figure is slimmer than anyone
# measured, the range goes down to the template (`base-female.vrm`), or the template itself would be out of it.
WYMIARY = {
    'wzrost': ('cm', 148, 193, 'od podłogi do ciemienia, w butach, bez włosów', ANSUR + ' (stature)'),
    'nogi': ('cm', 74.5, 102, 'wysokość stawu biodrowego', ANSUR + ' (trochanterionheight)'),
    'barki': ('cm', 29.5, 46.5, 'rozstaw stawów ramion i po 4 cm do wyrostka barkowego', ANSUR + ' (biacromialbreadth), w dół do szablonu'),
    'klatka': ('cm', 54, 118, 'obwód klatki pod biustem', ANSUR + ' (chestcircumference) bez najmniejszego biustu 10 cm, w dół do szablonu'),
    'biust': ('cm', 66, 128, 'obwód klatki w biuście', ANSUR + ' (chestcircumference), w dół do szablonu'),
    'talia': ('cm', 49, 121, 'obwód w talii', ANSUR + ' (waistcircumference), w dół do szablonu'),
    'biodra': ('cm', 77, 122, 'obwód bioder', ANSUR + ' (buttockcircumference), w dół do szablonu'),
    'posladki': ('cm', 15.5, 31.5, 'głębokość bioder z pośladkami, przód do tyłu', ANSUR + ' (buttockdepth), w dół do szablonu'),
    'brzuch': ('cm', 15.5, 33, 'głębokość brzucha pod talią, przód do tyłu', ANSUR + ' (waistdepth), w dół do szablonu'),
    'szyja': ('cm', 21, 42, 'obwód szyi w połowie', ANSUR + ' (neckcircumference), w dół do szablonu, w górę do żuchwy szablonu (99. centyl to 46,7)'),
    'ramie': ('cm', 20, 45, 'obwód ramienia w połowie', ANSUR + ' (bicepscircumferenceflexed), w dół do szablonu'),
    'udo': ('cm', 44, 77.5, 'obwód uda w 30% drogi od biodra do kolana', ANSUR + ' (thighcircumference), w dół do szablonu'),
    'masa': ('kg', 32, 124, 'przesuwa wymiary, których karta nie podaje', ANSUR + ' (weightkg), w dół do szablonu'),
    'umiesnienie': ('0-1', 0, 1, 'przesuwa wymiary, których karta nie podaje, i rzeźbę mięśni', 'udział, 0,3 to szablon'),
    'rece': ('stopnie', 0, 25, 'odwiedzenie rąk od tułowia ponad to, co daje klip gry', 'propozycja: od szablonu do rąk na szerokich biodrach'),
    'pochylenie': ('stopnie', 0, 30, 'pochylenie górnych pleców do przodu', 'propozycja: kifoza starszych osób do ok. 30° ponad młodą'),
}
OBWODY = ('klatka', 'biust', 'talia', 'biodra', 'szyja', 'ramie', 'udo')
GLEBOKOSCI = ('posladki', 'brzuch')

# What the two templates measure (`python3 -I bodymeasure.py --szablony`); masses: the closed skin's volume in water's weight.
SZABLONY = {
    'ganger.vrm': {'wzrost': 174.96, 'nogi': 96.43, 'barki': 37.56, 'klatka': 66.02, 'biust': 72.07, 'talia': 60.9, 'biodra': 79.22, 'posladki': 16.39,
                   'brzuch': 16.91, 'szyja': 26.82, 'ramie': 24.54, 'udo': 45.69, 'masa': 43, 'umiesnienie': .3, 'rece': 0, 'pochylenie': 0},
    'base-female.vrm': {'wzrost': 159.5, 'nogi': 86.98, 'barki': 29.74, 'klatka': 54.14, 'biust': 69.39, 'talia': 50.43, 'biodra': 77.18, 'posladki': 15.71,
                        'brzuch': 15.96, 'szyja': 21.26, 'ramie': 20.21, 'udo': 44.35, 'masa': 32, 'umiesnienie': .3, 'rece': 0, 'pochylenie': 0},
}
# Starting values of a preset; each may be changed, and none is asked for by name anywhere else.
STARTY = {
    'kobieca': {'barki': 33.5, 'klatka': 68, 'biust': 84, 'talia': 66, 'biodra': 91, 'posladki': 20.5, 'brzuch': 21, 'szyja': 28, 'ramie': 24, 'udo': 52, 'masa': 56},
    'meska': {'barki': 39.5, 'klatka': 82, 'biust': 87, 'talia': 76, 'biodra': 88, 'posladki': 20, 'brzuch': 22.5, 'szyja': 34, 'ramie': 28, 'udo': 51, 'masa': 68},
    'neutralna': {'barki': 36.5, 'klatka': 75, 'biust': 84, 'talia': 71, 'biodra': 89, 'posladki': 20, 'brzuch': 21.5, 'szyja': 31, 'ramie': 26, 'udo': 51, 'masa': 62},
}
# cm a kg at one height and sex: least squares over ANSUR II's 6068 people (weight, stature, sex).
NA_KG = {'klatka': .60, 'biust': .645, 'talia': .82, 'biodra': .565, 'posladki': .195, 'brzuch': .25, 'szyja': .16, 'ramie': .235, 'udo': .435, 'barki': .055}
# cm from no muscle to all of it (proposal: a trained man against an untrained one of the same mass)
NA_MIESNIE = {'klatka': 9, 'biust': 9.5, 'talia': -4, 'brzuch': -3, 'posladki': 1.5, 'szyja': 5, 'ramie': 9, 'udo': 6, 'barki': 3}
MIESNIE = .3
RECE_KLIPU = 8.5  # degrees
# What cannot be built together: (what, least, most over the second, why).
ROZNICE = (('biust', 'klatka', 3, 30, 'miseczki od braku biustu do rozmiaru H'),)
STOSUNKI = (('talia', 'biodra', .60, 1.12, 'talia do bioder: od klepsydry do brzucha większego od bioder'), ('brzuch', 'talia', .24, .37, 'głębokość pasa do obwodu: od płaskiego do okrągłego'), ('posladki', 'biodra', .19, .32, 'głębokość bioder do obwodu'),
            ('udo', 'biodra', .45, .72, 'udo do bioder'), ('brzuch', 'posladki', .85, 1.45, 'głębokość brzucha do głębokości bioder'))
BMI = 12, 38.5  # kg a square metre of height: from the templates to ANSUR II's 99th centile of men (38.2)
PODOBNE_CM = 2.0  # two cards closer than this on average look like one body


def widelki(nazwa):
    """(least, most) the card may give."""
    return WYMIARY[nazwa][1:3]


def w_zakresie(nazwa, x):
    lo, hi = widelki(nazwa)
    return min(max(x, lo), hi)


def szablon(cialo):
    return SZABLONY[cialo['szablon']]


def rece(x):
    """Degrees the arms have to hang further out than the game's clips put them, so that they swing beside these hips and not
    through them: the clips' own lean of the arm inwards, and the hips' half width and the arm's against the shoulder's joint
    over the arm's length. Read off both templates in walking and running (`clothcheck.arm_inside`)."""
    side = 1.17 * x['biodra'] + .75 * x['ramie']
    return round(RECE_KLIPU + math.degrees((side / (2 * math.pi) - (x['barki'] / 2 - 4)) / (.27 * x['wzrost'])), 1)


def wymiary(cialo):
    """Every number of the body: the card's own, else its start moved by the mass and the muscles (kept in range)."""
    own, plain = cialo.get('wymiary', {}), szablon(cialo)
    start = {**plain, **STARTY.get(cialo.get('preset'), {})}
    out = {k: own.get(k, start[k]) for k in ('wzrost', 'masa', 'umiesnienie', 'rece', 'pochylenie')}
    taller = out['wzrost'] / plain['wzrost']
    kg, muscle = out['masa'] - start['masa'], out['umiesnienie'] - start['umiesnienie']
    for k in WYMIARY:
        if k in out:
            continue
        if k in own:
            out[k] = own[k]
            continue
        x = start[k] * (taller if k in ('nogi', 'barki') else 1.0)
        change = kg * NA_KG.get(k, 0) + muscle * NA_MIESNIE.get(k, 0)
        if k == 'brzuch' and 'talia' in own:  # the belly goes with the waist the card gives, not with the one its mass would have
            change += (own['talia'] - start['talia'] - kg * NA_KG['talia'] - muscle * NA_MIESNIE['talia']) * NA_KG['brzuch'] / NA_KG['talia']
        out[k] = w_zakresie(k, x + change) if change or x != plain[k] else x
    # numbers nobody gave give way to those the card gave, one after another, within what can be built
    steps, far = dict.fromkeys(own, 0), len(WYMIARY)  # how many numbers from the card's each one was moved: the further gives way
    for _ in range(2 * len(ROZNICE + STOSUNKI)):
        for a, b, lo, hi, _why in ROZNICE + STOSUNKI:
            sums = (a, b, lo, hi, _why) in ROZNICE
            least, most = (out[b] + lo, out[b] + hi) if sums else (out[b] * lo, out[b] * hi)
            if least - 1e-9 <= out[a] <= most + 1e-9 or {a, b} <= set(own):
                continue
            if a in own or (b not in own and steps.get(a, far) < steps.get(b, far)):
                least, most = (out[a] - hi, out[a] - lo) if sums else (out[a] / hi, out[a] / lo)
                out[b] = min(max(out[b], least), most)
                steps[b] = steps.get(a, far) + 1
            else:
                out[a] = min(max(out[a], least), most)
                steps[a] = steps.get(b, far) + 1
    if 'rece' not in own and (own or cialo.get('preset') in STARTY):  # the template's own numbers leave its arms where they are
        out['rece'] = w_zakresie('rece', rece(out))
    return out


def sprawdz(card):
    """What is wrong with the card's body, a line each; nothing for a card without one."""
    cialo, age, out = card.get('cialo'), card.get('wiek'), []
    if cialo is None:
        return out
    age = age.get('lata') if isinstance(age, dict) else age
    own = cialo.get('wymiary', {})
    if not isinstance(age, (int, float)):
        out.append('cialo: karta bez wieku nie dostaje ciała')
    elif not age >= DOROSLY:  # NaN is no adult's age either
        out += [f'cialo.{k}: {own[k]}, ale postać ma {age} lat: dziecko ma stałe proporcje dziecka' for k in TYLKO_DOROSLI if k in own]
        out.append(f'cialo: {age} lat; ciała z karty powstają tylko dla dorosłych')
    if cialo.get('szablon') not in SZABLONY:
        return out + [f"cialo.szablon: {cialo.get('szablon')}, a jest {', '.join(SZABLONY)}"]
    if 'preset' in cialo and cialo['preset'] not in STARTY:
        out.append(f"cialo.preset: {cialo['preset']}, a jest {', '.join(STARTY)}")
    if own and not cialo.get('zrodlo'):
        out.append('cialo: liczby bez `zrodlo`')
    for k, x in own.items():
        if k not in WYMIARY:
            out.append(f'cialo.{k}: nie ma takiego wymiaru')
        elif not isinstance(x, (int, float)) or isinstance(x, bool) or not widelki(k)[0] <= x <= widelki(k)[1]:
            out.append(f'cialo.{k}: {x}, zakres {widelki(k)[0]}-{widelki(k)[1]} {WYMIARY[k][0]} ({WYMIARY[k][4]})')
    if out:
        return out
    x = wymiary(cialo)
    out += [f'cialo: {a} {x[a]:.1f} przy {b} {x[b]:.1f}, różnica poza {lo}-{hi} cm ({why})' for a, b, lo, hi, why in ROZNICE if not lo - 1e-9 <= x[a] - x[b] <= hi + 1e-9]
    out += [f'cialo: {a} {x[a]:.1f} przy {b} {x[b]:.1f}, stosunek poza {lo}-{hi} ({why})' for a, b, lo, hi, why in STOSUNKI if not lo - 1e-9 <= x[a] / x[b] <= hi + 1e-9]
    bmi = x['masa'] / (x['wzrost'] / 100) ** 2
    return out + ([] if 'masa' not in own or BMI[0] <= bmi <= BMI[1] else [f"cialo: masa {x['masa']} przy wzroście {x['wzrost']}, BMI {bmi:.1f} poza {BMI[0]}-{BMI[1]}"])


def odleglosc(a, b):
    """How far the bodies of two cards are from each other in the game (a card's `postac.skala` counted): the mean
    difference in cm over the lengths, girths and depths."""
    names = [k for k, v in WYMIARY.items() if v[0] == 'cm']
    (x, big), (y, small) = ((wymiary(c['cialo']), c.get('postac', {}).get('skala', 1)) for c in (a, b))
    return sum(abs(x[k] * big - y[k] * small) for k in names) / len(names)


def podobne(cards):
    """Pairs of cards {id: card} with nearly the same body: [(id, id, cm)]."""
    ids = sorted(k for k, c in cards.items() if c.get('cialo'))
    found = [(a, b, odleglosc(cards[a], cards[b])) for i, a in enumerate(ids) for b in ids[i + 1:]]
    return [f for f in found if f[2] < PODOBNE_CM]


def wczytaj(path):
    with open(path, encoding='utf-8') as fh:
        return json.load(fh)


def main(argv):
    paths = argv or sorted(glob.glob(os.path.join(HERE, 'chars', '*', 'karta.json')))
    cards = {os.path.basename(os.path.dirname(os.path.abspath(p))): wczytaj(p) for p in paths}
    bad = 0
    for name, card in cards.items():
        found = sprawdz(card)
        bad += len(found)
        print(f"{name}: {'bez ciała' if not card.get('cialo') else 'ciało w porządku' if not found else f'{len(found)} uwag'}")
        for f in found:
            print(f'  {f}')
    for a, b, cm in podobne(cards) if not bad else []:
        bad += 1
        print(f'{a} i {b}: prawie to samo ciało, średnio {cm:.1f} cm różnicy (najmniej {PODOBNE_CM})')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
