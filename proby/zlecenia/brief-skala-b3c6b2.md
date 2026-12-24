# Brief B3c6b2 (ADR-0115): traffic-system nad częścią kafli

Polecenie użytkownika 10.12: łańcuch Lublina B3c6 (a–d). Scalone: B3c6a (#1577), B3c6b1 (#1581, graf policji z kafli, v1581 PRZYJĘTE, k1581 ZGODNE Z UWAGAMI). Ten krok to B3c6b2: `traffic-system` nad częścią kafli. Wynik gry równy main przy całym mieście.

## Start
- Gałąź `feat/mapa-kafle-b3c6b2` od `origin/main` (zawiera #1581 i #1582).
- Przeczytaj: ADR-0115 („Wykonanie (B3c6b1, 10.12)” i „Czego B3c6b1 nie robi”, wiersze B3c6b2–d w planie), `docs/backlog.md` (akapit „Cały Lublin”, wpis B3c6b1 z uwagami v1581 i warunkami D1–D5 k1581), w scratchpadzie `skala-b3c6b-raport.md` (tabela czytelników, „Uwagi do B3c6b2–d”), `v1581-raport.md`, `k1581-raport.md`. Sonda B3c6b1 jest w `scratchpad/b3c6b/`, użyj jej jako punktu wyjścia.
- Nie pushuj. Tylko nowe commity, bez amend i reset. Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, `rm` z pełną ścieżką.

## Zakres (z „Uwag do B3c6b2–d” i tabeli czytelników B3c6b1)
1. **Pomiar przed:** sonda duchów nad pierścieniami startu, Nabrzeża i QUAY (jak w B3c6b1) dla czytelników `traffic-system`: `boxes` przy imporcie (22 / 42 / 87), `comeAndGo` → `timetable`, `admit` → `lanePose` co spojrzenie (558 / 532 / 32), `beatable`, `midGap`, `vehiclePlan`, `vehicleCount`, `deliveryLane` w `setup` i krokach, `then`, ciała pojazdów, `stops`.
2. **Zmiana:** `boxes` z pudełek tabeli; patrole na rewirach-duchach co spojrzenie z prefiltrem po pudełku (`PATROL_RADIUS`), bez odczytu ducha; pola rozkładu ze zwykłych wierszy tabeli, nie przez pułapkę; `then` w ducha kończy gościa bez czytania ducha; ciała pojazdów; `stops`. Każdy filtr po pudełku z dowodem, że nie zmienia wyniku na żadnym rozkładzie mapy (jak nierówność trójkąta w v1581), nie tylko na dzisiejszej mapie.
3. **Poprawki z v1581 (osobne commity):** uzasadnienie `NEAR_JUMPS` w `police-call-system.ts` i w ADR-0115 jest błędne (skok krawędzi zerowej długości wlicza się do `length` łamanej, drogi nie skraca); popraw tekst i oceń, czy zapas 1 m i test sumy skoków są potrzebne. Dopisz test, który łapie odwrócone rozstrzyganie remisów w `Open.less` (`police-lanes.ts`); dziś ta mutacja jest zielona.
4. Jeśli zakres przekracza ok. 25 plików, oddaj część zrobioną i opisz resztę w ADR.
- Wzorce: World Partition (dane zawsze wczytane w tabeli), liniowe odniesienie (ISO 19148: pojazd na trasie i mierze), Virtual Proxy i duch (GoF, PoEAA); opisz różnice w ADR-0115 („Wykonanie (B3c6b2)”).
- Poza zakresem: auta przy krawężniku (B3c6c), świat symulacji w `setup` i rozruch (B3c6d, w tym D1–D5 k1581 i licznik zmian zamiast `held.size` w `traffic-layers.ts`), zwalnianie (B3c8).

## Wynik gry równy main
Złoty hash bez zmian (nie aktualizuj; jeśli się zmienia, opisz i zatrzymaj się), `hashes:check`, test dwóch równych przebiegów Lublina, `tables:check` (nowe tablice dopisane i pieczone przez `pnpm map:bake`, kolejność zielona w jednym przebiegu), skan bez nowych miejsc, orto 0, zapis bez zmian, patrole, wezwania i ruch cywilny jak na main.

## Testy
- Nowe testy dopisuj do istniejących plików (np. `packages/sim/test/police-over-tiles.test.ts`, testy ruchu nad kaflami). Nowy plik testów przesuwa podział shardów CI i może zepsuć bramkę czasu (ADR-0083, ADR-0109); nowy plik tylko z danymi (fikstura) jest w porządku.
- Nowe testy krótkie: bramka „Unit test time” odrzuca nowy test ponad 50% limitu. Miasto budowane raz w `beforeAll(buildCity, CITY_BUILD_MS)`. Limitów nie podnosimy.
- Każdy nowy test pokazuje czerwień na mutacji (sondy w scratchpadzie, wynik w raporcie).

## Bramki
typecheck, lint, depcheck, `tools/code-health`, `pnpm test:related` (bez argumentu), `pnpm hashes:check`, złoty hash bez zmian, test dwóch równych przebiegów Lublina, `pnpm tables:check`, `pnpm orto:diff` (0), `pnpm scan:diff origin/main report` (bez nowych miejsc), `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2 przez seki-heavy), build. **Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z tekstem „czekam na wynik”: czekaj na zadanie w tle w tej samej pracy. Nie oddawaj raportu z miejscami do uzupełnienia (@GATES@, @HEAD@). Zacommituj przed raportem.**

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6b2-raport.md`: pomiar (tabela czytelników przed i po), zmiany z dowodami i mutacjami, wzorce i różnice, bramki z logami (`scratchpad/b3c6b2/`), czego nie sprawdzono, obszary cudze, uwagi do B3c6c–d, gotowe polecenie rejestru (`rej.py replace` dopisujące wynik po wpisie B3c6b1 w akapicie „Cały Lublin”). Odpowiedz krótko z commitami i nazwą gałęzi.
