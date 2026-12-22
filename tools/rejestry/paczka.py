"""`rej.py paczka G-NNN` (decyzja 22.12): otwarte wpisy, które mogą zależeć od podanego glitcha.

Zależność to wspólna przyczyna, te same pliki albo jedna poprawka zmieniająca test przyjęcia drugiej. Narzędzie
widzi jej ślady w tekście wpisów: numer drugiego glitcha, ten sam plik kodu, ta sama komórka i rodzaj skanu.
Wynik to kandydaci z powodem; rozstrzyga orkiestrator w kodzie. Zakończone, odłożone i duplikaty odpadają.
"""
import re

GLITCHES = "docs/glitches.md"
BLOCK = re.compile(r"^### (G-\d+) ([^\n]*)\n((?:(?!#{2,3} )[^\n]+\n?)*)", re.M)
OPEN = re.compile(r"^- Status: (zgłoszone|potwierdzone|częściowo|zablokowane|później|w naprawie|w PR)(?![^\s;,:(])", re.M)
CODE = re.compile(r"\b[a-z0-9]+(?:[-.][a-z0-9]+)*\.(?:tsx|ts|py|mjs|cjs|sh|yml)\b")
KEYS = re.compile(r"^- Klucze skanu: ([^\n]*)$", re.M)
# Plik wspomniany w większej liczbie wpisów (skan, determinizm) nie mówi już nic o zależności.
COMMON_FILE = 12


def entries(text):
    """{ID: (tytuł, treść)} otwartych wpisów."""
    return {m.group(1): (m.group(2), m.group(3)) for m in BLOCK.finditer(text) if OPEN.search(m.group(3))}


def traces(gid, title, body):
    keys = KEYS.search(body)
    cells = {" ".join(k.split()[:2]) for k in keys.group(1).split(";") if k.strip()} if keys else set()
    return set(re.findall(r"\bG-\d+\b", title + "\n" + body)) - {gid}, set(CODE.findall(body)), cells


def candidates(text, gid):
    """[(ID, tytuł, powody)] od najmocniejszego: numer, potem klucz skanu, potem liczba wspólnych plików."""
    found = entries(text)
    if gid not in found:
        return None
    seen = {g: traces(g, *v) for g, v in found.items()}
    uses = {}
    for _, files, _ in seen.values():
        for f in files:
            uses[f] = uses.get(f, 0) + 1
    links, files, cells = seen[gid]
    out = []
    for g, (g_links, g_files, g_cells) in seen.items():
        if g == gid:
            continue
        named = g in links or gid in g_links
        shared = sorted(f for f in files & g_files if uses[f] <= COMMON_FILE)
        same = sorted(cells & g_cells)
        why = (["numer"] if named else []) + [f"skan {c}" for c in same] + shared
        if why:
            out.append((not named, -len(same), -len(shared), int(g[2:]), g, found[g][0], why))
    return [row[4:] for row in sorted(out)]


def paczka(a):
    with open(GLITCHES, encoding="utf-8") as f:
        rows = candidates(f.read(), a.gid.upper())
    if rows is None:
        print(f"paczka: brak otwartego wpisu {a.gid}")
        return 1
    print(f"{a.gid.upper()}: {len(rows)} kandydatów" if rows else f"{a.gid.upper()}: bez śladów zależności, sprawdź pliki w kodzie")
    for g, title, why in rows:
        print(f"- {g} · {title[:80]} · {', '.join(why)}")
    return 0


def add_paczka(sub):
    s = sub.add_parser("paczka")
    s.add_argument("gid")
    s.set_defaults(fn=paczka)
