"""`rej.py show ID [--pola …]` (ADR-0122 P12): sam wpis rejestru z numerami linii źródła.

G-NNN: blok `### G-NNN` z `docs/glitches.md`, a gdy go tam nie ma, z archiwum; T-NNN: wiersz tabeli
`docs/topografia.md`; B-N: pozycja N sekcji „Następne” z `docs/backlog.md`. `--pola status,klucze`
zostawia linie „- Pole: …” glitcha albo kolumny wiersza topografii, których nazwa zaczyna się od
podanej (bez wielkości liter i polskich znaków). Wynik: nagłówek `ID plik:od-do`, potem
`linia: treść`. Kod 1, gdy wpisu nie ma.
"""
import re
import unicodedata

GLITCH_FILES = ("docs/glitches.md", "docs/glitches-archiwum.md")
TOPO = "docs/topografia.md"
BACKLOG = "docs/backlog.md"
HEADING = re.compile(r"^#{1,3} ")

# Pomoc całego rej.py (ADR-0122 P11): tu, bo rej.py stoi przy limicie 500 linii.
HELP = """Rejestry glitchy, topografii i backlogu: indeks, odczyt wpisu, zapisy jednym poleceniem.
Użycie: python3 -I tools/rejestry/rej.py <polecenie> … (pnpm rej:index = polecenie index)
  index [--dzis D.MM] [--stdout]   przelicza docs/rejestry-indeks.md (z --stdout drukuje)
  show ID [--pola status,klucze]   sam wpis G-NNN (rejestr i archiwum), T-NNN albo B-N, z numerami linii
  paczka G-NNN                     otwarte glitche, które mogą zależeć od podanego, z powodem (decyzja 22.12)
  g-new, g-keys, g-status, g-note, g-archive, g-sieve, t-new, t-append, b-append, replace, normalize:
                                   zapisy rejestru, składnia w nagłówku rej.py
  g-dup [--dni 3]                  numery G i T z różnymi tytułami w gałęziach origin/* z 3 dni (G-1822)
Numer g-new i t-new: najwyższy z bieżących plików i gałęzi origin/* + 1, tak świeży jak ostatni git fetch.
Wejście: docs/glitches.md, docs/glitches-archiwum.md, docs/topografia.md, docs/backlog.md, docs/decyzje.md
  w bieżącym katalogu (uruchamiaj z katalogu repozytorium).
Wyjście: jedna linia wyniku zapisu; show: „ID plik:od-do”, potem „linia: treść”.
Kody: 0 gotowe, 1 brak wpisu (show, paczka), zdublowany numer (g-dup) albo błąd zapisu, 2 zły argument."""


def fold(s):
    """Małe litery bez polskich znaków: „Ważność” → „waznosc”."""
    s = s.replace("ł", "l").replace("Ł", "L")
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower().strip()


def lines_of(path):
    try:
        with open(path, encoding="utf-8") as f:
            return f.read().split("\n")
    except FileNotFoundError:
        return []


def wanted(label, pola):
    return not pola or any(fold(label).startswith(p) for p in pola)


def glitch(gid, pola):
    for path in GLITCH_FILES:
        lines = lines_of(path)
        head = re.compile(rf"^### {re.escape(gid)}(?!\d)")
        start = next((i for i, l in enumerate(lines) if head.match(l)), None)
        if start is None:
            continue
        end = start + 1
        while end < len(lines) and not HEADING.match(lines[end]):
            end += 1
        while end > start + 1 and not lines[end - 1].strip():
            end -= 1
        body = [(i + 1, lines[i]) for i in range(start + 1, end)]
        if pola:
            body = [(n, l) for n, l in body if (m := re.match(r"^- ([^:]+):", l)) and wanted(m.group(1), pola)]
        return path, start + 1, end, [(start + 1, lines[start])] + body
    return None


def topo(tid, pola):
    lines = lines_of(TOPO)
    header = []
    for i, line in enumerate(lines):
        if line.startswith("| ID |"):
            header = [c.strip() for c in line.strip().strip("|").split("|")]
        if re.match(rf"^\| {re.escape(tid)} \|", line):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if not pola:
                return TOPO, i + 1, i + 1, [(i + 1, line)]
            names = header if len(header) == len(cells) else [f"kolumna {k + 1}" for k in range(len(cells))]
            picked = [f"{n}: {c}" for n, c in zip(names, cells) if wanted(n, pola)]
            return TOPO, i + 1, i + 1, [(i + 1, f"{tid} · " + " · ".join(picked))]
    return None


def backlog(bid, _pola):
    lines = lines_of(BACKLOG)
    n = bid.split("-", 1)[1]
    section = False
    for i, line in enumerate(lines):
        if line.startswith("## "):
            section = line.startswith("## Następne")
        if section and line.startswith(f"{n}. "):
            end = i + 1
            while end < len(lines) and lines[end].startswith("   "):
                end += 1
            return BACKLOG, i + 1, end, [(k + 1, lines[k]) for k in range(i, end)]
    return None


KINDS = ((re.compile(r"^G-\d+$"), glitch), (re.compile(r"^T-\d+$"), topo), (re.compile(r"^B-\d+$"), backlog))


def show(a):
    """Drukuje wpis; kod 1 dla nieznanego ID albo złej postaci ID."""
    rid = a.id.upper()
    pola = [fold(p) for p in (a.pola or "").split(",") if p.strip()]
    fn = next((f for rx, f in KINDS if rx.match(rid)), None)
    hit = fn(rid, pola) if fn else None
    if hit is None:
        why = "brak wpisu" if fn else "ID nie w postaci G-NNN, T-NNN ani B-N"
        print(f"show: {why} {a.id}")
        return 1
    path, start, end, rows = hit
    print(f"{rid} {path}:{start}-{end}" if end > start else f"{rid} {path}:{start}")
    for n, line in rows:
        print(f"{n}: {line}")
    return 0
