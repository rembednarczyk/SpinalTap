#!/usr/bin/env python3
"""Rejestry glitchy, topografii i backlogu bez skryptów pisanych od nowa (backlog 13.11, punkt 1).

Uruchamiaj z katalogu repozytorium: `python3 -I tools/rejestry/rej.py <polecenie> ...`.
Numer nadaje narzędzie: najwyższy w rejestrze i archiwum oraz w gałęziach origin/* + 1 (G-1822, `numery.py`;
tak świeży jak ostatni `git fetch`). Każde polecenie zmienia tylko swój wpis i drukuje jedną linię wyniku.

  g-new TYTUŁ --waznosc S3 --zasieg ... --opis ... --status ... --pakiet ... [--test ...] [--klucze ...]
  g-keys G-NNN KLUCZE             linia „Klucze skanu:”: „rodzaj komórka x,z; ...” (jak w bazie skanu)
  g-sieve [--ref origin/main]     otwarte wpisy z kluczami, których nie ma już w bazie skanu gałęzi
  g-status G-NNN NOWY             status: „NOWY; wcześniej: <stary>”
  g-note G-NNN TEKST              dopisek „- TEKST” na końcu wpisu
  g-archive G-NNN PR              przenosi wpis do archiwum, status „naprawione (data, PR scalony)”
  g-dup [--dni 3]                 numery G i T z różnymi tytułami w gałęziach origin/* (kod 1, gdy są)
  t-new KOMÓRKA... (5 komórek po numerze: gdzie | w grze | w Lublinie | rodzaj | status)
  t-append T-NNN TEKST            dopisek na końcu ostatniej komórki wiersza
  b-append ZNACZNIK TEKST         dopisek na końcu pozycji backlogu zawierającej ZNACZNIK
  replace PLIK STARY NOWY         jedna dokładna zamiana (musi wystąpić dokładnie raz)
  index [--dzis D.MM] [--stdout]  zapisuje docs/rejestry-indeks.md (ADR-0121 (a)); data odniesienia „Teraz”
                                  z argumentu albo z najnowszej daty decyzji, nie z zegara
  normalize                       pierwsze słowo statusu glitchy do zbioru zamkniętego (STATUSES), idempotentne
  show ID [--pola a,b]            sam wpis G-NNN, T-NNN albo B-N z numerami linii (ADR-0122 P12, `show.py`)

Status glitcha zaczyna się od jednej wartości ze zbioru STATUSES (`g-new --status`, `g-status` odrzucają inne).
Każde polecenie zapisu przelicza indeks, więc wpis i indeks idą w tym samym commicie.
"""
import argparse
import datetime
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # `-I` pomija katalog skryptu
from show import HELP, show  # noqa: E402
from numery import add_parser, next_number  # noqa: E402
from paczka import add_paczka  # noqa: E402


GLITCHES = "docs/glitches.md"
ARCHIVE = "docs/glitches-archiwum.md"
TOPO = "docs/topografia.md"
BACKLOG = "docs/backlog.md"
DECISIONS = "docs/decyzje.md"
INDEX = "docs/rejestry-indeks.md"
NEW_BEFORE = "### G-132 Smoke"
# Zbiór zamknięty statusów otwartego glitcha (ADR-0121 (a)); zamknięcie to `g-archive`, nie status.
STATUSES = ("zgłoszone", "potwierdzone", "w naprawie", "w PR", "częściowo", "zablokowane", "później", "odłożone", "duplikat")
STATUS = re.compile(r"^(" + "|".join(re.escape(s) for s in STATUSES) + r")(?![^\s;,:(])")
# Odmiany pierwszego słowa sprzed zbioru → status ze zbioru (`normalize`); reszta zostaje do decyzji człowieka.
VARIANTS = ((re.compile(r"^(nowy|nowe|otwarte|otwarty)(?![^\s;,:(])"), "zgłoszone"), (re.compile(r"^(?=część\s)"), "częściowo; "))


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def today():
    d = datetime.date.today()
    return f"{d.day}.{d.month:02d}"


def check_status(value):
    if not STATUS.match(value):
        sys.exit(f"status „{value[:40]}” spoza zbioru; dozwolone na początku: {', '.join(STATUSES)} (np. „w PR #123”, „zgłoszone (12.12)”)")


