Zadanie: ADR-0115, krok B3b2b (sim, reszta treści ulicy per chunk i leniwie): `crowd-barriers`, `fara-holo-plan`, `district-targ` i `LUBLIN_STREET_PROPS` (`props.ts`), według planu w ADR-0115, sekcja „Wykonanie (B3b2a, 5.12)”. Do tego bezpiecznik łańcuchów ulic z uwag #1406 (punkt 3 niżej). Auta per kafel (osobny PR treści, decyzja (b)) i B3b3 nie wchodzą w ten krok.

Stan na main: B3b1 (#1403) i B3b2a (#1406, 53b8b4c4) scalone; dług i proponowane kontrole skanu z przeglądów #1406 w ADR-0115 pod „Dług dalej” sekcji B3b2a (#1407).

Przeczytaj:
- ADR-0115: „Wykonanie (B3b1)”, „Wykonanie (B3b2a)” z długiem; ADR-0114 (E1b, E1c), ADR-0046, ADR-0031;
- raporty w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad: skala-b3b2-raport.md (poprzedni krok, sondy w skala-b3b2/), v1406-raport.md, k1406-raport.md; wzór testu z chunkami-duchami w `packages/sim/test/terrain-tiles.test.ts` i testach B3b2a;
- docs/agenci-zasady.md.

Gałąź `feat/mapa-kafle-b3b2b` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-b3b2b origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami. Maszynę dzieli agent ogólny (G-1122 latarnia na murku, zmienia generator mebli i barier w `tools/osm-import` i może dotknąć `props`; jeśli trafisz na jego zmiany na main, scal zwykłym `git merge -m` ze stopką). Nie pushuj.

## Zakres
1. Każdy moduł z listy liczy treść chunka przy pierwszej potrzebie, z zasięgiem swojej zależności pod testem, bez czytania treści chunków spoza zasięgu. Wynik i kolejność bitowo te same co na main, deterministycznie, w kilku kolejnościach pierwszych zapytań.
2. Najpierw zmierz i opisz zasięg zależności każdego modułu (meble ulicy przy narożnikach i wzdłuż łańcuchów, bariery tłumu wzdłuż krawężników, plan hologramów Fary, targ), koszt przy imporcie.
3. **Bezpiecznik łańcuchów (uwaga weryfikatora i kuratora #1406):** w `streetChainsOf` `of(c)` każda nazwa ulicy z treści chunka `c` musi mieć `c` w swoim zasięgu z warstwy `map`, inaczej jawny błąd z nazwą ulicy i chunka; wpis warstwy z id spoza listy chunków daje jasny błąd zamiast „reading 'streets'”. Test, który pada bez bezpiecznika (sonda z usuniętym wpisem warstwy).
4. Kontrola skanu `chain-piece-uncovered` (każdy kawałek ulicy z ruchem leży na łańcuchu, baza 0), jeśli zmieści się w kroku; inaczej zostaw w długu.

## Testy i wzorce
- Wynik dla gracza bez zmian: złoty hash podłogi, dwa równe przebiegi Lublina, `hashes:check`, `tables:check`, skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`), tłum przy barierach i meble jak main.
- Test z chunkami-duchami: każdy moduł z częścią miasta w zasięgu daje ten sam wynik co z całym miastem, a brak zależności kończy się jawnym błędem.
- Sondy mutacyjne: zły zasięg, kolejność per chunk zamiast miasta.
- `pnpm bench:ab origin/main HEAD`, pary przeplatane: import sim, `setup`, nowa gra, sterta, teleport na Nabrzeże. Czas istniejących testów sim w parze z main (ADR-0083) i gorące pętle po leniwych listach.
- Wzorce jak w B3b1 i B3b2a (Lazy Load, Spatial Partition, World Partition, memoizacja z grafem zależności). Różnice w ADR-0115, nowa sekcja „Wykonanie (B3b2b)”, z długiem dla aut per kafel, B3b3 i B3c.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod wyjścia 0), `pnpm depcheck`, `pnpm build`; testy core, sim, engine, app, persistence; `pnpm exec vitest run tools/code-health`; `tables:check`, `hashes:check`, złoty hash bez zmian, skan bez nowych miejsc. Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy, także commit scalenia (`git merge -m` zamiast `pnpm merge:main`, który nie dodaje stopki), kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3b2b-raport.md: zasięgi zależności, rozwiązanie, bezpiecznik łańcuchów z dowodem, liczby przed i po, wynik wobec main, testy i sondy, dług, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
