# Brief B3c6d1e krok 5 (ADR-0115): rekwizyty gry mapy razem z miejscami i pasami tłumu (Z13)

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone: krok 1 (#1617, teren z `TERRAIN_BAKE`), krok 2 (#1626, auta zaparkowane), krok 3 (#1632, meble per element, bloki scen upieczone, bariery per linia), krok 4 (#1635, 12.12: cięcia barier upieczone w `barrier-cuts.generated.ts`, zasięg barier 449 → 210 m, latarni 316 → 220 m, `CONTENT_REACH` 101 → 83 par, pierścień Nabrzeża 12 → 9). Według autora kroku 4 i kuratora k1635 te same kafle trzymają teraz miejsca i pasy tłumu (`crowd-spots.ts`, `crowd-seats.ts`, do 440 m przez `barrier-room.ts`) oraz `mapGameProps` (150 m). Zawężenie samego `mapGameProps` nie zmniejszy pierścienia, więc ten krok robi je razem. Wynik gry przy całym mieście ma być równy main co do bitu.

## Start
- Gałąź `feat/mapa-kafle-b3c6d1e5` od `origin/main`. Main musi zawierać #1635: `git log origin/main --oneline | grep -E "1635"`.
- Przeczytaj:
  - ADR-0115: „Plan B3c6d1e” i sekcje „Wykonanie (B3c6d1e …)” kroków 1–4;
  - `docs/agenci-zasady.md` (nowe zasady z 12.12: test granicy każdej stałej progowej, wpisy rejestrów ostatnim commitem `docs:` na gałęzi);
  - w scratchpadzie (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): `skala-b3c6d1e4-raport.md` (pomiar kroku 4, kto trzyma pierścień), `k1635-raport.md` (warunki Z13, Z12', Z3'', sondy w `topo-k1635-probe/`, w tym `topo-k1635-ring2.py`), `v1635-raport.md` (uwagi: klucz BARRIER_CUTS po liczbie próbek, ścieżka awaryjna, bake-fixpoint ROUNDS=2).
- Narzędzia przeglądu: jeśli w main jest już PR #1637 (`git log origin/main --oneline | grep 1637`), używaj `pnpm reach:equal origin/main` i `pnpm ring:edge` zamiast własnych sond równości i krawędzi; jeśli nie, wciągnij main później i użyj ich przed raportem.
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
1. **Pomiar przed.** Zasięg `mapGameProps`, miejsc tłumu (`CROWD_SPOTS`, `ACTIVITY_SPOTS`), siedzisk, pasów tłumu i `gameClearance` w m od chunka i od działki oraz w chunkach, z rozgrzewaniem jak w krokach 2–4; co dokładnie trzyma każdy zasięg.
2. **Zmiana.** Te czytelniki liczone per chunk z zasięgiem wzorem z danych (najdłuższy element przez granicę + kontekst), bez stałych dobranych pod test, albo upieczone z testem równości jak bloki scen i cięcia barier. Wzór nie poszerza pierścienia.
3. **Warunki kuratora k1635 (Z13):**
   - CROWD_SPOTS, ACTIVITY_SPOTS, siedziska, pasy tłumu, GAME_PROPS i gameClearance per chunk równe main co do bitu;
   - wzór zasięgu z danych z testem chunka samego (Proxy jak Z11c) i mutacją;
   - pas tłumu przez granicę chunka (deptak Krakowskiego Przedmieścia, Grodzka) liczony raz, z mutacją po id;
   - T-251 (mur pod Archikatedrą) zielony;
   - rekwizyty targu, doków, W-3 i Neon Koi bez ruchu: orto 0, tablica bloków scen równa;
   - Z12': `RENDER_CONTEXT` jako maksimum wszystkich zasięgów renderera (słupy 26 m, schody 9 m, miejsca pamięci 54 m, `STREET_REACH`) albo test, że każdy jest nie większy niż `LANDMARK_CONTEXT`; mutacja `STREET_REACH` 25 → 200 ma czerwienić Z12;
   - Z3'': przegląd klas zmniejszenia pierścienia nad chunkami (wzór `topo-k1635-ring2.py`), każdy nowy zestaw kafli z punktem w teście listy zabytków.
4. **Pierścień.** Przelicz `CONTENT_REACH` (`pnpm map:bake`, przy zmianie bloków scen albo cięć `tools/bake-fixpoint.sh`) i pokaż różnicę na poziomie kafli; `pnpm ring:edge` 0 braków.
5. **Test granicy.** Każda nowa stała progowa albo zasięg ma test, który pada po poszerzeniu granicy (zasada z 12.12); dowód mutacji w raporcie.
6. **Limit zakresu.** Ok. 25 plików. Jeśli za dużo, oddaj spójną część (np. tłum, potem `mapGameProps`), resztę opisz w ADR.

**Wzorce:** Spatial Partition (Nystrom, „Game Programming Patterns”), Unreal World Partition (zasięg ładowania per warstwa), Lazy Load i Virtual Proxy (PoEAA, GoF), pieczenie z testem równości. Różnice opisz w ADR-0115, w sekcji „Wykonanie (B3c6d1e krok 5)”.

**Poza zakresem:** rozruch z punktem i `prepare(at)` (B3c6d3, Z5), zwalnianie kafli i pamięci (B3c8, w tym klucz BARRIER_CUTS po id linii), Z9 i G-1246, W3 przed nową dzielnicą (Z7).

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
typecheck, lint, depcheck; `tools/code-health`; `pnpm test:related`; `pnpm hashes:check`; złoty hash bez zmian; test dwóch przebiegów Lublina; `pnpm tables:check`; `pnpm orto:diff` (0); `pnpm scan:diff origin/main report`; `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2, przez seki-heavy); build. Logi w `scratchpad/b3c6d1e5/`.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d1e5-raport.md`. Jeśli zapis pliku się nie uda, oddaj cały raport w wiadomości końcowej. Ma zawierać:
- pomiar zasięgu każdego czytelnika przed i po (w m, od chunka i od działki, w chunkach), `CONTENT_REACH` i pierścień kafli przed i po;
- spełnienie Z13, Z12', Z3'' i brak regresji Z11, Z11a–c, Z11b', Z12, Z3' z dowodem (test i mutacja), wynik `pnpm reach:equal origin/main` i `pnpm ring:edge`;
- wzorce i różnice wobec nich;
- bramki z logami;
- czego nie sprawdzono; obszary cudze; uwagi do B3c6d3 i B3c8 (pamięci per chunk i per element do unieważnienia z kaflem);
- wpis backlogu wykonany sam ostatnim commitem `docs:` (zasada 12.12) poleceniem `rej.py replace`, które dopisuje wynik po wpisie „B3c6d1e krok 4 gotowy (PR #1635” w akapicie „Cały Lublin” (akapit nie jest pozycją z myślnikiem, więc `b-append` go nie znajdzie; użyj `replace` z dokładnym, jednokrotnym fragmentem z origin/main);
- tytuł PR osobno i opis PR jako zwykły markdown, bez bloku kodu, zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM;
- hash commitu.
