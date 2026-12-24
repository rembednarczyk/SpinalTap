# Brief B3c6c (ADR-0115): auta przy krawężniku nad częścią kafli

Polecenie użytkownika 10.12: łańcuch Lublina B3c6 (a–d). Scalone: B3c6a (#1577), B3c6b1 (#1581), B3c6b2 (#1583 po merge). Ten krok to B3c6c: auta przy krawężniku per działka bez czytania chunków spoza wczytanych kafli. Wynik gry równy main przy całym mieście. Wiersz planu w ADR-0115: „B3c6c | sim (treść) | auta przy krawężniku: warunki #1503 (działka kładzie auta przy wczytanych chunkach `reach(name)` swoich ulic, klucz niezależny od `s0` i mediany łańcucha) | `scan:diff`, przegląd kuratora | B3c6a”.

## Start
- Gałąź `feat/mapa-kafle-b3c6c` od `origin/main`.
- Przeczytaj: ADR-0115 (wykonania B3c4 „Działka per kafel”, B3c5a „liniowe odniesienie łańcuchów w treści chunka”, B3c6a, B3c6b1, B3c6b2; „Plan aut per kafel”; wiersze B3c6c–d planu), `docs/backlog.md` (akapit „Cały Lublin”, warunki D1–D6 dla B3c6d), w scratchpadzie `k1503-raport.md` (warunki kuratora dla aut), `v1503-raport.md`, `skala-b3c6b2-raport.md` (uwagi do B3c6c), `k1583-raport.md`.
- Nie pushuj. Tylko nowe commity, bez amend i reset. Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, `rm` z pełną ścieżką.

## Zakres (warunki #1503)
1. **Pomiar przed:** sonda duchów (jak w B3c6b1/b2, `scratchpad/b3c6b2/probe/`) dla kładzenia aut przy krawężniku i parkingów działki nad pierścieniami startu, Nabrzeża i QUAY oraz dla działki 1_-1 (Lubartowska: zależy od 8 innych kafli, sięga 810 m poza pole). Lista czytelników: `STREET_CHAINS`, `kerbCars`, `roadHalfWidth`, `chainsAmong`, `nearestWall`, `inBuilding`, `byLane`, parkingi `listedOnce`.
2. **Zmiana:** działka kładzie auta przy krawężniku z liniowego odniesienia w treści chunka (id łańcucha, `s0`, długość łańcucha, mediana połowy jezdni z obu stron, B3c5a), bez czytania całego łańcucha z innych kafli; klucz auta niezależny od `s0` i mediany łańcucha (flagi `parked-taken:<miejsce>`, G-978, bez zmiany formatu zapisu). Bez wczytanych chunków `reach(name)` swoich ulic działka zgłasza błąd ducha z nazwą (test na 1_-1), nigdy mniej aut. Zasięg wczytania działki obejmuje `nearestWall`, `inBuilding` i `byLane` sąsiada przy krawędzi kafla. Parking w dwóch kaflach kładzie auta w każdej działce osobno, każda w swojej części.
3. Jeśli zakres przekracza ok. 25 plików, oddaj część zrobioną i opisz resztę w ADR.
- Wzorce: World Partition (aktor w jednej komórce), liniowe odniesienie (ISO 19148), Virtual Proxy i duch (GoF, PoEAA); opisz różnice w ADR-0115 („Wykonanie (B3c6c)”).
- Poza zakresem: świat symulacji w `setup` i rozruch (B3c6d, w tym D1–D6), zwalnianie (B3c8).

## Wynik gry równy main
`PARKED_CARS` i każde auto (miejsce, kurs, model) równe main; złoty hash bez zmian (nie aktualizuj; jeśli się zmienia, opisz i zatrzymaj się), `hashes:check`, test dwóch równych przebiegów Lublina, `tables:check` (nowe tablice pieczone przez `pnpm map:bake`, kolejność zielona w jednym przebiegu), `scan:diff origin/main report` bez nowych miejsc, orto 0, zapis bez zmian (flagi aut po miejscu).

## Testy
- Nowe testy dopisuj do istniejących plików (np. testy działek i aut nad kaflami); nowy plik testów przesuwa podział shardów CI (ADR-0083, ADR-0109). Fikstury z danymi są w porządku.
- Nowe testy krótkie (bramka „Unit test time”: nowy test do 50% limitu). Miasto raz w `beforeAll(buildCity, CITY_BUILD_MS)`. Limitów nie podnosimy.
- Każdy nowy test czerwony na mutacji (sondy w scratchpadzie, wynik w raporcie).

## Bramki
typecheck, lint, depcheck, `tools/code-health`, `pnpm test:related`, `pnpm hashes:check`, złoty hash bez zmian, test dwóch przebiegów Lublina, `pnpm tables:check`, `pnpm orto:diff` (0), `pnpm scan:diff origin/main report`, `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2 przez seki-heavy), build. **Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6c-raport.md`: pomiar (tabela czytelników przed i po), zmiany z dowodami i mutacjami, wzorce i różnice, bramki z logami (`scratchpad/b3c6c/`), czego nie sprawdzono, obszary cudze, uwagi do B3c6d, gotowe polecenie rejestru (`rej.py replace` dopisujące wynik po wpisie B3c6b2 w akapicie „Cały Lublin”). Odpowiedz krótko z commitami i nazwą gałęzi.
