# Brief B3c6d1e krok 2 (ADR-0115): auta zaparkowane per chunk, plus Z8

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone: B3c6d1d (#1613, pieczona tablica `CONTENT_REACH`), B3c6d1e krok 1 (#1617, eac2415d: teren chunka z własnej siatki i `TERRAIN_BAKE`, zasięg terenu 693 m -> 20 m, `terrainReach` 87,3 m). Pierścień kafli się nie zmienił (Nabrzeże 16 z 16), bo trzymają go auta zaparkowane (981 m), bariery i ulice (1082 m). Ten krok: auta zaparkowane chunka czytają tylko elementy w zasięgu liczonym wzorem z danych. Wynik gry przy całym mieście ma być równy main co do bitu.

## Start
- Gałąź `feat/mapa-kafle-b3c6d1e2` od `origin/main`. Main musi zawierać #1617 i #1623: `git log origin/main --oneline | grep -E "1617|1623"`.
- Przeczytaj:
  - ADR-0115: „Plan B3c6d1e”, „Wykonanie (B3c6d1e)” (opis kroku 5 / aut, który nie wszedł) i rozdział o teren per chunk;
  - `docs/backlog.md`, akapit „Cały Lublin”: wpisy „B3c6d1e gotowy (PR #1617” i „Z k1617” (warunki Z3', Z8–Z11);
  - w scratchpadzie (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): `skala-b3c6d1e-raport.md` (pomiar zasięgów, sonda `p-reach`, uwagi o `chain-pieces`), `k1617-raport.md` (rozdział 4: Z3', Z8, Z9, Z10), `v1617-raport.md`.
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
1. **Pomiar przed.** Sondą `p-reach` (każdy chunk sam w świeżym grafie modułów, szpiedzy na pozostałych): zasięg aut zaparkowanych każdego chunka w m i w chunkach, osobno źródło (`parkedCarsOf`, łańcuch `chain-pieces`, inne odczyty). Do tego największy kawałek łańcucha, który przecina granicę chunka.
2. **Zmiana: auta zaparkowane.** `parkedCarsOf(id)` leniwie per chunk; łańcuch kawałków ulic (`chain-pieces`) czytany tylko w zasięgu wzorem z danych (najdłuższy kawałek łańcucha przecinający granicę + `CONTEXT`, jak `terrainReach` w Z1), bez stałej. Wysokość auta z `groundY` albo z pokładu (`TERRAIN_BAKE`), już per chunk po kroku 1.
3. **Warunek Z10 (kurator k1617):**
   - auta per chunk równe main co do bitu: liczba, x, z, yaw, y na `groundY` albo pokładzie, w tym most Mełgiewskiej;
   - miejsca z T-102 i G-1210 bez zmian, rodzaje skanu aut 0 nowych;
   - zasięg łańcucha wzorem z danych, z pomiarem przed i po.
4. **Warunek Z8 (najpóźniej w tym kroku):**
   - `tools/merge-main.sh`: po drugim `map:bake`, jeśli zmienił się `construction.generated.ts` albo `terrain-bake.generated.ts`, jeszcze raz `osm:props` i `map:bake`; najwyżej dwie rundy, potem błąd z nazwą pliku. Jeśli prościej i czyściej: place budów jako osobny krok przed `map:bake:terrain` (opisz wybór). Test skryptu albo sonda z dowodem w raporcie.
   - Podpowiedzi kolejności w `tools/osm-import/src/table-write.ts:27`, `.claude/agents/glitch-fixer.md:22`, `tools/grid-verify/src/checklist.ts:28`: `osm:build`, `map:bake:terrain`, `osm:props`, `map:bake` oraz test tablicy terenu w sim.
5. **Z3' tylko jeśli pierścień kafli się zmniejszy.** Po zmianie przelicz `CONTENT_REACH` (`pnpm map:bake`) i pokaż różnicę na poziomie kafli. Jeśli dla jakiegoś punktu zestaw kafli zmaleje, w tym samym PR dodaj test listy (nie zrzut): z punktu w każdej dzielnicy (Krakowskie, Stare Miasto, Podzamcze, Nabrzeże) oraz z START i QUAY obecne budynki Bramy Krakowskiej, Wieży Trynitarskiej, Archikatedry, Zamku z Donżonem i Kaplicą, Bramy Grodzkiej (szczegół albo daleka bryła w tym samym obrysie) i `SKYLINE_LANDMARKS`; mutacja pierścienia bez jednego kafla Starego Miasta daje czerwień. Jeśli pierścień się nie zmniejszy (bariery i ulice nadal trzymają 1082 m), napisz to z liczbami i nie dodawaj testu.
6. **Limit zakresu.** Ok. 20 plików. Bariery, latarnie i `mapGameProps` to krok 3 (Z11), nie w tym briefie.

Każdy odczyt cały albo błąd ducha z nazwą; nieudane liczenie niczego nie zapamiętuje (k1498); testy z częściową awarią (lekcja #1599).

**Wzorce:** Spatial Partition (Nystrom, „Game Programming Patterns”), Unreal World Partition (komórki i zależności między nimi), Lazy Load i Virtual Proxy (PoEAA, GoF), pieczenie z testem równości (Make, Ninja). Dla Z8: iteracja do punktu stałego z limitem rund (jak w systemach budowania z generowanymi zależnościami). Różnice opisz w ADR-0115, w sekcji „Wykonanie (B3c6d1e krok 2)”.

**Poza zakresem:** krok 3 (Z11), rozruch z punktem i `prepare(at)` (B3c6d3, Z5), zwalnianie kafli (B3c8, Z6), Z9 i G-1246 (`orto:diff` per ref: osobne zlecenie przed pierwszym PR ze zmianą kafli), W3 przed nową dzielnicą (Z7).

**Przegląd:** zmiana dotyka treści `lublin` i rozstawienia, więc po niej przegląd `topography-curator`.

## Wynik gry równy main
- Złoty hash bez zmian. Nie aktualizuj go. Jeśli się zmienia, opisz to i zatrzymaj się.
- `hashes:check` zielony; test dwóch równych przebiegów Lublina zielony.
- `tables:check` zielony, a nowe tablice zielone w jednym przebiegu.
- `scan:diff origin/main report` bez nowych miejsc; orto 0; zapis bez zmian; pomosty 19.
- Auta każdego chunka liczone same, we własnym grafie modułów, w trzech kolejnościach, równe main co do bitu.
- Świat po `setup` i po N krokach równy main co do skrótu, nad co najmniej trzema punktami.

## Testy
- Nowe testy dopisuj do istniejących plików, bo nowy plik przesuwa shardy CI.
- Testy krótkie (do 50% limitu). Miasto budujesz raz, w `beforeAll(buildCity, CITY_BUILD_MS)`. Limitów nie podnosimy.
- Każdy nowy test ma być czerwony na mutacji.
- Gdy zmieniasz test, który nie jest twój, wyjaśnij to w commicie i pokaż, że mutacja, która dawała czerwony wynik na main, nadal go daje.

## Bramki
typecheck, lint, depcheck; `tools/code-health`; `pnpm test:related`; `pnpm hashes:check`; złoty hash bez zmian; test dwóch przebiegów Lublina; `pnpm tables:check`; `pnpm orto:diff` (0); `pnpm scan:diff origin/main report`; `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2, przez seki-heavy); build. Logi w `scratchpad/b3c6d1e2/`.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d1e2-raport.md`. Jeśli zapis pliku się nie uda, oddaj cały raport w wiadomości końcowej. Ma zawierać:
- pomiar zasięgu aut przed i po (w m i w chunkach), `CONTENT_REACH` i pierścień kafli przed i po;
- spełnienie Z10 i Z8 (oraz Z3', jeśli dotyczy) z dowodem (test i mutacja);
- wzorce i różnice wobec nich;
- bramki z logami;
- czego nie sprawdzono; obszary cudze; uwagi do kroku 3, B3c6d3 i B3c8;
- gotowe polecenie `rej.py replace`, które dopisuje wynik po wpisie „B3c6d1e gotowy (PR #1617” w akapicie „Cały Lublin” (akapit nie jest pozycją z myślnikiem, więc `b-append` go nie znajdzie; użyj `replace` z dokładnym, jednokrotnym fragmentem z origin/main);
- tytuł PR osobno i opis PR jako zwykły markdown, bez bloku kodu, zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM;
- hash commitu.
