#!/usr/bin/env python3
"""Brief agenta ze stałych sekcji i pól zadania (ADR-0122 P19).

Stałe sekcje (zasady wspólne, bramki, oddanie, „nie kończ”, budżet startu z definicji roli) idą z tego pliku,
więc briefy przestają się rozjeżdżać; pola zadania (cel, wejścia, warunki z weryfikacji, narzędzia) z JSON-a.
Wzorzec: `.claude/agents/orchestrator.md`, „Szablon briefu”, i briefy orkiestratora z 12.12.
"""
import json
import os
import re
import sys

HELP = """Składa brief agenta ze stałych sekcji (zasady, bramki, oddanie, „nie kończ”, budżet startu roli) i pól zadania z JSON-a (ADR-0122 P19).

Składnia: python3 -I tools/brief/brief.py <rola> <pola.json> [--out <plik>]
Wejście: rola to plik .claude/agents/<rola>.md z linią „Budżet startu: N tys.”; pola.json (UTF-8):
  wymagane: tytul, zadanie (prefiks plików w scratchpadzie), scratchpad (pełna ścieżka), cel (tekst albo lista);
  autor i weryfikator: galaz; autor: kolizje (wynik `git merge-tree` gałęzi bazowej z każdym otwartym PR-em,
  który dotyka tych samych plików, albo „brak”; lekcja 20.12); glitch-fixer: paczka (ID glitchy zlecenia
  i co je łączy albo „sam: <wynik `rej.py paczka G-NNN`>”; decyzja 22.12); opcjonalne: baza (origin/main), wejscia, warunki, uwagi, narzedzia, sprawdz,
  pakiety (--pkgs bramek, np. "sim,app"), zasady (odstępstwa), limit_plikow (25).
  Role: autor (feature-builder, glitch-fixer, lublin-rozrost), weryfikator (change-verifier), pozostałe tylko czytają.
Wyjście: brief w Markdownie na stdout albo do --out (wtedy na stdout tylko ścieżka).
Kody: 0 brief gotowy; 2 rola bez definicji albo bez budżetu, brak pola, zły JSON albo złe argumenty."""

AUTHORS = ("feature-builder", "glitch-fixer", "lublin-rozrost")
VERIFIERS = ("change-verifier",)
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BUDGET = re.compile(r"Budżet startu:\*{0,2}\s*(\d+)\s*tys\.")


class BriefError(Exception):
    pass


def budget(role, root=ROOT):
    """Budżet startu z definicji roli (tys. tokenów); BriefError, gdy roli albo budżetu nie ma."""
    if not re.fullmatch(r"[a-z0-9-]+", role):
        raise BriefError(f"zła nazwa roli {role!r}")
    path = os.path.join(root, ".claude", "agents", f"{role}.md")
    if not os.path.isfile(path):
        known = sorted(f[:-3] for f in os.listdir(os.path.join(root, ".claude", "agents")) if f.endswith(".md"))
        raise BriefError(f"rola {role} bez definicji .claude/agents/{role}.md (są: {', '.join(known)})")
    with open(path, encoding="utf-8") as f:
        m = BUDGET.search(f.read())
    if not m:
        raise BriefError(f"definicja roli {role} nie ma linii „Budżet startu: N tys.” (to nie rola agenta z briefem)")
    return int(m.group(1))


def kind(role):
    return "autor" if role in AUTHORS else "weryfikator" if role in VERIFIERS else "czytelnik"


def items(value):
    """Pole jako lista punktów: tekst to jeden punkt, lista to punkty, brak to pusta lista."""
    if value is None:
        return []
    if isinstance(value, str):
        return [value]
    if isinstance(value, list) and all(isinstance(v, str) for v in value):
        return value
    raise BriefError("pole listy ma tekst albo listę tekstów")


def text(fields, key):
    v = fields.get(key)
    if not isinstance(v, str) or not v.strip():
        raise BriefError(f"brak pola {key} (tekst)")
    return v.strip()


def section(title, points):
    return [f"## {title}", *[f"- {p}" for p in points], ""] if points else []