def entry(text, gid):
    # A record ends at a blank line or at the next heading, so a record without a blank line after it takes nobody else's.
    m = re.search(r"^### " + re.escape(gid) + r" [^\n]*\n(?:(?!#{2,3} )[^\n]+\n)*\n?", text, re.M)
    if not m:
        sys.exit(f"brak wpisu {gid}")
    return m


def g_new(a):
    check_status(a.status)
    g, arch = read(GLITCHES), read(ARCHIVE)
    gid = next_number("G", g, arch)
    lines = [f"### {gid} {a.tytul}", f"- Ważność: {a.waznosc} · Zasięg: {a.zasieg}", f"- Opis: {a.opis}", f"- Status: {a.status}", f"- Pakiet właściciela: {a.pakiet}"]
    if a.test:
        lines.append(f"- Test przyjęcia: {a.test}")
    if a.klucze:
        lines.append(f"- Klucze skanu: {norm_keys(a.klucze)}")
    if NEW_BEFORE not in g:
        sys.exit(f"brak znacznika {NEW_BEFORE}")
    write(GLITCHES, g.replace(NEW_BEFORE, "\n".join(lines) + "\n\n" + NEW_BEFORE, 1))
    print(gid)


BASELINE = "tools/glitch-scan/test/baseline"
KEY = re.compile(r"^([a-z0-9-]+) ([a-z0-9-]+-\d+-\d+) (-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?)$")


def norm_keys(text):
    """„rodzaj komórka x,z; ...” w zapisie bazy skanu (minus typograficzny na zwykły), albo błąd."""
    keys = [k.strip().replace("\u2212", "-") for k in text.split(";") if k.strip()]
    bad = [k for k in keys if not KEY.match(k)]
    if bad:
        sys.exit(f"klucz nie w formacie „rodzaj komórka x,z”: {bad[0]}")
    return "; ".join(keys)


def g_keys(a):
    g = read(GLITCHES)
    m = entry(g, a.gid)
    block = m.group(0)
    line = f"- Klucze skanu: {norm_keys(a.klucze)}"
    k = re.search(r"^- Klucze skanu: [^\n]*$", block, re.M)
    if k:
        new = block[: k.start()] + line + block[k.end() :]
    else:
        s = re.search(r"^- Status: [^\n]*$", block, re.M)
        at = s.end() if s else block.index("\n")
        new = block[:at] + "\n" + line + block[at:]
    write(GLITCHES, g[: m.start()] + new + g[m.end() :])
    print(f"{a.gid} klucze")


def baseline(ref):
    """Miejsca bazy skanu z gałęzi `ref` (domyślnie origin/main; gałąź rejestrów jej nie śledzi), po rodzaju:
    siatka z nagłówka pliku („grid 10 m (x,z = the square's corner…)”: róg kwadratu, „grid 1 m (x,z rounded)”:
    zaokrąglenie) i zbiór „komórka x,z” bez liczby trafień po miejscu."""
    import subprocess

    def git(*args):
        return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout

    kinds = {}
    for path in git("ls-tree", "--name-only", f"{ref}:{BASELINE}").split():
        if not path.endswith(".txt"):
            continue
        grid, floor, places = None, False, set()
        for ln in git("show", f"{ref}:{BASELINE}/{path}").splitlines():
            if ln.startswith("#"):
                h = re.search(r"grid (\d+(?:\.\d+)?) m", ln)
                if h:
                    grid, floor = float(h.group(1)), "corner" in ln
            elif ln.strip():
                places.add(" ".join(ln.split()[:2]))
        kinds[path[:-4]] = (grid, floor, places)
    return kinds


def snapped(v, grid, floor):
    """Współrzędna klucza wpisu na siatce bazy, zapisana jak w bazie (bez „.0”)."""
    import math

    if not grid:
        return v
    x = (math.floor(float(v) / grid) if floor else round(float(v) / grid)) * grid
    return str(int(x)) if x == int(x) else str(x)


def still_there(key, kinds):
    """Czy miejsce klucza wpisu („rodzaj komórka x,z”, z dopiskiem w nawiasie albo bez) jest w bazie."""
    m = re.match(r"(\S+) (\S+) (-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)", key)
    if not m or m.group(1) not in kinds:
        return False
    kind, cell, x, z = m.groups()
    grid, floor, places = kinds[kind]
    return f"{cell} {snapped(x, grid, floor)},{snapped(z, grid, floor)}" in places


