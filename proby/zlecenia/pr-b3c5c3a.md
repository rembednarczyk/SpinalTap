Krok B3c5c3a z ADR-0115 (warunek W5a kuratora kb3c5c2, przed c3): mapa miasta nie czyta treści chunków. Warstwa gry mapy (bloki, pomosty, linki i woda ze scen) jest pieczona w tablicy `packages/app/src/city-map-game.generated.ts` (`pnpm map:bake`), a `buildCityMap` czyta ją przez `cityMapGame()`.

## Wariant i powód
Wybrałem **A**: tablica pieczona `packages/app/src/city-map-game.generated.ts` pod testem równości pieczenia. Nie jest pod `tables:check`, z dwóch powodów:
- klasyfikacja (`buildDistrictMap`) jest w app, a `osm:props` nie zna app;
- pieczenie potrzebuje scen z sim nad całym miastem, czyli tego, co ma setup testów.

B odrzuciłem z trzech powodów:
- warstwa gry to tylko propsy scen (338 bloków, 56 pomostów, 12 linków, 1 woda z 8 chunków, 22 KB). Rośnie ze scenami, nie z mapą, więc jedna tablica wystarcza na cały Lublin;
- B trzymałby stale treść kafli scen;
- pierścień treści przestałby zależeć tylko od gracza.

Wzorzec: dane pieczone offline i czytane w grze (Unity NavMesh bake, minimapa i HLOD World Partition w UE5), z Repository (`cityMapGame()`). Różnica: piecze test w trybie zapisu (`pnpm map:bake`, jak `rooms:write`), a nie edytor ani import. Zgodność sprawdza równość tekstu, a nie odcisk wejść.

## Zmiany
- `packages/app/src/city-map-game.generated.ts`: tablica, krotki `[x, z, w, d]` i `[rodzaj, x, z]`, `-0` zachowane.
- `packages/app/src/city-map-game-table.ts`: typy tablicy. Są osobno, bo inaczej depcruise zgłasza cykl.
- `packages/app/src/city-map-game.ts`: `cityMapGame()`, odczyt tablicy z nowymi obiektami przy każdym wywołaniu.
- `packages/app/src/city-map.ts`: warstwa gry z tablicy. Nie ma już importów `gamePropsOf`, `ground`, `WORLD_CHUNKS`, `buildDistrictMap` ani `sidewalkProps`.
- `packages/app/test/fixtures/city-map-game.ts`: obliczenie z main i zapis tablicy.
- `packages/app/test/city-map-game.test.ts`: test pieczenia i test W5a.
- `packages/app/test/city-map-layer.test.ts`: lista dozwolonych odczytów jest pusta. Komentarz opisuje „pomosty i nawierzchnie” oraz `groundAt` mapy dla `stare-miasto-1-0`.
- `package.json`: skrypt `map:bake`.
- `eslint.config.js`: `packages/app/src/*.generated.ts` jako tablica danych.
- `tools/merge-main.sh`: `map:bake` po `osm:build` i `osm:props`.
- ADR-0115: sekcja „Wykonanie (B3c5c3a)”.

## Testy W5a
- Pieczenie: tekst tablicy jest równy tekstowi z wyniku liczonego z treści, a `cityMapGame()` daje ten wynik przez `toEqual`.
- Rejestr wokół `NABRZEZE` (2450, 180; to `QUAY` z engine `tile-ghosts.ts`):
  - 4 chunki scen (`krakowskie-1-0`, `krakowskie-2-0`, `krakowskie-2-1`, `stare-miasto-1-0`) mają kafle poza pamięcią;
  - `city-map` i sim są ładowane od nowa;
  - `buildCityMap` przy zamkniętych duchach daje wynik `toEqual` mapie z treści, a lista odczytów duchów (treść i meble) jest pusta.
- Duchy są otwarte w czasie ładowania modułów, bo import sim czyta teren Krakowskiego (uwagi niżej).
- Czas: najdłuższy test 0,4 s, plik w pełnym przebiegu app 0,7 s.

Sondy mutacyjne (`b3c5c3a/mutate.py`, log `b3c5c3a/mutate.log`):
- czerwone (7):
  - kod main;
  - **kod main z duchem zwracającym `[]` zamiast błędu (mutacja z W5a)**;
  - liczba tablicy zmieniona bez kodu;
  - grupa `WRECK` przesunięta o 0,5 m bez tablicy;
  - `RAISED` 2 → 3;
  - odczyt gubiący wodę;
  - linki bez rodzaju.
