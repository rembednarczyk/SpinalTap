# Krok: oddanie i scalenie PR-a, dziennik kontekstu (orkiestrator)

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). ADR-0122 P5 i P6. Skrypty: `tools/orkiestracja/`, opis kroków w ich nagłówkach.

## Po raporcie agenta: `pnpm oddaj`
```
ORKIESTRACJA_STOPKA="$(printf 'Co-Authored-By: …\nClaude-Session: …')" pnpm oddaj [--dry-run] <worktree> "<tytuł PR>" <plik-opisu>
```
- Stopka to dwie linie atrybucji z instrukcji sesji. Do repo nie trafia: zmienna albo `--stopka <plik w scratchpadzie>`. Bez niej skrypt nic nie robi (kod 2).
- Wynik to jedna linia: `oddaj: PR #<n> sha <pełny sha> gałąź <g> (PR nowy|istniejący; scalenie main: tak|nie trzeba; indeks: commit|bez zmian)`. Numer i sha idą do pliku stanu i do subskrypcji PR-a.
- Kod 3 to konflikt przy scaleniu main. Scalenie zostaje otwarte, a MERGE_MSG ma już wiadomość ze stopką. Rozwiąż konflikty, zrób `git add` i `git commit --no-edit`, potem ponów `oddaj`. Kod 5 to push odrzucony albo nieudany po 4 ponowieniach. Kod 6 to błąd `gh api`.
- Otwarty PR tej gałęzi zostaje, skrypt nie zakłada drugiego, więc ponowienie po poprawkach jest bezpieczne.
- `--dry-run` scala i commituje lokalnie, a push i założenie PR-a tylko wypisuje.

## Po weryfikacji: `pnpm scal`
```
pnpm scal [--dry-run] <PR> [<worktree agenta>...]
```
- Uruchamiasz w swoim checkoucie (repo bieżącego katalogu). Bieżącego ani głównego worktree skrypt nie usuwa.
- Kod 3: CI na head nie jest całe `success` albo `skipped`. Lista pokazuje nazwę, status i wynik. Brak check-runs też daje kod 3.
- Kod 4: PR sam zmienia `packages/{sim,engine,app}`, a main ruszył tam od scalenia. Wtedy `pnpm oddaj` (scala main) i czekasz na nowe CI (lekcja 10.12 o kaskadzie CI). PR samych docs i narzędzi scala się bez tej kontroli (decyzja użytkownika 12.12).
- Razem z gałęzią PR-a i gałęzią checkoutu worktree skrypt usuwa gałąź harnessu `worktree-<nazwa katalogu>`, jeśli istnieje.
- Kod 2: PR zamknięty, nie do main albo `origin/<gałąź>` różni się od head PR-a (push po CI).
- Wynik to jedna linia ze sha scalenia, liczbą zielonych check-runs, usuniętymi worktree i gałęziami. Ostrzeżenia sprzątania idą na stderr i nie zmieniają kodu.

## Dziennik kontekstu (hook `SubagentStop`)
Po każdym agencie hook dopisuje jedną linię do `~/.claude/kontekst-dziennik.md`: agent, typ, czytane na starcie wobec budżetu, tury, tokeny, linia `Kontekst: …`, opis. Zamiast `pnpm kontekst <agentId>` czytasz ostatnią linię (`tail -n 1`). Linię inną niż `Kontekst: w normie` przepisujesz jak dotąd (`docs/agenci-kroki/kontekst.md`). Linia z `błąd sondy` oznacza, że trzeba puścić `pnpm kontekst` ręcznie.