def g_sieve(a):
    kinds = baseline(a.ref)
    for m in re.finditer(r"^### (G-\d+) ([^\n]*)\n((?:[^\n]+\n)*)", read(GLITCHES), re.M):
        gid, title, body = m.groups()
        st = re.search(r"^- Status: ([^\n]*)$", body, re.M)
        k = re.search(r"^- Klucze skanu: ([^\n]*)$", body, re.M)
        if not k or (st and st.group(1).startswith(("w PR", "duplikat"))):
            continue
        keys = [x.strip() for x in re.sub(r"\([^)]*\)", "", k.group(1)).split(";") if x.strip()]
        gone = [x for x in keys if not still_there(x, kinds)]
        if gone:
            tag = "wszystkie zniknęły" if len(gone) == len(keys) else f"zniknęło {len(gone)} z {len(keys)}"
            print(f"{gid} {tag}: {'; '.join(gone)} | {title[:60]}")


def g_status(a):
    check_status(a.nowy)
    g = read(GLITCHES)
    m = entry(g, a.gid)
    block = m.group(0)
    s = re.search(r"^- Status: ([^\n]*)$", block, re.M)
    if not s:
        sys.exit(f"{a.gid}: brak linii Status")
    new = block[: s.start()] + f"- Status: {a.nowy}; wcześniej: {s.group(1)}" + block[s.end() :]
    write(GLITCHES, g[: m.start()] + new + g[m.end() :])
    print(f"{a.gid} status")


def g_note(a):
    g = read(GLITCHES)
    m = entry(g, a.gid)
    block = m.group(0).rstrip("\n") + f"\n- {a.tekst}\n" + ("\n" if m.group(0).endswith("\n\n") else "")
    write(GLITCHES, g[: m.start()] + block + g[m.end() :])
    print(f"{a.gid} dopisek")


def g_archive(a):
    g, arch = read(GLITCHES), read(ARCHIVE)
    m = entry(g, a.gid)
    block = m.group(0).replace("- Status: ", f"- Status: naprawione ({today()}, {a.pr} scalony); wcześniej: ", 1).rstrip("\n") + "\n\n"
    i = arch.index("### G-")
    write(ARCHIVE, arch[:i] + block + arch[i:])
    write(GLITCHES, g[: m.start()] + g[m.end() :])
    print(f"{a.gid} → archiwum")


def t_new(a):
    if len(a.komorki) != 5:
        sys.exit("t-new: 5 komórek (gdzie | w grze | w Lublinie | rodzaj | status)")
    t = read(TOPO)
    tid = next_number("T", t)
    lines = t.split("\n")
    last = max(k for k, l in enumerate(lines) if re.match(r"^\| T-\d{3,} \|", l))
    lines.insert(last + 1, f"| {tid} | " + " | ".join(a.komorki) + " |")
    write(TOPO, "\n".join(lines))
    print(tid)


def t_append(a):
    lines = read(TOPO).split("\n")
    hits = [k for k, l in enumerate(lines) if l.startswith(f"| {a.tid} |")]
    if len(hits) != 1:
        sys.exit(f"{a.tid}: {len(hits)} wierszy")
    k = hits[0]
    lines[k] = lines[k].rstrip()[:-1].rstrip() + f" {a.tekst} |"
    write(TOPO, "\n".join(lines))
    print(f"{a.tid} dopisek")


def b_append(a):
    lines = read(BACKLOG).split("\n")
    hits = [k for k, l in enumerate(lines) if l.startswith("- ") and a.znacznik in l]
    if len(hits) != 1:
        sys.exit(f"backlog: {len(hits)} pozycji z „{a.znacznik}”")
    lines[hits[0]] = lines[hits[0]].rstrip() + " " + a.tekst
    write(BACKLOG, "\n".join(lines))
    print("backlog dopisek")


def replace(a):
    t = read(a.plik)
    n = t.count(a.stary)
    if n != 1:
        sys.exit(f"{a.plik}: {n} wystąpień")
    write(a.plik, t.replace(a.stary, a.nowy, 1))
    print(f"{a.plik} zamiana")