def header(role, fields, tokens):
    pad = fields["scratchpad"].rstrip("/")
    report = f"`{pad}/{fields['zadanie']}-raport.md`"
    k = kind(role)
    if k == "autor":
        where = f"Gałąź `{fields['galaz']}` od `{fields.get('baza', 'origin/main')}`."
    elif k == "weryfikator":
        where = f"Gałąź do sprawdzenia `{fields['galaz']}` (własne próby we własnym worktree, gałęzi autora nie przełączasz)."
    else:
        where = "Tylko czytasz i mierzysz, kodu nie edytujesz."
    verdict = " Werdykt PRZYJĘTE albo NIE PRZYJĘTE." if k == "weryfikator" else ""
    return [f"# Brief: {fields['tytul']}", "", f"Rola: {role}. {where}{verdict} Raport: {report}. Budżet startu {tokens} tys. tokenów.", ""]


def rules(role, fields):
    """Zasady wspólne (rdzeń, git, ciężkie przebiegi, zakres) i odstępstwa z pola `zasady`."""
    out = [
        "Rdzeń `docs/agenci-zasady.md` obowiązuje w całości; sekcje `docs/agenci-kroki/` czytasz dopiero przy kroku.",
        "Tylko nowe commity, bez amend, reset i rebase. Nie pushujesz i nie otwierasz PR. Bez `git stash`.",
        "Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączasz gałęzi w cudzych worktree.",
        "Na starcie `pnpm install --offline --frozen-lockfile`. Ciężkie przebiegi przez `/home/user/bin/seki-heavy`.",
        "Czekanie jednym wywołaniem (pętla `until` albo `pnpm gates --wait`), wynik poleceń przez `tail` i `grep`, nie całe logi.",
    ]
    if kind(role) == "autor":
        limit = fields.get("limit_plikow", 25)
        out.append(f"Limit ok. {limit} plików, twardy: przy większym zakresie oddajesz spójną część z zielonymi bramkami, resztę opisujesz w raporcie.")
        out.append("Pliki edytujesz narzędziem Edit, nie heredokiem Pythona. Zmiana widoczna dla gracza: `pnpm changelog:nowy <slug> \"<linia>\"`.")
    return out + items(fields.get("zasady"))


def gates(role, fields):
    pad = fields["scratchpad"].rstrip("/")
    k = kind(role)
    if k == "czytelnik":
        return []
    if k == "weryfikator":
        return [
            "Wynik bramek autora czytasz z jego katalogu `pnpm gates` (podany w wejściach) i nie powtarzasz tego, w co nie wątpisz.",
            "Pełne testy pakietów i pełne e2e sprawdza CI (check-runy head PR-a przez `gh api`).",
        ]
    pkgs = f" --pkgs {fields['pakiety']}" if fields.get("pakiety") else ""
    out_dir = f"{pad}/{fields['zadanie']}-gates"
    return [
        f"`pnpm gates --skip test:rerun --out {out_dir}{pkgs}`, czekanie `pnpm gates --wait {out_dir}` (jedno wywołanie); katalog podajesz w raporcie.",
        "Pełne testy pakietów (`test:rerun`, `test:coverage`) i pełne e2e idą tylko w CI (decyzja użytkownika 12.12); lokalnie najwyżej jeden spec e2e zmiany.",
        "Dowód i mutacje: `pnpm dowod <test> --files <pliki> --base origin/main`, `pnpm mutate <plik.json>` (`docs/agenci-kroki/dowod.md`).",
    ]


def handoff(role, fields):
    pad = fields["scratchpad"].rstrip("/")
    out = [
        f"Odpowiedź do orkiestratora najwyżej 1,5 tys. znaków (rdzeń, „Raport”), szczegóły w `{pad}/{fields['zadanie']}-raport.md`.",
        "Trailer commitów z rdzenia (`docs/agenci-zasady.md`, „Commit”); sesja w trailerze to sesja orkiestratora.",
    ]
    if kind(role) == "autor":
        out.append("Dokumentacja (ADR „Etapy” albo „Wykonanie”, `docs/agenci-kroki/`, mapa kodu toru, wpisy `rej.py`) w ostatnim commicie `docs:`.")
        out.append("Notatka wykonania etapu ADR-u to jeden akapit w osobnej sekcji „Wykonanie” (etap, data, odstępstwa, znane ograniczenia), nie dopisek w punkcie „Decyzji”: dwa etapy dopisane do tego samego punktu kłócą się przy scaleniu.")
    if kind(role) == "weryfikator":
        out.append("Kodu gałęzi nie edytujesz; warunki do poprawki wypisujesz jako listę `warunek: …`, uwagi jako `uwaga: …`.")
    return out


