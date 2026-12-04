# ADR-0114: Skalowanie mapy na cały Lublin

Status: przyjęty kierunek (decyzja użytkownika 4.12), etapy do zrobienia.

## Kontekst
Użytkownik chce zmapować cały Lublin (ok. 147 km²). Kolejność według decyzji z 4.12 (`docs/decyzje.md`):
- najpierw skalowanie, potem surowy import dzielnic;
- krawędzie między dzielnicami sprawdzane dopiero po scaleniu całości;
- szkic karty dzielnicy przy imporcie, pełna karta później.

Dziś mapa to cztery dzielnice z OSM, NMT i BDOT10k (ADR-0042, ADR-0104), razem ok. 0,95 km², czyli ok. 0,6% miasta. Pomiar z 4.12 (main `1b89f675`):

| Co | Dziś (0,95 km²) | Liniowo na 35 km² zwartej zabudowy | Liniowo na 147 km² |
|---|---|---|---|
| Treść `lublin` w paczce JS (min / gzip) | 5,5 MB / 0,89 MB, czyli 82% paczki sim (6,7 MB) | ok. 200 MB / 33 MB | ok. 850 MB / 140 MB |
| Źródła `*.generated.ts` w repo | 3,1 MB | ok. 115 MB | ok. 480 MB |
| Dane wejściowe w `data/` (gugik, osm, terrain, orto) | 15 MB | ok. 550 MB | ok. 2,3 GB |
| Skan glitchy (`glitch-scan.test.ts`) | 72 s | ok. 45 min | ok. 3 h |
| Baza skanu | 115 KB | ok. 4 MB | ok. 17 MB |

Treść miasta jest statycznym importem TS (`content/lublin/index.ts`, `sites.ts`): cała trafia do paczki i do pamięci przy starcie, niezależnie od miejsca gracza. Symulacja strumieniuje już byty (ADR-0014: `WorldStreamer`, histereza 30/44 m, uśpione postacie w zapisie), a renderer chunki miasta (ADR-0057), ale dane, z których jedno i drugie powstaje, są w pamięci w całości. Identyfikatory bytów są rezerwowane z góry dla całej treści (ADR-0014).

## Decyzja
Mapa dzieli się na kafle danych ładowane na żądanie. Repo i CI pracują tylko na kaflach, które zmiana dotyka.

Wzorce:
- strumieniowanie świata siatką komórek z warstwą danych osobną od kodu: Unreal World Partition (komórki siatki ładowane wokół źródła strumieniowania), Unity Addressables (paczki treści ładowane po kluczu);
- kafle mapy: schemat z/x/y map kafelkowych OSM („slippy map tiles”), tu w metrach świata gry;
- przyrostowa budowa z pamięcią podręczną adresowaną treścią: Bazel, Nix (wynik kafla zależy tylko od skrótu jego wejść).

Różnice wobec wzorców i dlaczego:
- Kafel ma stały rozmiar w metrach (proponowane 256 m) i zawiera całe chunki ADR-0014. Siatka World Partition ma wiele poziomów; nam wystarczy jeden, bo dalekie miasto rysuje osobny LOD (ADR-0027, `FarCity`).
- Kafel jest deterministyczny i podpisany skrótem. Symulacja musi dać ten sam wynik niezależnie od kolejności ładowania (złoty hash, ADR-0014), więc kafel nie może zależeć od tego, które inne kafle są w pamięci. Unreal i Unity tego nie wymagają.
- Identyfikatory: zamiast rezerwacji z góry dla całego miasta przestrzeń id dzielona na kafle (np. id = indeks kafla × pojemność + lokalny numer), żeby dodanie dzielnicy nie przesuwało numeracji reszty. Zmienia zapis: podbicie `SAVE_SCHEMA_VERSION` z migracją.

### Etapy
- **E0. Pomiar i kontrakt kafla.**
  - Format kafla (binarny albo JSON + gzip, z wersją) i kontrakt ładowania w `core` (port `MapTilePort`: `load(tileId): Promise<TileData>`), z ADR-em zmiany granic.
  - Pomiar pamięci i czasu startu dziś (heap po imporcie treści, czas `prepare` ADR-0057), żeby było z czym porównać.
- **E1. Treść miasta poza paczką JS.**
  - Generator (`tools/osm-import`) pisze kafle do `packages/app/public/map/` zamiast `*.generated.ts`.
  - Symulacja ładuje kafle przez port wokół gracza (promień większy niż histereza ADR-0014), a w testach z dysku synchronicznie.
  - Złoty hash bez zmian. Kryterium: paczka sim bez treści miasta, start gry nie wolniejszy.
- **E2. Identyfikatory i zapis per kafel.**
  - Przestrzeń id dzielona na kafle, migracja zapisu.
  - Dodanie kafla nie zmienia id ani hashu innych kafli; test na to.
- **E3. Dane wejściowe poza gitem.**
  - Surowe OSM, NMT, BDOT i ortofoto dla kafli pobierane narzędziami (`tools/gugik`, `tools/osm-import/src/fetch.ts`) do pamięci podręcznej ze skrótami w manifeście, jak `tools/assets/sources.json`.
  - W repo zostaje manifest i wynik dla kafli w grze.
- **E4. Skan i testy per kafel.**
  - Skan glitchy liczy tylko kafle, których skrót wejść się zmienił, a wynik reszty bierze z pamięci podręcznej (w CI z cache akcji).
  - Baza skanu podzielona na pliki per kafel.
  - Kontrole krawędzi kafli wyłączone do decyzji o scaleniu (decyzja 4.12).
- **E5. Pilot.** Jedna nowa dzielnica surowo przez cały proces, z pomiarem czasu każdego kroku. Wycena z 4.12 dostaje realne tempo.

## Konsekwencje
- Zmiana dotyka sim (ładowanie, id), core (port), persistence (migracja), tools (generator, skan) i app (serwowanie kafli). Każdy etap to osobny PR; E1 i E2 to ryzykowne zmiany symulacji i zapisu (CLAUDE.md: zawsze osobno).
- Dopóki E1 nie wejdzie, nowe dzielnice nie trafiają do main (każda dokłada ok. 5,8 MB paczki na km²).
- Krawędzie dzielnic zostają niesprawdzone aż do scalenia całości: w tym czasie mogą tam być dziury, podwójne krawężniki i ucięte budynki. Skan je znajdzie po włączeniu kontroli krawędzi.
- Dalszy krok (poza tym ADR): wielopoziomowe LOD dalekiego miasta dla całego Lublina (dziś `FarCity` obejmuje zestaw ręczny).
