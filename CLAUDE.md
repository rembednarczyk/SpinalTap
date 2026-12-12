# Zasady pracy w repozytorium (ludzie i agenci)

Pełny kontekst: `docs/seki-senshi-plan.md` (§11–13) i `docs/adr/`.

## Start nowej sesji
Sesje w chmurze nie mają pamięci między sobą: trwałe jest tylko to, co jest wypchnięte do repo. Na starcie przeczytaj:
- `docs/backlog.md` (sekcja „Następne”): otwarte prace i ich kolejność;
- `docs/decyzje.md`: stałe decyzje użytkownika o sposobie pracy i produkcie (zamknięte pozycje backlogu są w `docs/backlog-archiwum.md`, czytanym tylko w razie potrzeby);
- `docs/glitches.md`: statusy glitchy, w tym „w naprawie” i „w PR #…”;
- `.claude/agents/orchestrator.md` („Lekcje z pracy”), jeśli prowadzisz agentów;
- otwarte PR-y w GitHubie.

Praca agentów w worktree, której nie zintegrowano i nie wypchnięto, ginie z kontenerem. Stan i decyzje zapisuj w rejestrze i backlogu na bieżąco.

## Własność pakietów
| Obszar | Pakiet / katalog |
|---|---|
| Architekt | root, `docs/adr`, `packages/core/src/ports`, `packages/core/src/events`, `packages/core/src/commands` |
| Core Domain | `packages/core` (poza kontraktami) |
| Simulation / ECS | `packages/sim` (poza `systems/ai`) |
| AI / NPC | `packages/sim/src/systems/ai` |
| Rendering / NPR | `packages/engine/src/{renderer,npr,effects}` |
| Physics & Controller | `packages/engine/src/camera` |
| Input | `packages/engine/src/input` |
| Audio | `packages/engine/src/audio` |
| Narrative | `packages/narrative` |
| UI / HUD | `packages/ui` |
| Persistence | `packages/persistence` |
| Infra / Build | `packages/app`, `tools`, `.github`, konfiguracje w root |
| QA | `e2e`, testy przekrojowe |

Zmiana w cudzym obszarze idzie przez zmianę kontraktu (port, typ zdarzenia, komenda) z ADR-em, jeśli zmienia granice.

## Reguły twarde
- `core` nie importuje niczego spoza siebie. `sim` tylko `core`. UI nie zna `engine` ani `sim`.
- Babylon importuje wyłącznie `packages/engine/src/babylon.ts`.
- W `core` i `sim`: bez `any`, bez `Math.random`, `Date.now`, `performance.now`. Losowość przez `RandomPort`, czas przez `ClockPort`.
- Kolejność systemów ECS tylko w `createSystems()`.
- Bez god objectów (ADR-0031): plik źródłowy do 500 linii, funkcja i komponent do 120 (ESLint pilnuje; wyjątki tylko dla tabel z danymi). Klasa powyżej 20 metod to god object: zapadka `tools/code-health` trzyma listę z bazą, która tylko spada (`GOD_BASELINE=update` w commicie podziału), a nowa klasa ponad limit to czerwony test. Nowa funkcja w app dostaje własny kontroler i prezenter, w UI wąski interfejs intencji i hook, w engine własną część za fasadą `BabylonRenderer`.
- Zmiana schematu zapisu: podbij `SAVE_SCHEMA_VERSION` i dodaj migrację w `packages/persistence/src/migrations.ts` z testem.
- Zmiana reguł symulacji zmienia złoty hash podłogi testowej w `packages/sim/test/determinism.test.ts` (mały świat poza miastem: zmiana treści `lublin` ani tablic go nie rusza, a Lublin sprawdza tam test dwóch równych przebiegów bez złotej liczby). Aktualizuj go tylko ręcznie (`vitest -u`) i napisz w commicie, która reguła go zmieniła; `pnpm hashes:check --write` go nie zapisuje.
- Zmiana wyglądu NPR: `pnpm build && pnpm exec playwright test e2e/npr-perf.spec.ts --update-snapshots=all`, a nową migawkę obejrzyj przed commitem.
- Teksty dla gracza (ADR-0056): angielski domyślny, polski w opcjach. Nowy tekst trafia do katalogów `i18n/{en,pl}` w obu językach, a `core` i `sim` trzymają klucze, nie zdania. Skan `tools/i18n-scan` liczy polskie literały poza katalogami: baza tylko spada (`I18N_BASELINE=update`). Polski katalog zmieniasz tylko świadomie, bo gracz z polskim ustawieniem nie powinien widzieć zmian przy samym tłumaczeniu.

## Wzorce i standardy
- Zanim zaproponujesz albo zbudujesz rozwiązanie na prośbę użytkownika, poszukaj gotowego wzorca: wzorca projektowego, algorytmu, standardu branżowego albo przyjętej praktyki w grach i silnikach (np. wzorce GoF i z „Game Programming Patterns”, ECS, nawigacja po siatce i polach przepływu, LOD, standardy OSM/GIS). Podaj nazwę wzorca i źródło, dopasuj do niego nasze rozwiązanie i opisz, czym się od niego różnimy i dlaczego.
- Dotyczy to też briefów dla agentów i ADR-ów: brief i ADR wymieniają wzorzec, na którym opiera się zmiana, albo piszą wprost, że takiego nie ma.