def normalize(a):
    """Pierwsze słowo statusu odmiany (VARIANTS) na status ze zbioru; treść i historia wpisu bez zmian."""
    changed, left = 0, []

    def fix(m):
        nonlocal changed
        block = m.group(0)
        s = re.search(r"^- Status: ([^\n]*)$", block, re.M)
        if not s:
            return block
        for rx, to in VARIANTS:
            if rx.match(s.group(1)):
                changed += 1
                return block[: s.start(1)] + rx.sub(to, s.group(1), count=1) + block[s.end(1) :]
        if not STATUS.match(s.group(1)):
            left.append(f"{m.group(1)}: {cut(s.group(1), 70)}")
        return block

    write(GLITCHES, re.sub(BLOCK, fix, read(GLITCHES)))
    print(f"normalize: {changed} zmienionych, {len(left)} poza zbiorem")
    for x in left:
        print(f"  {x}")


def cut(s, n):
    s = s.strip()
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


# Wpis glitcha do następnego nagłówka „## ” albo „### ”: ID, tytuł, treść.
BLOCK = re.compile(r"^### (G-\d+) ([^\n]*)\n((?:(?!#{2,3} )[^\n]*\n?)*)", re.M)
DATE = re.compile(r"(?<![\d.,])(\d{1,2})\.(\d{1,2})(?!\d|\.\d)")


def dates(text):
    out = []
    for d, m in DATE.findall(text):
        try:
            out.append(datetime.date(2001, int(m), int(d)))
        except ValueError:
            pass
    return out


def days_back(ref, d):
    """Ile dni przed `ref` leży data bez roku (przełom roku: data „w przyszłości” to rok wcześniej)."""
    n = (ref - d).days
    return n + 365 if n < 0 else n


def read_opt(path):
    try:
        return read(path)
    except FileNotFoundError:
        return ""


def glitch_lines(text):
    """(linia indeksu, status, ważność) każdego wpisu `### G-`."""
    out = []
    for m in re.finditer(BLOCK, text):
        gid, title, body = m.groups()
        st = re.search(r"^- Status: ([^\n]*)$", body, re.M)
        raw = st.group(1) if st else ""
        s = STATUS.match(raw)
        status = s.group(1) if s else "? " + cut(raw, 24)
        if status == "w PR":
            pr = re.match(r"w PR (#\d+)", raw)
            status += " " + pr.group(1) if pr else ""
        w = re.search(r"Ważność: (S\d)", body) or re.search(r"\b(S[1-4])\b", raw)
        sev = w.group(1) if w else "S?"
        p = re.search(r"^- Pakiet właściciela: ([^\n]*)$", body, re.M)
        pkg = cut(p.group(1), 40) if p else "?"
        out.append((f"- {gid} · {sev} · {status} · {pkg} · {cut(title, 80)}", status, sev))
    return out


