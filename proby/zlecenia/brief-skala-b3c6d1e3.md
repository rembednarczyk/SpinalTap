# Brief B3c6d1e krok 3 (ADR-0115): bariery, latarnie, meble i mapGameProps per chunk (Z11)

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone: B3c6d1d (#1613, `CONTENT_REACH`), B3c6d1e krok 1 (#1617, teren chunka z `TERRAIN_BAKE`, zasięg terenu 693 m -> 20 m), krok 2 (#1626: auta zaparkowane czytają same tylko chunki stykające się z działką, wzór `chainReach` 117,1 m, `tools/bake-fixpoint.sh`). Pierścień kafli nadal bez zmian (start 12, Nabrzeże 16, QUAY 4), bo trzymają go bariery i ulice (1082 m) oraz meble i bloki scen (do 784 m od chunka, 513 m od działki). Ten krok: bariery, latarnie, meble (`WORLD_STREET_PROPS`, `clearOfGame`) i `mapGameProps` chunka czytają tylko elementy w zasięgu liczonym wzorem z danych. Wynik gry przy całym mieście ma być równy main co do bitu. To pierwszy krok, który prawdopodobnie zmniejszy pierścień kafli.

## Start
- Gałąź `feat/mapa-kafle-b3c6d1e3` od `origin/main`. Main musi zawierać #1626 i docs po nim: `git log origin/main --oneline | grep -E "1626"`.
- Przeczytaj:
  - ADR-0115: „Plan B3c6d1e”, „Wykonanie (B3c6d1e)” i „Wykonanie (B3c6d1e krok 2)” (pomiar z rozgrzewaniem, wzór chainReach, uwagi na krok 3);
  - `docs/backlog.md`, akapit „Cały Lublin”: wpisy „B3c6d1e krok 2 gotowy (PR #1626” i „Z k1626” (warunki Z11, Z11a–c, Z3');
  - w scratchpadzie (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): `skala-b3c6d1e2-raport.md` (pomiar zasięgów z rozgrzewaniem: meble, bloki scen, `clearGrids`; uwagi na krok 3), `k1626-raport.md` (rozdział 5: Z11, Z11a–c, Z3'), `v1626-raport.md`, `k1617-raport.md` (rozdział 4).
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
1. **Pomiar przed.** Sondą `p-reach` z rozgrzewaniem (jak w kroku 2): zasięg każdego czytelnika chunka w m od chunka i od działki oraz w chunkach, osobno: bariery (T-251), latarnie (lamps, G-503), meble (`WORLD_STREET_PROPS`, `clearOfGame`), bloki scen (M0 i inne, `groundY` w Krakowskim), `mapGameProps`, ulice (1082 m). Najdłuższy element czytany w całości przez granicę chunka dla każdego z nich.
2. **Zmiana.** Każdy z tych czytelników leniwie per chunk, z zasięgiem wzorem z danych (najdłuższy element przecinający granicę + `CONTEXT`, jak `terrainReach` i `chainReach`), bez stałych dobranych pod test. Wzór, który zacznie sterować ładowaniem albo `CONTENT_REACH`, liczy człony per czytelnik (np. człon pierścienia Placu Zamkowego tylko dla działek, które stykają się z placem; zapas nie może poszerzać pierścienia). Jeśli całość przekracza limit, oddaj spójną część (np. meble i sceny jako krok 3a, bariery i latarnie jako 3b) z pomiarem, resztę opisz w ADR.
3. **Warunki kuratora (Z11 z k1617 i k1626):**
   - bariery T-251 równe main, odcinek przez granicę chunka ani podwojony, ani zgubiony;
   - latarnie: lamp-beside-deck 0 (G-503), T-239, T-240 i linia lamps.zamkowa bez zmian;
   - rekwizyty scen (targ, doki, W-3, Neon Koi) równe main, żaden zabytek nie zasłonięty;
   - Z11a: test niezmiennika „punkty kawałka łańcucha w granicach własnego chunka (+JOIN)” (dziś 1245 punktów, 0 m), np. w `road-chain-refs.test.ts`; mutacja: kawałek wydłużony o 1 m poza chunk daje czerwień;
   - Z11b: zasięg mebli i barier wzorem z danych, pomiar przed i po w m i w chunkach, od działki i od chunka;
   - Z11c: test „chunk alone” aut dostaje kontrolę odczytów chunków; po kroku 3 auta działki czytają tylko chunki stykające się z działką, a mutacja „meble czytają całe miasto” daje czerwień.
4. **Z3' (prawie na pewno zachodzi).** Po zmianie przelicz `CONTENT_REACH` (`pnpm map:bake`) i pokaż różnicę na poziomie kafli. Jeśli pierścień albo zestaw kafli dla któregoś punktu zmaleje, w tym samym PR test listy (nie zrzut): z punktu w każdej dzielnicy (Krakowskie, Stare Miasto, Podzamcze, Nabrzeże) oraz z START i QUAY obecne budynki Bramy Krakowskiej, Wieży Trynitarskiej, Archikatedry, Zamku z Donżonem i Kaplicą, Bramy Grodzkiej (szczegół albo daleka bryła w tym samym obrysie) i `SKYLINE_LANDMARKS`; mutacja pierścienia bez jednego kafla Starego Miasta daje czerwień. Chunk pominięty na krawędzi pierścienia nie zostawia dziury (Z3).
5. **Limit zakresu.** Ok. 25 plików.

**Wzorce:** Spatial Partition (Nystrom, „Game Programming Patterns”), Unreal World Partition (komórki, zależności, Data Layers i zasięg ładowania per warstwa), Lazy Load i Virtual Proxy (PoEAA, GoF), pieczenie z testem równości (Make, Ninja). Różnice opisz w ADR-0115, w sekcji „Wykonanie (B3c6d1e krok 3)”.

**Poza zakresem:** rozruch z punktem i `prepare(at)` (B3c6d3, Z5), zwalnianie kafli (B3c8, Z6), Z9 i G-1246 (`orto:diff` per ref: osobne zlecenie przed pierwszym PR ze zmianą kafli), W3 przed nową dzielnicą (Z7).

**Przegląd:** zmiana dotyka treści `lublin` i rozstawienia, więc po niej przegląd `topography-curator`.

## Wynik gry równy main
- Złoty hash bez zmian. Nie aktualizuj go. Jeśli się zmienia, opisz to i zatrzymaj się.
- `hashes:check` zielony; test dwóch równych przebiegów Lublina zielony.
- `tables:check` zielony, a nowe tablice zielone w jednym przebiegu.
- `scan:diff origin/main report` bez nowych miejsc; orto 0; zapis bez zmian; pomosty 19.
- Bariery, latarnie, meble, rekwizyty scen i auta każdego chunka liczone same, we własnym grafie modułów, w trzech kolejnościach, równe main co do bitu.
- Świat po `setup` i po N krokach równy main co do skrótu, nad co najmniej trzema punktami.

## Testy
- Nowe testy dopisuj do istniejących plików, bo nowy plik przesuwa shardy CI.
- Testy krótkie (do 50% limitu). Miasto budujesz raz, w `beforeAll(buildCity, CITY_BUILD_MS)`. Limitów nie podnosimy.
- Każdy nowy test ma być czerwony na mutacji.
- Gdy zmieniasz test, który nie jest twój, wyjaśnij to w commicie i pokaż, że mutacja, która dawała czerwony wynik na main, nadal go daje.

## Bramki
typecheck, lint, depcheck; `tools/code-health`; `pnpm test:related`; `pnpm hashes:check`; złoty hash bez zmian; test dwóch przebiegów Lublina; `pnpm tables:check`; `pnpm orto:diff` (0); `pnpm scan:diff origin/main report`; `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2, przez seki-heavy); build. Logi w `scratchpad/b3c6d1e3/`.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d1e3-raport.md`. Jeśli zapis pliku się nie uda, oddaj cały raport w wiadomości końcowej. Ma zawierać:
- pomiar zasięgu każdego czytelnika przed i po (w m, od chunka i od działki, w chunkach), `CONTENT_REACH` i pierścień kafli przed i po;
- spełnienie Z11, Z11a–c i Z3' z dowodem (test i mutacja);
- wzorce i różnice wobec nich;
- bramki z logami;
- czego nie sprawdzono; obszary cudze; uwagi do B3c6d3 i B3c8 (unieważnianie LOT_*, ROADS, stopsOf, RING i nowych pamięci per chunk);
- gotowe polecenie `rej.py replace`, które dopisuje wynik po wpisie „B3c6d1e krok 2 gotowy (PR #1626” w akapicie „Cały Lublin” (akapit nie jest pozycją z myślnikiem, więc `b-append` go nie znajdzie; użyj `replace` z dokładnym, jednokrotnym fragmentem z origin/main);
- tytuł PR osobno i opis PR jako zwykły markdown, bez bloku kodu, zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM;
- hash commitu.