NOT_DONE = "Nie kończ, dopóki każda bramka, pomiar i sprawdzenie nie da wyniku. Nie kończ tury z „czekam na wynik”."
# Analiza 16.12: pamięć podręczna agenta żyje 5 min, a koszt tury rośnie z długością przebiegu.
TURNS = ("Czekanie najwyżej 270 s w jednym wywołaniu (`pnpm czekaj`, `pnpm gates --wait` mają ten limit domyślnie), potem wołasz jeszcze raz. "
         "Po ok. 100 turach commitujesz to, co ma zielone bramki, i oddajesz raport stanu z następnym krokiem; dalszą część orkiestrator zleca nowemu przebiegowi.")
# Pomiar 16.12: czytanie plików to ok. 2/3 kosztu odczytów kontekstu.
READING = ("Czytasz deklaracje, nie pliki: `pnpm kod <plik.ts> [<nazwa>]`, `pnpm adr <numer> [<sekcja>]`; "
           "`cat` do ok. 80 linii, `Read` z `limit`, `grep` po wielu plikach najpierw `-l`.")


def build(role, fields, root=ROOT):
    """Brief w Markdownie; BriefError z powodem przy złej roli albo złych polach."""
    if not isinstance(fields, dict):
        raise BriefError("pola.json to obiekt JSON")
    tokens = budget(role, root)
    for key in ("tytul", "zadanie", "scratchpad"):
        text(fields, key)
    if not re.fullmatch(r"[a-z0-9][a-z0-9.-]*", fields["zadanie"]):
        raise BriefError("pole zadanie to prefiks plików: małe litery, cyfry, kropki i łączniki")
    if not os.path.isabs(fields["scratchpad"]):
        raise BriefError("pole scratchpad to pełna ścieżka")
    if kind(role) != "czytelnik":
        text(fields, "galaz")
    if kind(role) == "autor":
        # Lekcja 20.12: dwa etapy zlecone na te same funkcje co otwarty PR skończyły się konfliktem i drugą rundą.
        text(fields, "kolizje")
    if role == "glitch-fixer":
        # Decyzja użytkownika 22.12: jedno zlecenie bierze całą paczkę zależnych glitchy.
        package = text(fields, "paczka")
        if len(set(re.findall(r"\bG-\d+\b", package))) < 2 and not package.startswith("sam:"):
            raise BriefError("pole paczka ma co najmniej dwa ID albo „sam: <powód>”")
    goal = items(fields.get("cel"))
    if not goal:
        raise BriefError("brak pola cel (tekst albo lista)")
    lines = header(role, fields, tokens)
    lines += section("Cel", goal)
    if role == "glitch-fixer":
        lines += section("Paczka", [fields["paczka"].strip(), "Osobny commit z testem na każdy glitch; wspólna przyczyna to jeden commit z wszystkimi ID."])
    lines += section("Wejścia", items(fields.get("wejscia")))
    conditions = [f"warunek: {w}" for w in items(fields.get("warunki"))] + [f"uwaga: {u}" for u in items(fields.get("uwagi"))]
    lines += section("Warunki z weryfikacji", conditions)
    if kind(role) == "autor":
        lines += section("Kolizje z otwartymi PR-ami", [fields["kolizje"].strip()])
    lines += section("Sprawdź", items(fields.get("sprawdz")))
    lines += section("Narzędzia", items(fields.get("narzedzia")))
    lines += section("Zasady", rules(role, fields))
    lines += section("Bramki", gates(role, fields))
    lines += section("Oddanie", handoff(role, fields))
    lines += [READING, TURNS, NOT_DONE, ""]
    return "\n".join(lines)


def main(argv):
    if "--help" in argv or "-h" in argv:
        print(HELP)
        return 0
    out = None
    args = []
    i = 0
    while i < len(argv):
        if argv[i] == "--out":
            if i + 1 >= len(argv):
                return fail("--out bez ścieżki")
            out = argv[i + 1]
            i += 2
        elif argv[i].startswith("--"):
            return fail(f"nieznana opcja {argv[i]}")
        else:
            args.append(argv[i])
            i += 1
    if len(args) != 2:
        return fail(f"oczekuję <rola> <pola.json>, jest {len(args)} argumentów")
    try:
        with open(args[1], encoding="utf-8") as f:
            fields = json.load(f)
        brief = build(args[0], fields)
    except (OSError, json.JSONDecodeError) as e:
        return fail(f"nie czytam {args[1]}: {e}")
    except BriefError as e:
        return fail(str(e))
    if out is None:
        sys.stdout.write(brief)
    else:
        with open(out, "w", encoding="utf-8") as f:
            f.write(brief)
        print(out)
    return 0


def fail(reason):
    print(f"brief: {reason}", file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
