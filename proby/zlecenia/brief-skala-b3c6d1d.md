# Brief B3c6d1d (ADR-0115): krawędź pierścienia treści i warunki k1608

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone: B3c6a (#1577), B3c6b1 (#1581), B3c6b2 (#1583), B3c6c (#1589), B3c6d1 (#1594), B3c6d1b (#1599), B3c6d1c (#1603), B3c6d2 (#1608: policja i pierścień ruchu nad częścią kafli). Ten krok: chunk kafla przy krawędzi pierścienia treści nie czyta treści ducha (sąsiedniego kafla niewczytanego), a warunki kuratora k1608 dla B3c6d1d są spełnione. Wynik gry przy całym mieście ma być równy main.

## Start
- Gałąź `feat/mapa-kafle-b3c6d1d` od `origin/main`. Main musi zawierać #1608 i #1609: `git log origin/main --oneline | grep -E "1608|1609"`.
- Przeczytaj:
  - ADR-0115: „Czego B3c6d1c nie robi (B3c6d1d)” (pomiar `p-reach`, propozycja zasięgu treści pieczonego z danych) i „Wykonanie (B3c6d2, 11.12)” razem z uwagami do B3c6d1d;
  - `docs/backlog.md`, akapit „Cały Lublin”: wpis B3c6d1d, wpis „B3c6d2 gotowy (PR #1608” i warunki „Z k1608” (W1a, W1b, W1c, W1d, W2, W3);
  - w scratchpadzie (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): `k1608-raport.md` (sonda przejazdów kuratora, skrypt `topo-1608-d6.sh`, logi `topo-1608-calls-*.log`), `v1608-raport.md`, `skala-b3c6d2-raport.md` (uwagi do B3c6d1d), `skala-b3c6d1c-raport.md`, `v1603-raport.md`.
- Zasady pracy:
  - Nie pushuj. Tylko nowe commity, bez amend i reset.
  - Conventional Commits po polsku, ze stopką (także w commicie scalenia):
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
    `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
  - Main wciągasz tylko `git merge origin/main -m "…"` ze stopką. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; tablice po merge przelicz osobno (`pnpm map:bake`, `pnpm tables:check`).
  - Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`.
  - Bez `git stash`. `rm` tylko z pełną ścieżką.

## Zakres
A. **Warunki k1608** (twarde, zanim rozruch wczyta część kafli w grze):
   - W1a: test D6 w `traffic-layers.test.ts` rozszerzony o przejazdy autem przez Krakowskie, Stare Miasto → Krakowskie, Podzamcze → Stare Miasto i odcinek pieszo 5 m/s (współrzędne w backlogu i k1608), każdy jako osobny `it` poniżej 5 s, mutacja `ahead` 0 czerwona w każdym;
   - W1b: poprawić komentarz `DRIVE` (512,700)→(512,100) to Podzamcze → Stare Miasto;
   - W1c: siatka D5 w `police-over-tiles.test.ts` z graczem 80 m (`CALL_REACH`) od wezwania, kierunek obracany po punkcie, pierścień wokół gracza; mutacja, która usuwa człon `2·CALL_REACH`, czerwona;
   - W1d: pierścień rozruchu (`openMapTiles(at)`, `toEnter`) liczony z `wanted`, nie z `traffic`; jeśli rozruch jeszcze nie istnieje w tej postaci, opisz w ADR, gdzie W1d ląduje w B3c6d3, i nie buduj rozruchu;
   - W2: `wayBack` odcięty po koszcie z granicą z tabeli albo znikanie poza widokiem z widocznym prefiksem drogi miasta; granica sprawdzana wzorem, mutacja czerwona.
B. **Krawędź pierścienia treści** (ADR-0115 „Czego B3c6d1c nie robi”):
   1. Pomiar przed: powtórz `p-reach` (każdy chunk sam, szpiedzy na pozostałych) i odczyty przy krawędzi nad rejestrem wokół Nabrzeża (`crowdSpotsOf`, `bySpot`, `clearOfGame`, meble, `groundY`). Tabela czytelników.
   2. Zmiana: zawęź zasięg treści chunka. Najpierw teren (domknięcie szwów, ramp, pomostów i biegów schodów per chunk) i auta na działkach (`parkedCarsOf`), potem bariery (`chunkBarriers`), lampy na ścianach (`streetPropsNear`) i `mapGameProps`. Zasięg treści chunka pieczony z danych z testem równości (jak `crowd-reach.generated.ts`), a pierścień treści czyta tylko chunki z całym zasięgiem w kaflach albo dociąga kafle zasięgu razem. Bez ręcznej listy.
   3. Każdy odczyt cały albo błąd ducha z nazwą; nieudane liczenie niczego nie zapamiętuje (k1498); testy z częściową awarią (lekcja #1599).
C. **Limit zakresu.** Ok. 25 plików. Jeśli więcej, oddaj A w całości plus spójną część B (np. teren i auta na działkach jako B3c6d1d, reszta jako B3c6d1e), resztę opisz w ADR z pomiarem.

**Wzorce:** World Partition z zasięgiem wczytania i komórkami zależnymi (Unreal World Partition: streaming sources, data layers, „cell dependencies”), Spatial Partition (Nystrom, „Game Programming Patterns”), Virtual Proxy i duch (GoF, PoEAA), Lazy Load (PoEAA), baking z testem równości (precomputed data). Różnice opisz w ADR-0115, w sekcji „Wykonanie (B3c6d1d)”.

**Poza zakresem:** budowa rozruchu, `prepare(at)`, ekran błędu, planer dronów (B3c6d3), zwalnianie kafli (B3c8), ciaśniejszy człon jednostek W3 (przed nową dzielnicą).

**Przegląd:** zmiana dotyka treści `lublin` przy krawędzi i pieczenia, więc po niej przegląd `topography-curator`.

## Wynik gry równy main
- Złoty hash bez zmian. Nie aktualizuj go. Jeśli się zmienia, opisz to i zatrzymaj się.
- `hashes:check` zielony; test dwóch równych przebiegów Lublina zielony.
- `tables:check` zielony, a nowe tablice zielone w jednym przebiegu.
- `scan:diff origin/main report` bez nowych miejsc; orto 0; zapis bez zmian.
- Treść każdego chunka (pola `props`, `street`, `rooms`, bariery, auta na działkach) i świat po `setup` i po N krokach równe main co do skrótu, nad co najmniej trzema punktami.

## Testy
- Nowe testy dopisuj do istniejących plików, bo nowy plik przesuwa shardy CI.
- Testy krótkie (do 50% limitu). Miasto budujesz raz, w `beforeAll(buildCity, CITY_BUILD_MS)`. Limitów nie podnosimy.
- Każdy nowy test ma być czerwony na mutacji.
- Gdy zmieniasz test, który nie jest twój, wyjaśnij to w commicie i pokaż, że mutacja, która dawała czerwony wynik na main, nadal go daje.

## Bramki
typecheck, lint, depcheck; `tools/code-health`; `pnpm test:related`; `pnpm hashes:check`; złoty hash bez zmian; test dwóch przebiegów Lublina; `pnpm tables:check`; `pnpm orto:diff` (0); `pnpm scan:diff origin/main report`; `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2, przez seki-heavy); build. Logi w `scratchpad/b3c6d1d/`.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d1d-raport.md`. Ma zawierać:
- pomiar: tabela czytelników przed i po;
- spełnienie W1a–W1d i W2 z dowodem (test i mutacja);
- zasięg treści chunka przed i po (największy zasięg w m i liczba chunków grupy);
- wzorce i różnice wobec nich;
- bramki z logami;
- czego nie sprawdzono; obszary cudze; uwagi do B3c6d3 i B3c8;
- gotowe polecenie `rej.py replace`, które dopisuje wynik po wpisie „B3c6d2 gotowy (PR #1608” w akapicie „Cały Lublin” (akapit nie jest pozycją z myślnikiem, więc `b-append` go nie znajdzie; użyj `replace` z dokładnym, jednokrotnym fragmentem);
- gotowy opis PR zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM;
- hash commitu.
