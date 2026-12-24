## Co
ADR-0115, krok B3b3b2a: sceny w grafie importów modułów miejsc liczone przy pierwszej potrzebie (Lazy Load, Virtual Proxy). 8 z 10 modułów miejsc (`lublin/places`, `territory-groups`, `kanal-patrols`, `encounter-rewards`, `contract-hooks`, `district-kanal`, `devices`, `contract-plans`) wczytuje się nad samymi chunkami miejsc gry z B3b1; `schedules` i `crowd` (metro, sceny mapy świata, sieć ruchu) przechodzą do B3b3b2b z planem w ADR i zapadką w teście.

- Sceny leniwe: myjnia, Brama Krakowska, W-3 (nabrzeże, wieża, pas publiczny, detal, `W3_PROPS`, `W3_BARRIERS`, `W3_SCENERY`), Alchemia (P-2, pawilon, targ), M0, podwórko Koi; cięcia grafu przez moduły z samymi liczbami (`alchemia/shelter-room.ts`, `alchemia/parking-plan.ts`, Extract Module).
- Poprawki znalezione testem chunków-duchów: `lazyArray` po wyjątku liczy się od nowa; `buildingWalls.load` oznacza chunk dopiero po udanym odczycie (wcześniej mur przy sake Hideo wychodził 44 m zamiast 1,99 m po błędzie).
- `places-ghosts.test.ts` (10 testów), uwagi z przeglądów #1415 (pomosty Mełgiewskiej, Zamkowej i kładka w `places-tiles`, `CROWD_SPOTS` w `places-lazy`), ADR-0115 „Wykonanie (B3b3b2a, 5.12)”.

## Liczby
Odczyty terenu przy imporcie modułu miejsc: 446–967 → 5; czas importu modułu ok. −50%. `bench:ab` (6 par): całość −2,8%, import `@seki/sim` bez zmian (całe miasto czytają jeszcze sceny B3b3b2b i sieć ruchu).

## Równość z main
Skróty treści, postaci, `GAME_PROPS`, `SEAT_SPOTS`, brył, symulacji (nowa gra, 200 kroków) i zapisu bajt w bajt równe main w trzech kolejnościach pierwszych odczytów; złoty hash bez zmian; `hashes:check`, `tables:check`; skan 4803 → 4803 bez nowych miejsc; `SAVE_SCHEMA_VERSION` bez zmian. Sondy mutacyjne 26/27 czerwone (zielona: cięcie grafu w `devices` tylko na przyszłość).

## Bramki
typecheck, lint, depcheck, code-health, build; sim, core, persistence (3743 testy), engine, app (3010 testów).

## Czego nie sprawdzono
e2e i przeglądarka (czas startu); `orto:diff --box` (skróty brył równe main); pomiary przy obciążeniu do 7,4.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
