Zadanie: ADR-0115, krok B3b2 (sim, treść ulicy per kafel i leniwie). Plan: ADR-0115 „Wykonanie (B3b1, 5.12)”, punkt B3b2: `ROAD_CHAINS` (`roads.ts`), auta zaparkowane per kafel (decyzja użytkownika (b)), `parked-room`, `traffic-parking`, `crowd-kerb-parks`, `crowd-barriers`, `fara-holo-plan`, `remembrance`, `district-targ` i `LUBLIN_STREET_PROPS` (`props.ts`).

Stan na main: B3b1 scalony (#1403: teren, pomosty, nawierzchnie per kafel; `TERRAIN_RANGE` 720 m; chunk-duch rzuca błąd z nazwą). Tabela czytelników z pomiarem przed zmianą jest w ADR-0115 pod B3b1.

Przeczytaj:
- ADR-0115 w całości, zwłaszcza „Wykonanie (B3b1)” z długiem i §6–§8; ADR-0114 (E1b, E1c: `lazyRecord`, `SpatialHash`); ADR-0046, ADR-0031;
- raporty B3b1 w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad: autora skala-b3b-raport.md (i katalog skala-b3b/ z sondami, które możesz użyć ponownie), weryfikatora v1403-raport.md, kuratora k1403-raport.md (punkt 2 dotyczy tego kroku; łańcuchy na granicach kafli w topo-k1403/chains.txt);
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b3b2-ulica` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3b2-ulica origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę dzieli drugi agent. Nie pushuj (w B3b1 gałąź została wypchnięta mimo zakazu; tym razem nie).

## Zakres
1. Każdy moduł z listy liczy treść chunka przy pierwszej potrzebie, z zasięgiem swojej zależności pod testem (jak `TERRAIN_RANGE`), bez czytania treści chunków spoza zasięgu. Wynik i kolejność bitowo te same co na main, deterministycznie.
2. **Ciągłość ulic (wymaganie kuratora).** 41 ze 143 łańcuchów ulic przecina granicę kafla, w tym 28 dla aut; liczba pasów jest brana z większości długości całej ulicy, a 40 łańcuchów aut ma ulicę o różnej liczbie pasów (Tysiąclecia 3/4, Solidarności 3/5, Lubartowska 1/2/3). Łańcuchy (punkty, końce, pasy, kierunek) mają być równe całemu miastu przy rejestrze z częścią kafli w zasięgu. Jeśli liczba pasów zależy od całej ulicy, zasięg łańcucha to cała ulica (albo dane pasów liczone przy imporcie do kafla): wybierz z uzasadnieniem i pomiarem kosztu.
3. **Nowa kontrola skanu** (`tools/glitch-scan`): koniec łańcucha aut najwyżej 1 m od wewnętrznej granicy kafla, gdy ulica o tej nazwie ciągnie się dalej (ślepy koniec na szwie). Liczba bazowa na main (oczekiwane 0), test.
4. Auta zaparkowane per kafel: sprawdź, czy decyzja (b) wymaga osobnego PR-u treści (jak opisuje ADR); jeśli tak, zrób w tym PR-ze tylko leniwe liczenie bez zmiany treści i opisz plan.
5. Jeśli całość się nie mieści, podziel (np. B3b2a drogi i auta, B3b2b tłum, bariery i meble), zrób pierwszą część i zapisz plan reszty w ADR.

## Testy i wzorce
- Wynik dla gracza bez zmian: złoty hash podłogi, dwa równe przebiegi Lublina, `hashes:check`, `tables:check`, skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`), ruch aut i tłum jak main.
- Test z chunkami-duchami (wzór `terrain-tiles.test.ts`): każdy moduł z częścią miasta w zasięgu daje ten sam wynik co z całym miastem, a brak zależności kończy się jawnym błędem; najlepiej dla wszystkich chunków, jeśli zmieści się w ok. 5 s, inaczej reprezentatywne z uzasadnieniem.
- Sondy mutacyjne: zły zasięg, łańcuch ucięty na granicy, kolejność per kafel zamiast miasta.
- `pnpm bench:ab origin/main HEAD`, pary przeplatane: import sim, `setup`, nowa gra, sterta, teleport na Nabrzeże. Czas istniejących testów sim w parze z main (ADR-0083; w B3b1 leniwa tablica z Proxy w pętli testu zwolniła plik dwukrotnie, więc sprawdź gorące pętle po leniwych listach).
- Wzorce jak w B3b1: Lazy Load (Fowler), Spatial Partition (Nystrom), World Partition (Unreal), memoizacja z grafem zależności; dla łańcuchów: segmentacja grafu dróg na kafle ze szwami (np. kafle wektorowe Mapbox/OSM z buforem na krawędzi). Różnice w ADR-0115, nowa sekcja „Wykonanie (B3b2)”, z długiem dla B3b3 i B3c.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod wyjścia 0, nie tylko puste wyjście), `pnpm depcheck`, `pnpm build`; testy core, sim, engine, app, persistence; `pnpm exec vitest run tools/code-health`; `tables:check`, `hashes:check`, złoty hash bez zmian, skan bez nowych miejsc. Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip` (także w pierwszym commicie), małe commity; każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3b2-raport.md: zasięgi zależności modułów, rozwiązanie łańcuchów i pasów, kontrola skanu z liczbą bazową, liczby przed i po, wynik wobec main, testy i sondy, dług, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
