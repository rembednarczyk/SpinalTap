# Brief: numery w wpisach changelog.d (decyzja użytkownika 13.12)

Cel: każdy wpis w `changelog.d/*.md` (poza README) ma numer, jak wymaga `changelog.d/README.md`: glitch (`G-1234`) albo ADR (`ADR-0064 etap 4`). Wg analizy z 12.12 brakuje go w ok. 217 z 452 wpisów.

Zadanie lekkie (tylko dokumentacja): bez bramek, testów, mutacji i sond.

## Jak
1. Gałąź `docs/changelog-numery` od `origin/main`, w worktree, w którym jesteś.
2. Listę wpisów bez numeru zrób jedną komendą grep (wzorzec `G-[0-9]+|ADR-[0-9]{4}`), nie własnym skryptem w Pythonie.
3. Dla każdego wpisu szukaj numeru w tej kolejności:
   - `git log --diff-filter=A --format='%H %s%n%b' -- changelog.d/<plik>` (temat i treść commitu, numer PR w temacie);
   - rejestry przez `python3 -I tools/rejestry/rej.py` (grep po treści wpisu, zamknięte glitche w `docs/glitches-archiwum*` / `docs/backlog-archiwum.md`);
   - `docs/adr/README.md`, gdy wpis pasuje do etapu ADR-u.
4. Dopisz numer w nawiasie na końcu zdania, w stylu README: `… (G-1234).` albo `… (ADR-0064 etap 4).` Nie zmieniaj reszty treści.
5. Gdy nie ma ani glitcha, ani ADR-u: dopisz numer PR `(#1234)` z commitu dodającego plik i zapisz plik na liście „tylko PR” w raporcie. Bez numeru zostaje tylko wpis, którego commit nie wskazuje PR; też na liście.
6. Edytuj narzędziem Edit (bez heredoców w Pythonie i sed na wielu plikach naraz). Gdy plików jest dużo, możesz grupować, ale każdy plik dostaje numer sprawdzony w źródle, nie zgadywany.
7. Commity małe (np. po 40–60 plików), Conventional Commits po polsku, typ `docs(changelog)`, stopka:
   ```
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
   ```
   Tylko nowe commity, bez amend/reset. Nie pushuj. Nie przełączaj gałęzi w cudzych worktree. Bez npx (gdyby trzeba, `pnpm exec`).
8. Nie ruszaj `changelog.d/README.md` ani `CHANGELOG.md` (README zmienia PR #1687).

## Koniec
Nie kończ, dopóki każdy plik nie jest rozstrzygnięty. Nie kończ tury z „czekam na wynik”.
Na końcu jedna komenda grep pokazująca liczbę wpisów bez numeru (G-/ADR-/#) przed i po.

Raport do 2500 znaków: gałąź, commity, liczby (ile G-, ile ADR-, ile tylko PR, ile bez numeru), co sprawdzone, czego nie. Lista „tylko PR” i „bez numeru” w pliku `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/changelog-id-raport.md`.
Budżet startu: 30 tys. tokenów.
