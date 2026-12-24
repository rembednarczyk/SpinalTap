## Co
Etap E1a z ADR-0114: treść Lublina wychodzi z paczki JS do kafli mapy.
- W `packages/app/public/map` jest 16 kafli po dwie warstwy (`chunks` i `props`) plus indeks.
- Treść czyta rejestr w `globalThis`. Instalują go `boot.ts`, `setupFiles` testów i narzędzia.
- Przepięte zostały generatory `tools/osm-import`, `tableAs` i build-artifact, klucze pamięci podręcznej testów (ADR-0083) i ok. 30 importów.
- CI traktuje kafle jak tablice miasta. Dotyczy to ci-scope, test:related, merge-main.sh, joba „Map tables”, map-refresh i pr:prep.
- Kontrakt `MapTileEntry` dostał pole `order`, czyli miejsce chunka w tablicy miasta. Dzięki niemu rezerwacja id (ADR-0014) nie zależy od kolejności kafli. Pole zniknie w E2, gdy każdy kafel dostanie własne id.

## Wzorzec
Unity Addressables (treść pod kluczem poza kodem), Unreal World Partition (komórki siatki) i kafle z/x/y OSM. Różnice opisuje sekcja E1a w ADR-0114.

## Liczby (E0 → E1a)
| | E0 | E1a |
|---|---|---|
| paczka sim, min / gzip | 3,57 / 1,02 MB | 0,74 / 0,27 MB |
| paczka razem, min / gzip | 10,83 / 3,02 MB | 8,01 / 2,27 MB |
| pamięć w node | ok. 300 MB | 231,5 MB |
| rozruch w przeglądarce | 30,4 i 31,1 s | 31,2 i 30,9 s |
| od kliknięcia do gry | 60,8 i 63,1 s | 59,8 i 60,6 s |

Kafle przychodzą w 0,14 s.

## Sprawdzone
- Złoty hash i dwa równe przebiegi Lublina bez zmian.
- Test kolejności kafli: odwrócona, posortowana i przeplatana kolejność dają te same tablice.
- Skan glitchy bez nowych miejsc.
- typecheck, lint, depcheck, tables:check i build.
- Testy tools, sim, core, app, ui i engine. Same tools/osm-import, map-refresh, test-related i ci-scope dały 789 zielonych.

Przed scaleniem zmianę importu przejrzy agent topography-curator.

## Ryzyka
- Na hoście artefaktu i w WebView `?v=` może nie unieważniać pamięci podręcznej. Nie sprawdzałem tego na telefonie.
- Gdy kafla nie da się pobrać, gra nie startuje i gracz nie dostaje komunikatu. Ekran błędu przewiduje E1c.

Zostaje na E1b leniwe struktury, bo import sim dalej kosztuje +107 MB i ok. 7 s. Na E1c zostaje strumieniowanie kafli i ekran błędu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
