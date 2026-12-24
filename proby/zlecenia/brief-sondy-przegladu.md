# Brief: sondy przeglądu jako narzędzia (`pnpm reach:equal`, `pnpm ring:edge`)

Decyzja użytkownika z 12.12 (docs/decyzje.md, „Przeglądy i dokumentacja tańsze w tokenach”, punkt 1). Każdy krok ADR-0115 przegląda weryfikator i kurator, a każdy z nich pisał od zera tę samą sondę. Ten brief zamienia dwie sondy w narzędzia repo, żeby przegląd był jednym poleceniem z czytelnym wynikiem.

## Start
- Gałąź `chore/process-sondy-przegladu` od `origin/main`.
- Przeczytaj:
  - `docs/agenci-zasady.md` (zasady, bramki, raport; nowa zasada testu granicy progu);
  - wzory sond w scratchpadzie (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): `v1632-probe/` i rozdział 1 `v1632-raport.md` (sonda równości), `topo-k1632-probe/topo-k1632-edge.py`, `edge.txt` i rozdział 2 `k1632-raport.md` (sonda krawędzi);
  - `tools/` (istniejące narzędzia i ich testy, np. `tools/glitch-scan`, `tools/osm-import`), `package.json` (skrypty), ADR-0115 (kafle, `CONTENT_REACH`, `LANDMARK_CONTEXT`).
- Zasady pracy: tylko nowe commity, bez amend i reset; nie pushuj; Conventional Commits po polsku ze stopką `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`; nie używaj `npx`, narzędzia repo przez `pnpm exec`; testy z katalogu głównego worktree; ciężkie przez `/home/user/bin/seki-heavy`; nie przełączaj gałęzi w cudzych worktree; bez `git stash`; `rm` tylko z pełną ścieżką.

## Zakres
1. **`pnpm reach:equal <ref> [--points …] [--steps N]`**: porównuje bieżące drzewo z refem (worktree refa w katalogu tymczasowym albo pamięć podręczna wyniku refa, jak `shots:compare --work`). Per chunk w punktach (domyślnie START, QUAY, Krakowskie, Stare Miasto, Podzamcze, Nabrzeże): meble (`WORLD_STREET_PROPS`), bariery, latarnie, `gamePropsOf`, `parkedCarsOf`; świat po `setup` i po N krokach, `stateHash`; zapytania komórek na siatce (furniture, body, clearance, drzwi, footprint, barrierBlocked, bench). Chunk liczony sam w świeżym grafie modułów, w co najmniej dwóch kolejnościach. Wynik: jedna linia „równe” albo lista różnic (chunk, czytelnik, pierwszy różny element) i kod wyjścia różny od zera.
2. **`pnpm ring:edge [<ref>]`**: odczyty renderera wokół rysowanych chunków (słupy, zabytki `LANDMARK_CONTEXT`, inne zasięgi z `mapcity/map-reach.ts`) na siatce trafiają tylko w kafle pierścienia z `CONTENT_REACH`; wynik: liczba braków per punkt (oczekiwane 0) i lista braków.
3. **Testy w `tools/…/test`** (dopisz do istniejącego pliku, jeśli pasuje; nowy plik tylko z uzasadnieniem, bo przesuwa shardy): na małym wejściu albo fixture. Mutacje: sztucznie zmieniony mebel w jednym chunku daje różnicę w `reach:equal`; wiersz `CONTENT_REACH` bez kafla stykającego się daje brak w `ring:edge`. Czas testów krótki.
4. **Dokumentacja:** opis obu poleceń w `docs/agenci-zasady.md` (lista „Narzędzia zamiast skryptów pisanych od nowa”), w `.claude/agents/change-verifier.md` i `.claude/agents/topography-curator.md` (krok ADR-0115: najpierw `reach:equal origin/main` i `ring:edge`, własne sondy tylko na to, czego narzędzia nie obejmują). Wpis backlogu „Sondy przeglądu jako narzędzia” w sekcji „Usprawnienia procesu” zamknij dopiskiem z hashem, ostatnim commitem `docs:` na gałęzi (zasada 12.12).
5. **Sprawdzenie na żywo:** `reach:equal origin/main` na main daje „równe”; na gałęzi z wprowadzoną różnicą (tymczasowa zmiana jednego mebla, cofnięta) daje różnicę. `ring:edge` na main daje 0 braków. Czas obu poleceń w raporcie.
6. **Limit:** ok. 10 plików. Bez zmian w `packages/*/src` (tylko odczyt przez publiczne funkcje); jeśli czegoś brakuje w API, opisz to w raporcie zamiast zmieniać pakiet.

**Wzorce:** test charakteryzacyjny i golden master (M. Feathers, „Working Effectively with Legacy Code”), porównanie różnicowe dwóch wersji (differential testing, McKeeman 1998). Opisz różnice w raporcie (np. porównanie z refem zamiast zapisanego złotego pliku).

## Bramki
typecheck, lint, depcheck, `pnpm test:related` dla zmienionych plików, testy nowych narzędzi, `tools/code-health`. Logi w `scratchpad/sondy-przegladu/`.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Zacommituj przed raportem.**

## Raport
Do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/sondy-przegladu-raport.md`, po polsku, bez myślników em: wynik jednym zdaniem, użycie obu poleceń z przykładowym wyjściem, czasy, dowód mutacji testów, bramki z logami, czego nie sprawdzono, tytuł PR i opis PR (zwykły markdown zakończony „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM), hashe commitów.
