# Brief B3c6d1e krok 6 (ADR-0115): sceny M0 i kanału z wysokościami przy budowie, paski krawężników, auta łańcuchami dróg

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone: krok 1 (#1617, teren), krok 2 (#1626, auta zaparkowane), krok 3 (#1632, meble per element, bloki scen upieczone, bariery per linia), krok 4 (#1635, cięcia barier upieczone, `CONTENT_REACH` 101 → 83), krok 5 (#1639, 12.12: `lazyPlace`, pasy tłumu 264 → 160 m, `gamePropsOf` 370 → 228 m, meble i latarnie 220 → 20 m, auta 410 → 290 m, `CONTENT_REACH` 83 → 78 par). Według ADR-0115 („Plan B3c6d1e”, punkt 5, „Dalej”) pierścień trzymają teraz: sceny M0 i kanału z wysokościami przy budowie (228 m), paski krawężników (150 m) i auta łańcuchami dróg (290 m). Ten krok je zawęża. Wynik gry przy całym mieście ma być równy main co do bitu.

## Start
- Gałąź `feat/mapa-kafle-b3c6d1e6` od `origin/main`. Main musi zawierać #1639: `git log origin/main --oneline | grep -E "1639"`.
- Przeczytaj:
  - ADR-0115: „Plan B3c6d1e” i sekcje „Wykonanie (B3c6d1e …)” kroków 1–4;
  - `docs/agenci-zasady.md` (nowe zasady z 12.12: test granicy każdej stałej progowej, wpisy rejestrów ostatnim commitem `docs:` na gałęzi);
  - w scratchpadzie (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): `skala-b3c6d1e6-raport.md` (pomiar kroku 5, kto trzyma pierścień, uwagi do B3c6d3 i B3c8), `k1639-raport.md` (kurator: warunki na B3c6d3 i B3c8, sondy w `topo-k1639/`, w tym `topo-k1639-ring2.py`), `v1639-raport.md` (weryfikator: ograniczenie Z13 tłumu, ring:edge 54 m zamiast 94 m).
- Narzędzia przeglądu: `pnpm reach:equal origin/main` i `pnpm ring:edge origin/main [--reach N]` zamiast własnych sond równości i krawędzi.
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
1. **Pomiar przed.** Zasięg w m od chunka i od działki oraz w chunkach dla: scen M0 i kanału (wysokości przy budowie), pasków krawężników, aut łańcuchami dróg (`chainReach`), z rozgrzewaniem jak w krokach 2–5; kto po kroku 5 trzyma każdą parę `CONTENT_REACH`.
2. **Zmiana.** Wysokości scen M0 i kanału leniwie albo upieczone z testem równości (jak bloki scen); paski krawężników per chunk z zasięgiem wzorem z danych; auta tylko z łańcuchów dróg, które dotykają działki chunka. Wzór nie poszerza pierścienia. Jeśli któryś czytelnik nie da się zawęzić bez zmiany wyniku, zmierz i opisz, a nie zgaduj.
3. **Warunki bez regresji:** Z11, Z11a–c, Z11b', Z12, Z12', Z13, Z3', Z3'' (testy z kroków 3–5 zielone i czerwone na swoich mutacjach). Z3'': każda nowa klasa zmiany pierścienia z punktem w teście listy zabytków (wzór `topo-k1639-ring2.py`).
4. **Uwagi przeglądu k1639 i v1639 w tym kroku:**
   - U1: komentarz w `tile-registry.test.ts` (ok. linii 329) mówi „Old Town's 1_-1”, a 1_-1 to krakowskie-2-0; popraw.
   - U2: `renderReaders` w `tools/review-probes/src/ring-check.ts` liczy miejsca pamięci jako 54 m (bez `BUILDING_OVERHANG`), a test Z12' 94 m; AT_SLACK kanionów i słupów inaczej niż test. Niech `ring:edge` bierze zasięgi z `RENDER_READERS` (jedno źródło), z testem w `tools/review-probes`, który pada, gdy zasięg narzędzia jest mniejszy niż w engine. Jeśli to zrobisz, wpisu v1639 nie dodawaj (patrz Rejestr).
5. **Pierścień.** Przelicz `CONTENT_REACH` (`pnpm map:bake`, przy zmianie bloków scen albo cięć `tools/bake-fixpoint.sh`) i pokaż różnicę na poziomie kafli; `pnpm ring:edge origin/main --reach 94` 0 braków.
6. **Test granicy.** Każda nowa stała progowa albo zasięg ma test, który pada po poszerzeniu granicy i po usunięciu strażnika (zasada z 12.12); dowód mutacji w raporcie.
7. **Limit zakresu.** Ok. 25 plików. Jeśli za dużo, oddaj spójną część (np. sceny i krawężniki, potem auta), resztę opisz w ADR. `world-map.ts` ma 483 z 500 linii: nie przekraczaj limitu, wydziel część, jeśli trzeba.

**Wzorce:** Spatial Partition (Nystrom, „Game Programming Patterns”), Unreal World Partition (zasięg ładowania per warstwa), Lazy Load i Virtual Proxy (PoEAA, GoF), pieczenie z testem równości. Różnice opisz w ADR-0115, w sekcji „Wykonanie (B3c6d1e krok 6)”, i dopisz punkt 6 w „Plan B3c6d1e”.

**Poza zakresem:** rozruch z punktem i `prepare(at)` (B3c6d3, Z5 i warunki k1639: rozruch też z (2300; 240), wysokość leniwa dopiero po wczytaniu całego wiersza, brak kafla rzuca), zwalnianie kafli i pamięci (B3c8, w tym klucz BARRIER_CUTS po id linii i unieważnianie pamięci wysokości), Z9 i G-1246, W3 przed nową dzielnicą (Z7).

**Przegląd:** zmienia się pierścień, więc po weryfikatorze przegląd `topography-curator` (zasada 12.12).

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
typecheck, lint, depcheck; `tools/code-health`; `pnpm test:related`; `pnpm hashes:check`; złoty hash bez zmian; test dwóch przebiegów Lublina; `pnpm tables:check`; `pnpm orto:diff` (0); `pnpm scan:diff origin/main report`; `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2, przez seki-heavy); build. Logi w `scratchpad/b3c6d1e6/`.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d1e6-raport.md`. Jeśli zapis pliku się nie uda, oddaj cały raport w wiadomości końcowej. Ma zawierać:
- pomiar zasięgu każdego czytelnika przed i po (w m, od chunka i od działki, w chunkach), `CONTENT_REACH` i pierścień kafli przed i po;
- spełnienie Z13, Z12', Z3'' i brak regresji Z11, Z11a–c, Z11b', Z12, Z3' z dowodem (test i mutacja), wynik `pnpm reach:equal origin/main` i `pnpm ring:edge`;
- wzorce i różnice wobec nich;
- bramki z logami;
- czego nie sprawdzono; obszary cudze; uwagi do B3c6d3 i B3c8 (pamięci per chunk i per element do unieważnienia z kaflem);
- wpisy rejestrów wykonane sam ostatnim commitem `docs:` (zasada 12.12): (a) backlog poleceniem `rej.py replace`, które dopisuje wynik po wpisie „B3c6d1e krok 5 gotowy” w akapicie „Cały Lublin” (dokładny, jednokrotny fragment z origin/main; przy okazji zmień w nim „gałąź feat/mapa-kafle-b3c6d1e5” na „PR #1639”); (b) odłożony dopisek kuratora k1639: `bash /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/k1639-rej.sh` z katalogu głównego worktree; (c) odłożony wpis weryfikatora v1639 `bash /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1639-rej.sh` tylko wtedy, gdy nie naprawisz U2; (d) własne wpisy T dla zmienionych klas pierścienia, jeśli są;
- tytuł PR osobno i opis PR jako zwykły markdown, bez bloku kodu, zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM;
- hash commitu.