def backlog_lines(text):
    m = re.search(r"^## Następne\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    items = re.findall(r"^(\d+)\. \*\*(.+?)\*\*", m.group(1), re.M) if m else []
    return [f"- {n}. {cut(b.rstrip(':'), 140)}" for n, b in items]


def decision_items(text):
    """(data, pogrubiony początek) każdego wpisu „- **…**”; data to najpóźniejsza z pogrubienia albo pierwsza z wpisu."""
    out = []
    for line in text.splitlines():
        m = re.match(r"- \*\*(.+?)\*\*", line)
        if m:
            ds = dates(m.group(1)) or dates(line)[:1]
            out.append((max(ds) if ds else None, cut(m.group(1).rstrip(":"), 120)))
    return out


def topo_lines(text):
    out = []
    for line in text.splitlines():
        if re.match(r"^\| T-\d{3,} \|", line):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            status = re.split(r" \(|;|:", cells[-1], maxsplit=1)[0] if len(cells) > 2 else ""
            out.append(f"- {cells[0]} · {cut(cells[1], 80)} · {cut(status, 60) or '?'}")
    return out


def build_index(today=None):
    glitches = glitch_lines(read_opt(GLITCHES))
    backlog = backlog_lines(read_opt(BACKLOG))
    decisions = decision_items(read_opt(DECISIONS))
    known = [d for d, _ in decisions if d]
    ref = dates(today)[0] if today else (max(known) if known else None)
    fmt = lambda d: f"{d.day}.{d.month:02d}" if d else "?"
    dec = [f"- {fmt(d)} · {b}" for d, b in decisions]
    fresh = sorted((days_back(ref, d), k) for k, (d, _) in enumerate(decisions) if d and ref and days_back(ref, d) < 7)
    recent = [dec[k] for _, k in fresh]
    work = [l for l, s, _ in glitches if s.startswith(("w naprawie", "w PR"))]
    severe = [l for l, s, w in glitches if w in ("S1", "S2") and s in ("zgłoszone", "potwierdzone")]
    now = [
        "## Teraz",
        "",
        f"Glitche w naprawie i w PR ({len(work)}):",
        *work,
        "",
        f"Glitche S1–S2 zgłoszone i potwierdzone ({len(severe)}):",
        *severe,
        "",
        "Backlog „Następne”:",
        *backlog,
        "",
        f"Decyzje z 7 dni do {fmt(ref)} ({len(recent)}):",
        *recent,
    ]
    head = [
        "# Indeks rejestrów",
        "",
        "Plik generowany (`python3 -I tools/rejestry/rej.py index`, ADR-0121 (a)), nie edytuj: każde polecenie zapisu `rej.py` przelicza go w tym samym commicie.",
        "Na starcie sesji czytaj tylko sekcję „Teraz”; pełne wpisy grepem po ID w `docs/glitches.md`, `docs/backlog.md`, `docs/decyzje.md`, `docs/topografia.md`.",
        "",
    ]
    topo = topo_lines(read_opt(TOPO))
    rest = [
        "",
        f"## Glitche ({len(glitches)}: ID · ważność · status · pakiet · tytuł)",
        "",
        *[l for l, _, _ in glitches],
        "",
        "## Backlog „Następne”",
        "",
        *backlog,
        "",
        f"## Decyzje ({len(dec)}: data · początek wpisu)",
        "",
        *dec,
        "",
        f"## Topografia ({len(topo)}: ID · miejsce · status)",
        "",
        *topo,
    ]
    return "\n".join(head + now + rest) + "\n"


def index(a):
    text = build_index(a.dzis)
    if a.stdout:
        sys.stdout.write(text)
        return
    write(INDEX, text)
    print(f"{INDEX} zapisany")


WRITES = ("g-new", "g-keys", "g-status", "g-note", "g-archive", "t-new", "t-append", "b-append", "replace", "normalize")


def main():
    if {"-h", "--help"} & set(sys.argv[1:]):
        print(HELP)
        return
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("g-new")
    s.add_argument("tytul")
    for f in ("waznosc", "zasieg", "opis", "status", "pakiet"):
        s.add_argument("--" + f, required=True)
    s.add_argument("--test")
    s.add_argument("--klucze")
    s.set_defaults(fn=g_new)
    s = sub.add_parser("g-keys")
    s.add_argument("gid")
    s.add_argument("klucze")
    s.set_defaults(fn=g_keys)
    s = sub.add_parser("g-sieve")
    s.add_argument("--ref", default="origin/main")
    s.set_defaults(fn=g_sieve)
    s = sub.add_parser("g-status")
    s.add_argument("gid")
    s.add_argument("nowy")
    s.set_defaults(fn=g_status)
    s = sub.add_parser("g-note")
    s.add_argument("gid")
    s.add_argument("tekst")
    s.set_defaults(fn=g_note)
    s = sub.add_parser("g-archive")
    s.add_argument("gid")
    s.add_argument("pr")
    s.set_defaults(fn=g_archive)
    add_parser(sub)
    add_paczka(sub)
    s = sub.add_parser("t-new")
    s.add_argument("komorki", nargs="+")
    s.set_defaults(fn=t_new)
    s = sub.add_parser("t-append")
    s.add_argument("tid")
    s.add_argument("tekst")
    s.set_defaults(fn=t_append)
    s = sub.add_parser("b-append")
    s.add_argument("znacznik")
    s.add_argument("tekst")
    s.set_defaults(fn=b_append)
    s = sub.add_parser("replace")
    s.add_argument("plik")
    s.add_argument("stary")
    s.add_argument("nowy")
    s.set_defaults(fn=replace)
    s = sub.add_parser("index")
    s.add_argument("--dzis", help="data odniesienia „Teraz” D.MM (domyślnie najnowsza data decyzji)")
    s.add_argument("--stdout", action="store_true", help="drukuje indeks zamiast zapisu (test aktualności)")
    s.set_defaults(fn=index)
    s = sub.add_parser("normalize")
    s.set_defaults(fn=normalize)
    s = sub.add_parser("show")
    s.add_argument("id")
    s.add_argument("--pola")
    s.set_defaults(fn=show)
    a = p.parse_args()
    code = a.fn(a)
    if a.cmd in WRITES:
        write(INDEX, build_index())
    sys.exit(code or 0)


if __name__ == "__main__":
    main()
