# Brief B3c6d1e (ADR-0115): zawężenie zasięgu treści chunka, krok 1 teren

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone: B3c6a (#1577), b1 (#1581), b2 (#1583), c (#1589), d1 (#1594), d1b (#1599), d1c (#1603), d2 (#1608), d1d (#1613: pieczona tablica `CONTENT_REACH` na poziomie kafli, rejestr trzyma kafel z kaflami, które czyta jego treść). Ten krok: teren chunka czyta tylko sąsiadów, którzy się z nim stykają, zamiast całej grupy 19 chunków Śródmieścia (693–1082 m). Wynik gry przy całym mieście ma być równy main co do bitu.

## Start
- Gałąź `feat/mapa-kafle-b3c6d1e` od `origin/main`. Main musi zawierać #1613 i #1614: `git log origin/main --oneline | grep -E "1613|1614"`.
- Przeczytaj:
  - ADR-0115: „Plan B3c6d1e: zawężenie zasięgu treści chunka”, „Wykonanie (B3c6d1d)” i rozdział „6. Teren per chunk, szwy parami” (zawiera gotowy projekt liczenia terenu per chunk, domknięcie par szwów, test trzech kolejności);
  - `docs/backlog.md`, akapit „Cały Lublin”: wpis „B3c6d1d gotowy (PR #1613” i warunki „Z k1613” (Z1–Z7);
  - w scratchpadzie (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): `k1613-raport.md`, `v1613-raport.md`, `skala-b3c6d1d-raport.md` (sonda `p-reach`, uwagi), `topo-1613/topo-review.md`.
- Zasady pracy:
  - Nie pushuj. Tylko nowe commity, bez amend i reset.
  - Conventional Commits po polsku, ze stopką (także w commicie scalenia):
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
    `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
  - Main wciągasz tylko `git merge origin/main -m "…"` ze stopką. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; tablice po merge przelicz osobno (`pnpm map:bake`, `pnpm tables:check`).
  - Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`.
  - Bez `git stash`. `rm` tylko z pełną ścieżką.

## Zakres
1. **Pomiar przed.** Zasięg terenu każdego chunka (sonda `p-reach` z B3c6d1d: każdy chunk sam w świeżym grafie modułów, szpiedzy na pozostałych), największy zasięg w m i liczba chunków grupy, osobno dla terenu, aut zaparkowanych, barier, latarni i `mapGameProps`.
2. **Zmiana: teren** według ADR-0115 §6 i planu B3c6d1e punkt 1: geometria i wysokości pokładów upieczone z właścicielem (`firstListing`, `makeDeck` z `rawHeight`), komórki szwów sąsiadów, spadki pokładów i rampy stromych dróg; `terrainOf(id)` leniwie per chunk; `stitchSeams` jako pary szwów z domknięciem po właścicielach. Cel: zasięg terenu chunka ≤ `ITEM_REACH` + `CONTEXT`.
3. **Warunki kuratora k1613 dla B3c6d1e:**
   - Z1: granica zasięgu chunka liczona wzorem z danych (najdłuższy element przecinający granicę + `CONTEXT` + `LISTED_OVERHANG`), nie stała 96 m;
   - Z2: teren równy dzisiejszemu: złote hashe, orto 0, pomosty 19, `groundY` co do bitu nad każdym chunkiem (siatka gęsta, np. co 1 m), skan bez nowych miejsc;
   - Z3: chunk pominięty na krawędzi pierścienia nie zostawia dziury; zabytki i sylwetki (`SKYLINE_LANDMARKS`, far-city) widoczne z czterech dzielnic;
   - Z4: poprawić opis w ADR-0115 (grupa to 19 chunków w 12 kaflach; `WAY_BACK` 1200 m dobrane z pomiaru 994 m + ok. 20%, nie wyliczone).
4. Po zmianie przelicz `CONTENT_REACH` (`pnpm map:bake`) i pokaż, ile zasięgu ubyło na poziomie kafli (przy Nabrzeżu dziś 16 z 16).
5. Jeśli zostanie miejsce w limicie: krok 2 planu (auta zaparkowane, `parkedCarsOf`). Bariery, latarnie i `mapGameProps` to osobny krok, nie w tym briefie.
6. **Limit zakresu.** Ok. 25 plików. Jeśli teren sam przekracza limit, oddaj spójną część (np. pokłady i rampy jako B3c6d1e, szwy parami jako B3c6d1f) z pomiarem, resztę opisz w ADR.

Każdy odczyt cały albo błąd ducha z nazwą; nieudane liczenie niczego nie zapamiętuje (k1498); testy z częściową awarią (lekcja #1599).

**Wzorce:** Unreal World Partition (zależności komórek), Spatial Partition (Nystrom, „Game Programming Patterns”), Lazy Load i Virtual Proxy (PoEAA, GoF), pieczenie z testem równości i depfile (Make, Ninja), szycie łat terenu z LOD (Ulrich „Chunked LOD”, geomipmapping de Boer: szwy między łatami różnej gęstości). Różnice opisz w ADR-0115, w sekcji „Wykonanie (B3c6d1e)”.

**Poza zakresem:** rozruch z punktem i `prepare(at)` (B3c6d3, Z5), zwalnianie kafli (B3c8, Z6), W3 przed nową dzielnicą (Z7).

**Przegląd:** zmiana dotyka terenu i treści `lublin`, więc po niej przegląd `topography-curator`.

## Wynik gry równy main
- Złoty hash bez zmian. Nie aktualizuj go. Jeśli się zmienia, opisz to i zatrzymaj się.
- `hashes:check` zielony; test dwóch równych przebiegów Lublina zielony.
- `tables:check` zielony, a nowe tablice zielone w jednym przebiegu.
- `scan:diff origin/main report` bez nowych miejsc; orto 0; zapis bez zmian; pomosty 19.
- Teren każdego chunka liczony sam, we własnym grafie modułów, w trzech kolejnościach, równy `SHAPED_TERRAIN` co do bitu.
- Świat po `setup` i po N krokach równy main co do skrótu, nad co najmniej trzema punktami.

## Testy
- Nowe testy dopisuj do istniejących plików, bo nowy plik przesuwa shardy CI.
- Testy krótkie (do 50% limitu). Miasto budujesz raz, w `beforeAll(buildCity, CITY_BUILD_MS)`. Limitów nie podnosimy.
- Każdy nowy test ma być czerwony na mutacji.
- Gdy zmieniasz test, który nie jest twój, wyjaśnij to w commicie i pokaż, że mutacja, która dawała czerwony wynik na main, nadal go daje.

## Bramki
typecheck, lint, depcheck; `tools/code-health`; `pnpm test:related`; `pnpm hashes:check`; złoty hash bez zmian; test dwóch przebiegów Lublina; `pnpm tables:check`; `pnpm orto:diff` (0); `pnpm scan:diff origin/main report`; `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2, przez seki-heavy); build. Logi w `scratchpad/b3c6d1e/`.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d1e-raport.md`. Ma zawierać:
- pomiar zasięgu przed i po (teren i pozostali czytelnicy, w m i w chunkach), `CONTENT_REACH` przed i po;
- spełnienie Z1–Z4 z dowodem (test i mutacja);
- wzorce i różnice wobec nich;
- bramki z logami;
- czego nie sprawdzono; obszary cudze; uwagi do B3c6d3 i B3c8;
- gotowe polecenie `rej.py replace`, które dopisuje wynik po wpisie „B3c6d1d gotowy (PR #1613” w akapicie „Cały Lublin” (akapit nie jest pozycją z myślnikiem, więc `b-append` go nie znajdzie; użyj `replace` z dokładnym, jednokrotnym fragmentem z origin/main);
- tytuł PR osobno i opis PR jako zwykły markdown, bez bloku kodu, zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM;
- hash commitu.
