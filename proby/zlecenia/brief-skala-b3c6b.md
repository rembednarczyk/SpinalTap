# Brief B3c6b (ADR-0115): systemy ruchu nad częścią kafli

Polecenie użytkownika 10.12: łańcuch Lublina v58 → B3c6 (podzielony na a–d). Scalone: B3c5c4 (#1564), v58 (#1569). B3c6a (#1577, PRZYJĘTE przez kuratora i weryfikatora) czeka na CI. Ten krok to B3c6b: systemy ruchu nad częścią kafli. Wynik gry równy main przy całym mieście.

## Start
- Gałąź `feat/mapa-kafle-b3c6b` od `origin/feat/mapa-kafle-b3c6a` (56603304). Gdy #1577 wejdzie do main, orkiestrator napisze; wtedy wciągnij `origin/main` merge'em ze stopką, bez rebase.
- Przeczytaj: ADR-0115 („Wykonanie (B3c5c3)”, „Wykonanie (B3c5c4)” z sekcją „Czego B3c5c4 nie robi”, „Wykonanie (B3c6a)”, wiersze B3c6a–d w tabeli planu), w scratchpadzie `skala-b3c5c4-raport.md` (§11), `skala-b3c6a-raport.md`, `kb3c6a-raport.md` (warunki W1–W6).
- Nie pushuj. Tylko nowe commity, bez amend i reset. Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, `rm` z pełną ścieżką.

## Zakres (z „Czego B3c5c4 nie robi”)
1. **Pomiar przed zmianą:** sonda duchów nad pierścieniami startu, Nabrzeża i QUAY przy krokach symulacji z ruchem (radiowozy na rozkładzie, wezwanie policji, pojazdy cywilne). Lista każdego błędu ducha z czytelnikiem i rodzajem odczytu (import, pierwsze użycie, każdy krok).
2. **Graf policji z kafli:** `laneGraph` liczy graf z punktów `TRAFFIC_ROUTES`; `laneRoute`, `nearestLanePoint`, `lanePointsNear`, `startsToward`, `comingIn` (`lanePoint`), `wayBack`, `beatOn` czytają punkty tras. Przenieś je na graf z kafli (`reader.nodes`, `reader.out`) albo pełną topologię w tabeli (węzły, koszty). A* z celem poza pamięcią: dowód równości z A* po całym grafie (test na parach start/cel nad pierścieniem) albo uzasadniony błąd z nazwą.
3. **`traffic-system`:** pojazd na trasie-duchu (trasa i miara, ISO 19148 jak w planie c3), `then` w ducha (gość kończy się, nie czyta ducha), `boxes` przy imporcie, ciała pojazdów.
4. **Gorący czytelnicy:** duch to `Proxy`; nic w kroku symulacji ruchu nie może czytać pól ducha co klatkę. Sonda jak w B3c6a.
5. Jeśli zakres przekracza ok. 25 plików albo dwa duże systemy, podziel na B3c6b1 (graf i A*) i B3c6b2 (traffic-system), oddaj b1 i opisz b2.
- Wzorce: World Partition (dane zawsze wczytane: topologia w tabeli), liniowe odniesienie (ISO 19148), Virtual Proxy i duch, A* z dopuszczalną heurystyką (Hart, Nilsson, Raphael 1968) i dowód równości ograniczonego przeszukiwania; opisz różnice w ADR-0115 („Wykonanie (B3c6b)”).
- Poza zakresem: auta przy krawężniku (B3c6c), świat symulacji w `setup` i rozruch (B3c6d), zwalnianie (B3c8).

## Wynik gry równy main
Złoty hash bez zmian (nie aktualizuj; jeśli się zmienia, opisz i zatrzymaj się), `hashes:check`, test dwóch równych przebiegów Lublina, `tables:check` (nowe tablice dopisane i pieczone przez `pnpm map:bake`), skan bez nowych miejsc, orto 0, zapis bez zmian, patrole i wezwania policji jak na main (`police-patrol.test.ts`, testy wezwania), ruch cywilny jak na main.

## Testy
- Nowe testy krótkie: bramka „Unit test time” odrzuca nowy test ponad 50% limitu w tempie main. Miasto budowane raz w `beforeAll(buildCity, CITY_BUILD_MS)`. Limitów nie podnosimy.
- Każdy nowy test pokazuje czerwień na mutacji (sondy w scratchpadzie, wynik w raporcie).
- Jeśli dodajesz tablicę do `map:bake`, ułóż kolejność tak, żeby `map:bake` był zielony w jednym przebiegu (warunek W3 kuratora kb3c6a).

## Bramki
typecheck, lint, depcheck, `tools/code-health`, `pnpm test:related` (bez argumentu), `pnpm hashes:check`, złoty hash bez zmian, test dwóch równych przebiegów Lublina, `pnpm tables:check`, `pnpm orto:diff` (0), `pnpm scan:diff origin/main report` (bez nowych miejsc), `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2 przez seki-heavy), build. **Nie kończ pracy, dopóki każda bramka nie da wyniku; nie zostawiaj testów w tle i nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6b-raport.md`: pomiar (tabela czytelników), zmiany z dowodami i mutacjami, wzorce i różnice, bramki z logami (`scratchpad/b3c6b/`), czego nie sprawdzono, obszary cudze, uwagi do B3c6c–d, gotowe polecenie rejestru (`rej.py replace` dopisujące wynik na końcu akapitu „Cały Lublin”). Odpowiedz krótko z commitami i nazwą gałęzi.