- zielone:
  - duch `[]` przy mapie pieczonej. To oczekiwane, bo mapa nic nie czyta;
  - wariant „kod main z duchem `[]`” po usunięciu kontroli listy odczytów.

**Znalezisko:** przy kodzie main i duchu `[]` mapa jest **równa** main. Prostokąty nie mają wysokości, a klasyfikacja pomost/blok jest względna: wysokość rekwizytu i `groundAt` przesuwają się razem. Teza z kb3c5c2, że rekwizyty przeszłyby z bloków do pomostów, na dzisiejszych danych się nie potwierdza. Ciche zastępstwo łapie dopiero lista odczytów.

## Bramki (logi w `scratchpad/b3c5c3a/`)
- typecheck 0 (`typecheck.log`), lint 0 (`lint.log`), depcheck 0 (`depcheck.log`).
- code-health 2/2 (`code-health.log`).
- `test:related` 8 plików, 45 testów (`related.log`).
- `hashes:check`: wszystkie zgodne (`hashes.log`).
- `determinism.test.ts`: 10/10, czyli złoty hash podłogi i dwa równe przebiegi Lublina. Złotego hasha nie zmieniałem (`determinism.log`).
- `tables:check`: 67 tablic zgodnych (`tables.log`).
- `orto:diff origin/main HEAD`: nawierzchnia 0 m², teren 0, pomosty 19 bez zmian (`orto.log`).
- Skan 346/346 (`scan.log`). `scan:diff origin/main report`: 4809 → 4809, nic nie doszło ani nie odeszło (`scan-diff.log`).
- `test:rerun sim core app persistence`: 686 plików, 4756 testów, 0 błędów (`rerun.log`, `rerun-vitest.log`).
- build 0 (`build.log`), `dist` usunięty.
- Migawki NPR nie puszczałem. Engine się nie zmienia, a dane mapy i minimapy są równe main (test `toEqual`).

## Liczby przed i po (mapa 0,95 km²)
- `buildCityMap` (node, świeży graf, mediana 5 przebiegów): 30 ms → 17 ms (`time.log`).
- Paczka: tablica ma 22,2 KB tekstu i 4,5 KB po gzip. Paczki z main nie budowałem do porównania.
- Pamięci i czasu startu w przeglądarce nie mierzyłem.
- Czasu skanu nie porównywałem z main. Zmiana skanu nie dotyczy.

## Czego nie sprawdzono
- e2e ani rysowania w przeglądarce. Dane są równe main.
- Pamięci.
- `merge:main` z nowym krokiem nie był uruchomiony na prawdziwym scaleniu. Zmiana to 3 linie skryptu.

## Obszary cudze
- `packages/app` (city-map, minimap bez zmian w kodzie). Mapa i minimapa są w app, nie w engine; engine nie jest ruszony.
- Root: `package.json` i `eslint.config.js`.
- `tools/merge-main.sh` (Infra).

## Uwagi do c3
- Import sim nad rejestrem bez kafli Krakowskiego i Starego Miasta pada: `LANDING_TOP` w `packages/sim/src/content/alchemia/arkady.ts` woła `mapHeight(KRAKOWSKIE_CHUNKS + STARE_MIASTO_CHUNKS)` przy ładowaniu modułu. Gra wczytuje dziś całe miasto, więc bez skutku. Start z dala od Krakowskiego (B3c6) tego wymaga: wysokość leniwa albo pieczona. Proponuję wpis do backlogu.
- Scena zmieniona bez `pnpm map:bake` daje czerwony test w PR (`vitest related` obejmuje test przez import sim). Warto to dopisać do zasad dla autorów scen.
- W5b i W4 bez zmian, w c3.
- Kształt `nodes` i `edges` w `TrafficTiles.take` (vb3c5c2) powinien być sprawdzany przed zapisem razem z resztą, w c3.

## Polecenia rejestrów
```
python3 -I tools/rejestry/rej.py b-append "Cały Lublin (decyzja użytkownika 4.12, ADR-0114)" "B3c5c3a (10.12, gałąź feat/mapa-kafle-b3c5c3a): W5a wariant A, warstwa gry mapy miasta pieczona w packages/app/src/city-map-game.generated.ts (pnpm map:bake, test równości pieczenia, merge:main ją przelicza); buildCityMap nie czyta treści, nad rejestrem wokół nabrzeża równy main; znalezisko: duch [] przy kodzie main daje mapę równą main, łapie to lista odczytów. Do B3c6: import sim czyta teren Krakowskiego i Starego Miasta przy ładowaniu (arkady.ts LANDING_TOP), start bez tych kafli padnie."
```

Po dołączeniu main (#1546 G-1196, docs) bez konfliktów.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
