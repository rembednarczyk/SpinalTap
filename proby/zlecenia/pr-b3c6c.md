# Raport B3c6c: auta przy krawężniku z kawałków ulicy przy działce

**Wynik.** Działka (kafel) kładzie auta przy krawężniku, w parkingach przy krawężniku i na Placu Zamkowym z kawałków ulic w chunkach w swoim zasięgu, z liniowym odniesieniem z treści chunka. Nie czyta reszty ulicy z innych kafli. `PARKED_CARS` jest co do bitu równe main (302 auta).

Gałąź `feat/mapa-kafle-b3c6c` od origin/main 575dc4d2, bez push. Commity:
- 354bf670 feat(osm-import): odniesienie łańcucha przy kawałku;
- b4020b21 fix(osm-import): miara od dolnego końca kawałka;
- 632adedb feat(sim): auta z kawałków.

## Pomiar czytelników, przed i po

Sonda: `b3c6c/probe/p-lots.test.ts`, wyniki w `lots-before3.txt` (main) i `lots-after3.txt`. Każda działka liczona jest w świeżych modułach. Chunki są pułapką, rozgrzewka tablic pierwszego użycia jest przed pomiarem. Odległość to najdalszy chunk spoza działki, liczony od jej pudełka.

| czytelnik | main | po |
|---|---|---|
| `clearOfStops` (cała najbliższa ulica przystanku) | 768 m | 0 m (sąsiedzi) |
| `chainsAmong`/`STREET_CHAINS`/`roadHalfWidth` w `kerbCars` | 603 m | 0 m |
| `chainsNear` placu | 316 m | 0 m |
| `chainsNear` w `bayCars` | 264 m | 0 m |
| `offMultiLaneKerbs` (`inCarPark`, `listedOnce`) | 200 m | 0 m |
| `inKerbPark` (`listedOnce`) | 110 m | 0 m |
| `nearestWall` w `fits` | pierścienie bez granicy | `wallWithin`: d plus dwie komórki |
| `byLane` | 0 kafli spoza | 0 |
| `clearOfFurniture`/`clearOfGame` (meble, przechodnio) | 470/513 m | bez zmian (B3c6d) |

Kafle czytane przez działki:
- Działki 0_-1, 1_-1, 0_0 i 1_0 nie czytają już kafli 2_2 i 3_2.
- Działka 2_2 nie czyta już 1_-1, 1_0 i 2_0.
- Działka 3_2 nie czyta już 1_-1, 1_0 i 2_-1.

Pierścienie:
- Start: 0 działek z odczytem spoza pierścienia.
- QUAY: 0.
- Nabrzeże: 3_1 i 3_2 czytają sąsiadów spoza pierścienia (w zasięgu działki) oraz meble.

Pozostałe liczby:

| | main | po |
|---|---|---|
| treść chunków | 2 684 844 B | 2 709 929 B (+0,9%) |
| gzip chunków | 660 339 B | 669 641 B (+1,4%) |
| `PARKED_CARS` (jeden przebieg) | 0,97 s | 0,79–1,06 s |
| powierzchnia mapy | bez zmian | bez zmian |

Czas skanu: 108 s (glitch-scan, 346 testów).

## Zmiany

- **Odniesienie kawałka** (import) dostało nowe pola: `rank`, `left`, `kind`, `prev`, `next`, `head`, `kerb`. `at` i `s0` liczone są od dolnego końca kawałka. Mapa przebudowana `osm:build`, zmieniły się tylko pola `chain`.
- **`chain-pieces.ts`**, funkcja `localChainsNear`:
  - miary kawałka dodawane od `s0` tak jak w całym łańcuchu;
  - `at` i `kerbAt` w roli `pointAt`, `nearest` w roli `projectOn`;
  - chunk kafla nieobecnego daje błąd ducha z nazwą.
- **Podział `parked-cars.ts`** na `parked-fit.ts` i `parked-kerb.ts`. Reguły drogi czytają chunki przy aucie: `offOtherRoads` po id, przystanki leniwie, `parksAt`. Ściany sprawdza `wallWithin`.
- **Równość z main.** Dump `PARKED_CARS` (`probe/dump-*.json`) daje JSON równy co do bitu. Punkty widoku różnią się o 1–2 ulp w 16% próbek; kierunek odcinka jest taki sam co do bitu. Opis i ryzyko są w ADR-0115 „Wykonanie (B3c6c)”.

## Testy i mutacje

Testy dopisane do istniejących plików, każdy poniżej 1 s lokalnie:
- `road-chain-refs`;
- `kerb-bay-cars` (implementacja main wypisana w teście);
- `tile-registry-parked` (main pada na `podzamcze-0-2`);
- `places-tiles`.

Mutacje: 16 sond, wszystkie czerwone (`b3c6c/mut/mut.py`, `results.txt`, ostatni przebieg w `final.txt`). Dwie były najpierw zielone (zasięg ulic parkingu, pierścień placu); po dopisaniu testów są czerwone. Trzecia (filtr nazw ulic działki) przeżyła i odkryła błąd: filtr szedł po id zamiast po nazwie, jak `chainsAmong`. Poprawiony i pokryty testem.

## Wzorce

- **World Partition:** działka jak komórka. Różnica: ulica przechodzi przez wiele kafli.
- **Linear Referencing (ISO 19148):** odniesienie niesie więcej niż samą miarę.
- **Virtual Proxy i duch (GoF, PoEAA):** błąd ducha nie jest łapany, więc brak kafla nigdy nie daje mniej aut.

## Bramki

Logi w `b3c6c/gates/`.

| bramka | wynik |
|---|---|
| `typecheck`, `lint`, `depcheck` | 0 |
| `code-health` | 2/2 |
| `test:related` | 40 plików, 317 testów |
| `determinism` (złoty hash bez zmian, test dwóch przebiegów Lublina) | 10/10 |
| `hashes:check` | zgodne |
| `tables:check` | 67/67 |
| `orto:diff origin/main HEAD` | 0 m², 0 pomostów |
| `scan:diff` | 4809 → 4809, 0 nowych miejsc |
| `test:rerun sim core app persistence` | 702 pliki, 4839 testów, 0 błędów, 1538 s |
| `build` | 0, katalog `dist` usunięty |

## Czego nie sprawdzono

- Pamięć i czas startu gry: rozruch się nie zmienia.
- e2e: CI.
- Zimny start działki nad samymi sąsiadami: teren ze szwami i meble czytają daleko. Test uzbraja pułapkę dopiero po rozgrzewce.

## Cudze obszary

Brak; tylko `packages/sim` i dane mapy (import). Potrzebny przegląd `topography-curator` (zmiana importu i treści `lublin`).

## Uwagi dla B3c6d

- Meble (`furnitureNear` → `propsOf` sąsiednich chunków, `inPassage`) czytają przechodnio do 513 m.
- Teren `stitchedChunk` → rampy i pomosty czyta `streets`/`ground` daleko przy zimnym starcie.
- `GAME_ACTORS` i `district-m0` (`groundY`).
- Pamięci per kafel do zwolnienia w B3c8: `carRoadsNear`, `parksAt`, `listedIn`, `RING`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
