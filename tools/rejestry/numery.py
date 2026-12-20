"""Numery G-NNN i T-NNN ponad gałęziami (G-1822): `g-new` i `t-new` biorą najwyższy numer z bieżących plików
i z gałęzi `origin/*`, a `g-dup` wypisuje numer z różnymi tytułami w dwóch gałęziach.

Rejestr orkiestratora żyje na swojej gałęzi, PR-y na swoich: najwyższy numer samego bieżącego katalogu dał 20.12
dwa zdublowane numery (G-1544 z #1944 przy #1881, G-1817). Narzędzie nie fetchuje: numer jest tak świeży jak
ostatni `git fetch` (robi go orkiestrator). Bez gita albo poza repo zostaje numer z bieżących plików i ostrzeżenie
na stderr. Gałęzie dzielą zwykle te same pliki, więc treść czyta się raz na blob (`git cat-file`).
"""
import collections
import difflib
import re
import subprocess
import sys
import time

FILES = {"G": ("docs/glitches.md", "docs/glitches-archiwum.md"), "T": ("docs/topografia.md",)}
# Nagłówek wpisu G i wiersz tabeli T: numer i tytuł (dla T kolumna miejsca).
ENTRY = {"G": re.compile(rb"^### G-(\d{3,}) +(.*)$", re.M), "T": re.compile(rb"^\| T-(\d{3,}) \| *([^|\n]*?) *\|", re.M)}
# Podobieństwo tytułów w słowach, od którego to ten sam wpis po przeredagowaniu (G-1104: „veh-koziol-hi” zamiast
# „veh-cyber-hi”, G-1117: dopisany koniec), a nie dwa wpisy pod jednym numerem (G-980: zero wspólnych słów).
SAME_TITLE = 0.5
# Gałęzie starsze niż tyle dni `g-dup` pomija: stare porzucone gałęzie niosą kolizje sprzed miesiąca (G-966).
FRESH_DAYS = 3


def git(args, data=b""):
    return subprocess.run(["git", *args], input=data, capture_output=True, check=True).stdout


def remote_entries(prefix, since=None):
    """{numer: {tytuł: {gałąź}}} z gałęzi `origin/*` (bez origin/HEAD); `since`: tylko gałęzie z commitem
    od tej chwili (sekundy epoki). Bez gita albo poza repo: OSError albo CalledProcessError."""
    refs = []
    for ln in git(["for-each-ref", "--format=%(committerdate:unix) %(refname:short)", "refs/remotes/origin"]).decode().splitlines():
        when, ref = ln.split(" ", 1)
        if ref != "origin/HEAD" and ref != "origin" and (since is None or int(when) >= since):
            refs.append(ref)
    asks = [(ref, path) for ref in refs for path in FILES[prefix]]
    found = git(["cat-file", "--batch-check=%(objectname) %(objecttype)"], "".join(f"{r}:{p}\n" for r, p in asks).encode())
    owners = collections.defaultdict(set)
    for (ref, _), ln in zip(asks, found.decode().splitlines()):
        sha, kind = ln.rsplit(" ", 1)
        if kind == "blob":
            owners[sha].add(ref)
    out = git(["cat-file", "--batch"], "".join(s + "\n" for s in owners).encode())
    entries = collections.defaultdict(lambda: collections.defaultdict(set))
    at = 0
    while at < len(out):
        nl = out.index(b"\n", at)
        sha, _, size = out[at:nl].decode().split()
        body = out[nl + 1 : nl + 1 + int(size)]
        at = nl + 2 + int(size)
        for m in ENTRY[prefix].finditer(body):
            entries[int(m.group(1))][" ".join(m.group(2).decode().split())].update(owners[sha])
    return entries


def next_number(prefix, *texts):
    nums = [int(n) for t in texts for n in re.findall(r"\b" + prefix + r"-(\d{3,})\b", t)]
    try:
        nums.extend(remote_entries(prefix))
    except (OSError, subprocess.CalledProcessError):
        print(f"uwaga: numer {prefix} tylko z bieżących plików (brak gita albo katalog poza repo, gałęzie origin/* nie sprawdzone)", file=sys.stderr)
    return f"{prefix}-{max(nums) + 1:03d}"


def same(a, b):
    return difflib.SequenceMatcher(None, a.split(), b.split()).ratio() >= SAME_TITLE


def duplicates(prefix, days=FRESH_DAYS, now=None):
    """Linie „G-NNN: „tytuł” (gałęzie) ≠ „tytuł” (gałęzie)” dla numerów z niepodobnymi tytułami w gałęziach
    `origin/*` z commitem z ostatnich `days` dni."""
    since = (time.time() if now is None else now) - days * 86400
    lines = []
    for num, titles in sorted(remote_entries(prefix, since).items()):
        names = list(titles)
        if all(same(a, b) for i, a in enumerate(names) for b in names[i + 1 :]):
            continue
        parts = []
        for name in names:
            refs = sorted(titles[name])
            more = f" +{len(refs) - 2}" if len(refs) > 2 else ""
            parts.append(f"„{name[:60]}” ({', '.join(refs[:2])}{more})")
        lines.append(f"{prefix}-{num:03d}: " + " ≠ ".join(parts))
    return lines


def g_dup(a):
    try:
        lines = duplicates("G", a.dni) + duplicates("T", a.dni)
    except (OSError, subprocess.CalledProcessError) as e:
        sys.exit(f"g-dup: git niedostępny albo katalog poza repo ({e})")
    for ln in lines:
        print(ln)
    print(f"g-dup: {len(lines)} numerów z różnymi tytułami w gałęziach origin/* z {a.dni:g} dni (stan ostatniego fetch)")
    return 1 if lines else 0


def add_parser(sub):
    s = sub.add_parser("g-dup")
    s.add_argument("--dni", type=float, default=FRESH_DAYS)
    s.set_defaults(fn=g_dup)
