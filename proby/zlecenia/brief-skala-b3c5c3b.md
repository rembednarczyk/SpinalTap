# Brief B3c5c3b (ADR-0115): import sim i app bez odczytu treści chunków (warunek W6 kuratora, przed c3)

Polecenie użytkownika 10.12: łańcuch Lublina B3c5c (c1–c4) → migracja zapisu v58 → B3c6. Scalone: c1 (#1536), c2 (#1544), B3c5c3a (#1548, W5a: mapa miasta pieczona). Kurator kb3c5c3a postawił warunek W6 **przed c3**: sam import modułów gry czyta treść chunków spoza pierścienia gracza, więc gra wczytująca tylko kafle wokół gracza padnie przy starcie.

## Start
- Gałąź `feat/mapa-kafle-b3c5c3b` od `origin/main` (zawiera #1548 i docs #1550).
- Przeczytaj: ADR-0115 (plan B3c5c, wykonanie c1, c2, B3c5c3a), `docs/backlog.md` (akapit „Cały Lublin”, wpis 10.12 o W6), w scratchpadzie `kb3c5c3a-raport.md` (§4 i sondy `topo-kb3c5c3a/probe/import-reads.txt`, `start-import.txt`), `skala-b3c5c3a-raport.md` (uwagi do c3), `kb3c5c2-raport.md`.
- Nie pushuj. Tylko nowe commity, bez amend i reset. Conventional Commits po polsku, stopka:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
- Testy z korzenia worktree, ciężkie przez `/home/user/bin/seki-heavy`. Bez `git stash`, `rm` z pełną ścieżką.

## Problem (kb3c5c3a §4)
- Import sim czyta 5 kluczy treści: teren 4 chunków przez `alchemia/arkady.ts` `LANDING_TOP` i `lublin/sites.ts:32` (`CAR_WASH_PLACE = rawHeight(...)`), `props.krakowskie-2-1` przez `alchemia/deptak-stalls.ts:40` (`DEPTAK_*`).
- Import `packages/app/src/city-map.ts` czyta 115 kluczy z 23 chunków (całe miasto) przez `presenters/metro-map.ts:65` `NEAR_POINTS`, liczone przy ładowaniu modułu z pozycji startowych aktorów.
- Nad samym pierścieniem START import `city-map` rzuca na `nabrzeze-0-0`; wokół nabrzeża import sim rzuca na `krakowskie-2-1`.
- Test W5a (`packages/app/test/city-map-game.test.ts`) otwiera duchy na czas ładowania modułów i to ukrywa.

## Zakres
- `NEAR_POINTS`, `LANDING_TOP`, `CAR_WASH_PLACE.y` i `DEPTAK_*` liczone leniwie (przy pierwszym czytelniku, z kaflem pod spodem wczytanym albo z głośnym błędem ducha) albo pieczone (tablica pod testem równości pieczenia jak `city-map-game.generated.ts` lub pod `tables:check`). Wybór per stała z uzasadnieniem w ADR-0115 („Wykonanie (B3c5c3b)”). Zasada z k1498: leniwe budowanie nie może utrwalić wartości z niewczytanego kafla.
- Szukaj innych odczytów przy imporcie w grafie sesji (sonda szpiega jak w kb3c5c3a), nie tylko tych pięciu.
- Wzorce: Lazy Initialization / Virtual Proxy (PoEAA, Fowler) dla wartości leniwych, dane pieczone offline (jak B3c5c3a) dla pieczonych; opisz różnice.
- Wynik gry równy main: złoty hash, `hashes:check`, test dwóch równych przebiegów Lublina, `tables:check`, skan bez nowych miejsc, zapis bez zmian.

## Testy (W6)
- Test importu `@seki/sim` i modułów app z grafu sesji (`city-map`, `metro-map`, `game-session`) nad pierścieniem START i nad pierścieniem nabrzeża (`NABRZEZE`), z duchami zamkniętymi od początku (bez okna otwarcia): zero błędów, zero odczytów duchów.
- Test W5a ładuje moduły bez okna otwartych duchów.
- Mutacja „`NEAR_POINTS` liczone przy imporcie” daje czerwony test (sonda mutacyjna w scratchpadzie, wynik w raporcie); podobnie dla co najmniej jednej stałej sim.
- Równość wartości leniwych/pieczonych z main przy całym mieście.
- Nowe testy krótkie (Unit test time: test > 75% z 20 s w tempie maina pada). Limitów nie podnosimy.

## Bramki
typecheck, lint, depcheck, `tools/code-health`, `pnpm test:related` (bez argumentu), `pnpm hashes:check`, złoty hash podłogi bez zmian (nie aktualizuj; jeśli się zmienia, opisz i zatrzymaj się), test dwóch równych przebiegów Lublina, `pnpm tables:check`, `pnpm orto:diff` (0), `pnpm scan:diff origin/main report` (bez nowych miejsc), `pnpm test:rerun sim core app persistence` (VITEST_MAX_WORKERS=2 przez seki-heavy), build. e2e tylko `pnpm e2e e2e/smoke-play.spec.ts`, jeśli zmienia się rozruch w app. **Nie kończ pracy, dopóki każda bramka nie da wyniku; nie zostawiaj testów w tle i nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
`/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c5c3b-raport.md`: wybór per stała i powód, wzorce i różnice, zmiany, testy W6 z dowodem (mutacje), lista odczytów przy imporcie przed i po (sim, app), bramki z logami (`scratchpad/b3c5c3b/`), czego nie sprawdzono, obszary cudze, uwagi do c3 (W5b, W4, `TrafficTiles.take` sprawdza `nodes`/`edges` przed zapisem kawałków). Odpowiedz krótko z commitami i nazwą gałęzi.
