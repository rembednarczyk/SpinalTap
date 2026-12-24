# Brief B3c5c (ADR-0115): systemy ruchu i policji nad tabelą tras i warstwą `traffic`

Polecenie użytkownika 10.12: „Puść B3c5b i B3c6” (łańcuch Lublina B3c5b → B3c5c → migracja zapisu v58 → B3c6). To jest B3c5c.

## Start
- Gałąź `feat/mapa-kafle-b3c5c` od `origin/feat/mapa-kafle-b3c5b` (PR #1528, PRZYJĘTE przez kuratora k1528 i weryfikatora v1528; czeka na merge po #1513). Gdy #1513 i #1528 wejdą do main, orkiestrator poprosi o dołączenie main.
- Przeczytaj: ADR-0115 (plan B3c5, „Wykonanie B3c5a”, „Wykonanie B3c5b”, „Uwagi do B3c5c”), raporty w scratchpadzie `k1513-raport.md`, `k1528-raport.md`, `v1528-raport.md`, `skala-b3c5b-raport.md`, backlog („Cały Lublin”, warunki k1528).
- Nie pushuj. Commity małe, Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, bez amend, `rm` z pełną ścieżką.

## Zakres (ADR-0115)
Systemy (`traffic-system`, ciała pojazdów, policja: rewiry, `patrolAt`, wezwanie i A* po grafie) czytają tabelę tras (dane trzymane stale) i geometrię tras oraz graf policji z warstwy `traffic` kafli w pamięci, z duchem (pozycja z rozkładu po id trasy i mierze) poza wczytanymi kaflami. Wynik gry przy wczytanym całym mieście ma być równy main co do bitu (złoty hash podłogi, test dwóch równych przebiegów Lublina, `hashes:check`).

Wzorce: Linear Referencing (ISO 19148), pieczona sieć pasów z danymi trzymanymi stale (ZoneGraph/MassTraffic w UE5, World Partition „always loaded”), streaming poziomu w kaflach z symulacją poza zasięgiem uproszczoną do rozkładu (LOD symulacji, „off-screen simulation” jak w Mass/City Sample). Opisz w ADR, czym się różnimy.

## Testy wymagane (ADR + kurator k1528)
1. Wezwanie radiowozu jak na main (ten sam przebieg co `police-call.test.ts`).
2. Kolejność tras i pojazdów niezależna od kolejności wczytania kafli: trzy procesy, trzy kolejności, ten sam skrót.
3. Zasięg wczytania obejmuje `byLane` sąsiada przy krawędzi kafla i krawędzie wchodzące do węzłów (`startsToward` z kafli sąsiadów).
4. k1528 warunek 3, semantycznie: ścieżki gry nad częścią kafli dają id tras, łańcuchów i dzielnic równe tabeli; mutacja „gra liczy id z wczytanych chunków” (`placedChains`/`ROAD_CHAINS` z części) daje czerwony test. Test nie szuka nazw funkcji.
5. k1528: trasa jest jezdna tylko przy wczytanych wszystkich kaflach z `row.tiles` (dziś 3 kawałki < 5 m: Plac Zamkowy > Kowalska 2,57 m w `2_0`, Lubartowska > Królewska 2,32 m w `2_-1` i 3,86 m w `1_-1`). Test na tych przypadkach.
6. `pointAt` na kawałku równy `pointAt` na całej trasie co do bitu (uwaga z ADR: liczyć od punktu `at` z sumą odcinków jak w trasie albo składać trasę z kawałków).

## Kolejność pracy
To duża zmiana symulacji (ryzykowna: jeden PR na zmianę wg CLAUDE.md). Najpierw zaproponuj w ADR-0115 podział B3c5c na kroki, z których każdy jest osobnym PR-em z wynikiem równym main (np. c1: czytnik warstwy `traffic` w sim i składanie tras z kawałków przy wczytanym całym mieście, równe `TRAFFIC_ROUTES`; c2: `traffic-system` i ciała nad kaflami z duchem; c3: policja i graf). Zrób pierwszy krok do końca, z bramkami. Kolejne kroki tylko opisz.

## Bramki pierwszego kroku
typecheck, lint, depcheck, `tools/code-health`, `pnpm test:related`, `pnpm hashes:check`, `pnpm tables:check` (jeśli dotykasz reguł ruchu w sim, to wymaga `pnpm osm:props`, v1528), pełne `pnpm test:rerun sim core app` (VITEST_MAX_WORKERS=2, przez seki-heavy), build. Uwaga: „Unit test time” w CI pada dla testu powyżej 75% limitu 20 s w tempie maina; nowe testy trzymaj krótkie (mediana co najmniej trzech ziaren tam, gdzie jest próg). Limitów nie podnosimy.

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c5c-raport.md`: podział, wykonanie kroku 1, pomiary (pamięć, czas wczytania kafla), testy i mutacje, bramki z logami (katalog `scratchpad/b3c5c/`), czego nie sprawdzono, obszary cudze (core: Architekt), uwagi dla następnych kroków i B3c6. Odpowiedz krótko z commitami i nazwą gałęzi.
