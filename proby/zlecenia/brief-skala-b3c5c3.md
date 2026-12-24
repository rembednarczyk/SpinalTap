# Brief B3c5c3 (ADR-0115): warunki W5b i W4, TrafficTiles.take sprawdza kształt przed zapisem, W6a

Polecenie użytkownika 10.12: łańcuch Lublina B3c5c (c1–c4) → migracja zapisu v58 → B3c6. Scalone: c1 (#1536), c2 (#1544), B3c5c3a (#1548, W5a), B3c5c3b (#1551, W6: import sim i app nie czyta treści chunków). Ten etap to c3.

## Start
- Gałąź `feat/mapa-kafle-b3c5c3` od `origin/main` (zawiera #1551 i docs #1555).
- Przeczytaj: ADR-0115 (plan B3c5c, wykonanie c1, c2, B3c5c3a, B3c5c3b), `docs/backlog.md` (akapit „Cały Lublin”, wpisy 10.12: W5b, W4, vb3c5c2 o `TrafficTiles.take`, W6a), w scratchpadzie `kb3c5c3b-raport.md`, `v1551-raport.md`, `skala-b3c5c3b-raport.md` (uwagi do c3), `vb3c5c2-raport.md`, `kb3c5c2-raport.md`.
- Nie pushuj. Tylko nowe commity, bez amend i reset. Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, `rm` z pełną ścieżką.

## Zakres
1. **W5b:** test W2 na punktach, o które gra naprawdę pyta (rogi aut `endsOffLanes`, środki `fits`, `clearRuns` barier, punkty tłumu), per chunk przy samym pierścieniu jego kafla: zero błędów „not loaded” i wynik równy main. Od W6 import nie czyta chunków, więc da się to policzyć bez okna otwartych duchów. Każde znalezione zapytanie poza pierścieniem napraw u przyczyny (zakres zapytania, kafel pod spodem) albo opisz w raporcie, jeśli wymaga zmiany poza sim/app.
2. **W4:** w `TRAFFIC_RANGE.high` z domknięciem zero tras jezdnych z `then` do ducha, na środkach kafli i siatce co ćwierć kafla (test). Jeśli test pada, poprawka w budowie tras.
3. **`TrafficTiles.take`** (vb3c5c2): dziś zapisuje węzły i krawędzie po kawałkach, więc warstwa bez tablicy `nodes` rzuci dopiero po zapisie części kawałków. Sprawdzaj kształt `nodes` i `edges` razem z resztą przed jakimkolwiek zapisem (wzorzec: walidacja przed mutacją / transakcja „wszystko albo nic”). Test: uszkodzona warstwa nie zostawia żadnego kawałka zapisanego, a ponowienie z poprawną daje stan równy świeżemu.
4. **W6a:** dopisz punkt QUAY do `packages/app/test/import-over-ring.test.ts` (najostrzejszy pierścień: 4 kafle, 19 duchów).
- Wzorce: Virtual Proxy / Lazy Initialization (PoEAA) dla duchów, World Partition (ring streaming); dla W4 domknięcie grafu w zasięgu. Opisz różnice w ADR-0115 („Wykonanie (B3c5c3)”).
- Poza zakresem: W3 i W1 na rewirach (c4), sylwetka zamku W7 (B3c6), migracja zapisu.

## Wynik gry równy main
Złoty hash bez zmian (nie aktualizuj; jeśli się zmienia, opisz i zatrzymaj się), `hashes:check`, test dwóch równych przebiegów Lublina, `tables:check`, skan bez nowych miejsc, zapis bez zmian.

## Testy
- Nowe testy krótkie: bramka „Unit test time” odrzuca nowy test ponad 50% limitu 20 s w tempie main (i każdy ponad 75%). Pierwsze zbudowanie miasta jako oprawa pliku (`beforeAll(buildCity, CITY_BUILD_MS)` w app, wzorzec z #1451) albo pomiar na lekkich danych. Limitów nie podnosimy.
- Każdy nowy test ma pokazać czerwień na mutacji (sonda mutacyjna w scratchpadzie, wynik w raporcie).

## Bramki
typecheck, lint, depcheck, `tools/code-health`, `pnpm test:related` (bez argumentu), `pnpm hashes:check`, złoty hash bez zmian, test dwóch równych przebiegów Lublina, `pnpm tables:check`, `pnpm orto:diff` (0), `pnpm scan:diff origin/main report` (bez nowych miejsc), `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2 przez seki-heavy), build; lokalnie `tools/test-time/src/compare.ts` dla nowych testów, jeśli się da. e2e tylko `pnpm e2e e2e/smoke-play.spec.ts`, jeśli zmienia się rozruch w app. **Nie kończ pracy, dopóki każda bramka nie da wyniku; nie zostawiaj testów w tle i nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c5c3-raport.md`: W5b (lista zapytań poza pierścieniem przed i po, per chunk), W4 (wynik testu, poprawki), `TrafficTiles.take` (dowód), W6a, wzorce i różnice, mutacje, bramki z logami (`scratchpad/b3c5c3/`), czego nie sprawdzono, obszary cudze, uwagi do c4 (W3, W1 na rewirach) i gotowe polecenie rejestru dla orkiestratora. Odpowiedz krótko z commitami i nazwą gałęzi.
