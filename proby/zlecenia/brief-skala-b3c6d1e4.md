# Brief B3c6d1e krok 4 (ADR-0115): bariery i latarnie z zasięgiem wzorem z danych, Z11b', Z12

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone: krok 1 (#1617, teren z `TERRAIN_BAKE`), krok 2 (#1626, auta zaparkowane, `chainReach`, `tools/bake-fixpoint.sh`), krok 3 (#1632, 11.12: meble per element ze SpatialHash 16 m, bloki scen upieczone, bariery per linia, latarnie czytają linie w `LINE_REACH`; zasięg od chunka bariery 449 m, meble 220 m, latarnie 316 m, auta 290 m; `CONTENT_REACH` 140 → 101 par, pierścień Nabrzeża 16 → 12). Według kuratora k1632 pierścień kafli trzymają teraz bariery (449 m, działka sąsiada w całości) i latarnie (316 m, pasy tłumu sąsiada). Ten krok zawęża te dwa zasięgi wzorem z danych, a potem, jeśli starczy limitu, `mapGameProps` (150 m, nie trzyma pierścienia). Wynik gry przy całym mieście ma być równy main co do bitu.

## Start
- Gałąź `feat/mapa-kafle-b3c6d1e4` od `origin/main`. Main musi zawierać #1632: `git log origin/main --oneline | grep -E "1632"`.
- Przeczytaj:
  - ADR-0115: „Plan B3c6d1e” i sekcje „Wykonanie (B3c6d1e …)” kroków 1–3;
  - w scratchpadzie (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): `skala-b3c6d1e3-raport.md` (pomiar kroku 3, uwagi do B3c6d3 i B3c8), `k1632-raport.md` (warunki Z11b', Z12, Z3', sonda krawędzi w `topo-k1632-probe/`), `v1632-raport.md` (sonda równości w `v1632-probe/`, ryzyka pamięci).
- Zasady pracy:
  - Nie pushuj. Tylko nowe commity, bez amend i reset.
  - Conventional Commits po polsku, ze stopką (także w commicie scalenia):
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
    `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
  - Main wciągasz tylko `git merge origin/main -m "…"` ze stopką. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh` do scalania; tablice po merge przelicz osobno (`pnpm map:bake:terrain`, `pnpm map:bake`, `pnpm tables:check`).
  - Testy z katalogu głównego worktree (z `packages/sim` padają na „map tiles are not installed”), ciężkie przez `/home/user/bin/seki-heavy`.
  - Nie używaj `npx`; narzędzia repo przez `pnpm exec`.
  - Nie przełączaj gałęzi w cudzych worktree. Pracujesz tylko w swoim.
  - Bez `git stash`. `rm` tylko z pełną ścieżką.

## Zakres
1. **Pomiar przed.** Sondą z rozgrzewaniem (jak w krokach 2 i 3): zasięg barier, latarni i `mapGameProps` w m od chunka i od działki oraz w chunkach; co dokładnie trzyma 449 m barier (działka sąsiada w całości?) i 316 m latarni (pasy tłumu sąsiada?).
2. **Zmiana.** Bariery i latarnie czytają tylko to, co w zasięgu liczonym wzorem z danych (najdłuższy element przez granicę + kontekst, jak `terrainReach`, `chainReach`, `piecesReach`, `LINE_REACH`), bez stałych dobranych pod test; człony per czytelnik, zapas nie poszerza pierścienia. Potem `mapGameProps`, jeśli mieści się w limicie; inaczej opisz go w ADR jako następny krok.
3. **Warunki kuratora k1632:**
   - Z11b': wzór zasięgu barier z danych z testem odczytów chunka samego (Proxy jak w Z11c) i mutacją;
   - Z12: test, że wiersz `CONTENT_REACH` każdego kafla obejmuje kafle chunków w `LANDMARK_CONTEXT` (70 m) od jego chunków, albo fixture content-reach liczy też odczyty renderera; baza 0 braków, mutacja „wiersz bez kafla stykającego się” daje czerwień;
   - Z3': test listy zabytków obejmuje każdy punkt, którego pierścień zmaleje;
   - bez regresji Z11 (T-251, lamp-beside-deck 1 jak na main z G-507, T-239, T-240), Z11a i Z11c.
4. **Pierścień.** Przelicz `CONTENT_REACH` (`pnpm map:bake`, a po zmianie bloków scen `tools/bake-fixpoint.sh`) i pokaż różnicę na poziomie kafli; chunk pominięty na krawędzi pierścienia nie zostawia dziury (sonda krawędzi kuratora).
5. **Limit zakresu.** Ok. 25 plików. Jeśli za dużo, oddaj spójną część (bariery i latarnie), resztę opisz w ADR.

**Wzorce:** Spatial Partition (Nystrom, „Game Programming Patterns”), Unreal World Partition (zasięg ładowania per warstwa), Lazy Load i Virtual Proxy (PoEAA, GoF), pieczenie z testem równości. Różnice opisz w ADR-0115, w sekcji „Wykonanie (B3c6d1e krok 4)”.

**Poza zakresem:** rozruch z punktem i `prepare(at)` (B3c6d3, Z5), zwalnianie kafli i pamięci (B3c8, Z6), Z9 i G-1246, W3 przed nową dzielnicą (Z7).

**Przegląd:** zmiana dotyka treści `lublin` i rozstawienia, więc po niej przegląd `topography-curator`, a przedtem weryfikator.

## Wynik gry równy main
- Złoty hash bez zmian. Nie aktualizuj go. Jeśli się zmienia, opisz to i zatrzymaj się.
- `hashes:check` zielony; test dwóch równych przebiegów Lublina zielony.
- `tables:check` zielony, a nowe tablice zielone w jednym przebiegu.
- `scan:diff origin/main report` bez nowych miejsc; orto 0; zapis bez zmian; pomosty 19.
- Bariery, latarnie, meble, `mapGameProps` i auta każdego chunka liczone same, we własnym grafie modułów, w trzech kolejnościach, równe main co do bitu.
- Świat po `setup` i po N krokach równy main co do skrótu, nad co najmniej trzema punktami.

## Testy
- Nowe testy dopisuj do istniejących plików, bo nowy plik przesuwa shardy CI.
- Testy krótkie (do 50% limitu). Miasto budujesz raz, w `beforeAll(buildCity, CITY_BUILD_MS)`. Limitów nie podnosimy.
- Każdy nowy test ma być czerwony na mutacji.
- Gdy zmieniasz test, który nie jest twój, wyjaśnij to w commicie i pokaż, że mutacja, która dawała czerwony wynik na main, nadal go daje.

## Bramki
typecheck, lint, depcheck; `tools/code-health`; `pnpm test:related`; `pnpm hashes:check`; złoty hash bez zmian; test dwóch przebiegów Lublina; `pnpm tables:check`; `pnpm orto:diff` (0); `pnpm scan:diff origin/main report`; `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2, przez seki-heavy); build. Logi w `scratchpad/b3c6d1e4/`.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d1e4-raport.md`. Jeśli zapis pliku się nie uda, oddaj cały raport w wiadomości końcowej. Ma zawierać:
- pomiar zasięgu każdego czytelnika przed i po (w m, od chunka i od działki, w chunkach), `CONTENT_REACH` i pierścień kafli przed i po;
- spełnienie Z11b', Z12, Z3' i brak regresji Z11, Z11a, Z11c z dowodem (test i mutacja);
- wzorce i różnice wobec nich;
- bramki z logami;
- czego nie sprawdzono; obszary cudze; uwagi do B3c6d3 i B3c8 (pamięci per chunk i per element do unieważnienia z kaflem);
- gotowe polecenie `rej.py replace`, które dopisuje wynik po wpisie „B3c6d1e krok 3 gotowy (PR #1632” w akapicie „Cały Lublin” (akapit nie jest pozycją z myślnikiem, więc `b-append` go nie znajdzie; użyj `replace` z dokładnym, jednokrotnym fragmentem z origin/main);
- tytuł PR osobno i opis PR jako zwykły markdown, bez bloku kodu, zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM;
- hash commitu.
