"""What soft tissue a grown body has by its card's numbers (ADR-0132 E3d): plain Python, asked in CI by `test/test_tkanka.py`; `tkanki.py` makes the bones of it.

One rule for every build and every place of `MIEJSCA`: the girth the card gives over a lean one of the same frame is a layer of so many centimetres, the
layer has a volume and a mass, and a layer of soft matter on a firm base gives way sideways the softer the thicker it is: w = pi / 2 / thickness * sqrt(G / density).
Where the layer would move less than `NAJMNIEJ_MM` in a run, no bone is made. Only grown people: a card under `karta.DOROSLY` years is refused here once more.
"""
import math

import karta

GESTOSC = 950  # kg a cubic metre of fat
SCINANIE = 1800  # Pa: soft tissue held in ordinary underwear, the same at every place; softer (1000) it went 13 mm in a run in a shirt
TLUMIENIE = .4  # of the critical one: a push dies away within two swings
BIEG = 14.0  # m/s^2: the chest's and the hips' quickest way up and down in the engine's run (5 m/s), measured on the eight bodies of E3c
KROK = 17.6  # rad/s: the steps of that run, 2.8 a second
NAJWIECEJ_MM = 14.0  # without clothes, never shown; a garment's `podtrzymanie` p leaves (1 - p) of it: 11.2 in a shirt, 5.6 in a jacket, 1.4 in a vest with plates.
# People measure much more: 42 mm in a walk and 152 mm in a run without support (Scurr, White, Hedger 2011, doi:10.1080/02640414.2010.521944); the game stays far under it.
NAJMNIEJ_MM = 1.0

# girth: what the card's girth is over (cm, from the card's numbers); per_cm: cm of girth a cm of the layer adds; r: the half width of its base (m);
# reach: how far the weights go, in half widths; tors/nogi: the place of the garment that holds it (`miejsce` of its card).
MIEJSCA = {
    'biust': {'obwod': lambda x: x['biust'] - x['klatka'] - 3, 'na_cm': 2.5, 'r': lambda x: .00087 * x['klatka'], 'zasieg': (1.6, 1.6, 1.9),
              'kosc': 'J_Bip_C_UpperChest', 'poziom': 'biust', 'przod': True, 'pary': True, 'trzyma': 'tors'},
    'brzuch': {'obwod': lambda x: x['talia'] - .42 * x['wzrost'], 'na_cm': 4.8, 'r': lambda x: .00125 * x['talia'], 'zasieg': (1.5, 1.25, 1.7),
               'kosc': 'J_Bip_C_Spine', 'poziom': 'brzuch', 'przod': True, 'pary': False, 'trzyma': 'tors'},
    'posladki': {'obwod': lambda x: x['biodra'] - .49 * x['wzrost'], 'na_cm': 4.8, 'r': lambda x: .0009 * x['biodra'], 'zasieg': (1.5, 1.5, 1.5),
                 'kosc': 'J_Bip_C_Hips', 'poziom': 'posladki', 'przod': False, 'pary': True, 'trzyma': 'nogi'},
}


def tkanka(x, m):
    """The layer of the place `m` on a body of the numbers `x`: thickness (m), mass (kg), stiffness (N/m), damping (Ns/m); None without one."""
    h = m['obwod'](x) / m['na_cm'] / 100
    if h <= .002:
        return None
    mass = GESTOSC * 2 / 3 * math.pi * m['r'](x) ** 2 * h
    w = math.pi / 2 / h * math.sqrt(SCINANIE * (.7 + x['umiesnienie']) / GESTOSC)  # muscle holds it firmer; at the template's 0.3 as it is
    return {'grubosc': h, 'masa': mass, 'sztywnosc': mass * w * w, 'tlumienie': 2 * TLUMIENIE * mass * w}


def w_biegu(t, trzyma):
    """How far (mm) the layer goes in a run in a garment that holds `trzyma` (0-1) of it: a steady swing in time with the steps, then the limit the engine eases into."""
    w2 = t['sztywnosc'] / t['masa'] / (1 - trzyma)
    far = 1000 * BIEG / math.hypot(w2 - KROK ** 2, 2 * TLUMIENIE * math.sqrt(w2) * KROK)
    most = NAJWIECEJ_MM * (1 - trzyma)
    return far / math.hypot(1, far / most)


def trzymaja(garments):
    """{place: how much of its movement the garments worn there take away}: the firmest of them holds."""
    return {k: max([g['podtrzymanie'] for g in garments if g['miejsce'] == k], default=0) for k in ('tors', 'nogi')}


def czego(card, garments):
    """{place: its layer} of those that would move in a run in these garments; a card of a child is an error."""
    age = card.get('wiek')
    age = age.get('lata') if isinstance(age, dict) else age
    if not isinstance(age, (int, float)) or not age >= karta.DOROSLY:
        raise ValueError(f'tkanki: {age} lat; ruch tkanek mają tylko dorośli')
    x, hold = karta.wymiary(card['cialo']), trzymaja(garments)
    out = {k: tkanka(x, m) for k, m in MIEJSCA.items()}
    return {k: t for k, t in out.items() if t and w_biegu(t, hold[MIEJSCA[k]['trzyma']]) >= NAJMNIEJ_MM}, x