## Lokacje i wnętrza
- Każde nowe albo przerabiane miejsce (pomieszczenie, budynek, plac, wnętrze zadania) robimy według `docs/zasady-lokacji.md`. Najważniejsze punkty:
  - gęsto, w trzech warstwach (architektura, duże obiekty, drobiazg);
  - kontrast techniki i biedy;
  - ostre sztuczne światło;
  - ślad świeżej obecności;
  - schody i windy w trzonach, jak w prawdziwych budynkach;
  - rysunek i bryła o tym samym kształcie;
  - modele gry przed własnymi pudełkami;
  - komiksowy realizm: kształt, proporcje i detal jak w rzeczywistości, komiks tylko w tuszu, świetle i palecie; bez brył zastępczych (kula zamiast korony, pudło zamiast bluszczu), uproszczenie tylko jako LOD z daleka i na telefonie.
- Zasady użytkownika z 22.11 (`docs/zasady-lokacji.md` §12–§17): blockout na siatce 0,5 m, kontrast ciasno i szeroko, próg między pomieszczeniami; światło 60-30-10, bez światła znikąd, lampy przycięte do swojego pomieszczenia, kontrast funkcjonalny drzwi, terminali i łupu; wyposażenie makro, mezo i mikro, drobiazg w skupiskach; połysk obok matu, emisja z umiarem; frakcja miejsca (ulica, technika, korporacja); dźwięk ze źródła. Każdy sklep, lokal, tunel i poziom garażu to osobne wnętrze z kartą.
- Każde pomieszczenie ma kartę w `docs/pomieszczenia/` (historia, klimat, przeznaczenie, inwentarz docelowy, frakcja z audytem zasad i inwentarz gry z pomiarami z `pnpm rooms:write`), a detal z inwentarza budujemy skryptami Blendera w `tools/blender/` (`docs/zasady-lokacji.md` §11, ADR-0098).

## Testy (ADR-0046)
- Logikę i UI sprawdzaj testami sesji bez renderera (`packages/app/test`, fałszywy `RenderPort`) i testami komponentów (`packages/ui/test`). Przeglądarka tylko do rozruchu, rysowania (migawka NPR, budżety, modele), układu HUD na telefonie i dotyku.
- Testy krokują symulację (`freeze` + `step`) i czekają na stan gry, nie na zegar.
- Podniesienie limitu czasu albo budżetu nie jest poprawką. Najpierw ustal przyczynę (ślad, nagranie, pomiar). Wyjątek wymaga uzasadnienia w commicie i wpisu do długu w ADR-0046.
- Przed commitem `pnpm test:related` (testy zależne od zmienionych plików, `tools/test-related`), pełne testy pakietów po nim. Test walki albo symulacji z progiem liczy medianę co najmniej trzech ziaren.
- Lokalne e2e: `pnpm e2e e2e/<spec>.spec.ts`. Skrypt trzyma jedną przeglądarkę na maszynę i daje własny port na checkout. Agenty puszczają tylko spece swojej zmiany; pełny zestaw puszcza CI.
- Czas klatki pod SwiftShaderem to raport. Bramką są wywołania rysowania i aktywne siatki.

## Glitche (ADR-0054)
- Rejestr otwartych spraw: `docs/glitches.md`, naprawione w `docs/glitches-archiwum.md`; triage: umiejętność `glitch-triage`; zespół: `.claude/agents/` (`orchestrator` jako główny agent sesji, `glitch-hunter`, `glitch-fixer`, `feature-builder`, `change-verifier`).
- Jedna zmiana, jedna gałąź i jeden PR; ryzykowne zmiany (symulacja, renderer, ruch, zapis) zawsze osobno.

## Topografia Lublina
- Miasto ma się zgadzać z prawdziwym Lublinem (OSM i NMT, ADR-0042). Cyberpunkowa warstwa leży na nim, nie zastępuje go.
- Każde odstępstwo jest w `docs/topografia.md`: celowe z powodem, niezamierzone ze zgłoszeniem glitcha. Zmiana importu, danych mapy, kafli, scen, terenu, rozstawienia w `mapcity` albo pierścienia kafli (`CONTENT_REACH`) przechodzi przegląd agenta `topography-curator`. Refaktoryzacja treści `lublin` z grą równą main co do bitu i bez zmian kafli, danych i pierścienia idzie bez kuratora: weryfikator odpowiada na jego pytania z briefu (decyzja 12.12).
- Skan `tools/glitch-scan/test/glitch-scan.test.ts` znajduje znane rodzaje glitchy w całym mieście i porównuje ich miejsca z bazą `tools/glitch-scan/test/baseline/` (lista znanych miejsc, #493): każde nowe miejsce to czerwony test, nawet gdy suma spada. Poprawka usuwa miejsca z bazy (`pnpm scan:update`) w tym samym commicie; dodanie miejsca tylko świadomie (`GLITCH_BASELINE=accept`) z uzasadnieniem w commicie. `pnpm scan:diff origin/main report` pokazuje przybyłe i ubyłe. Nowy policzalny rodzaj dostaje kontrolę w skanie.
- Poprawka glitcha: test pada bez niej i przechodzi z nią, jeden glitch na commit.

## Definition of Done
Zielone: `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:coverage`, `pnpm build` lokalnie u autora; e2e najwyżej jeden spec zmiany lokalnie, pełne `pnpm test:e2e` w CI (PR otwierany od razu po oddaniu pracy jako gotowy, bo szkic nie uruchamia CI; weryfikator czyta wynik z CI). Zmiana widoczna dla gracza: plik w `changelog.d/`, nie edycja `CHANGELOG.md`. Zmiana tylko w dokumentacji (`docs/**`, `changelog.d/**`, `*.md`) nie uruchamia testów w CI, ani w PR, ani na main. Conventional Commits, małe zmiany.
