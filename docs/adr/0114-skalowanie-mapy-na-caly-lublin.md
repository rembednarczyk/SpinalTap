# ADR-0114: Skalowanie mapy na cały Lublin

Status: Przyjęty kierunek (decyzja użytkownika 4.12), rozrost wstrzymany od 20.12. E0–E2, E3a, E4 i pilot E5 są w main; E3b, E3c i kolejne dzielnice czekają na warunki z sekcji „Dane do budowy”. Teraz: po jednej scenie i jednym zleceniu w Dolinie Czechówki, na Podwalu, Niecałej i Chopina.

## Kontekst
Użytkownik chce zmapować cały Lublin (ok. 147 km²). Kolejność według decyzji z 4.12 (`docs/decyzje.md`):
- najpierw skalowanie, potem surowy import dzielnic;
- krawędzie między dzielnicami sprawdzane dopiero po scaleniu całości;
- szkic karty dzielnicy przy imporcie, pełna karta później.

Dziś mapa to cztery dzielnice z OSM, NMT i BDOT10k (ADR-0042, ADR-0104), razem ok. 0,95 km², czyli ok. 0,6% miasta. Pomiar z 4.12 (main `1b89f675`):

| Co | Dziś (0,95 km²) | Liniowo na 35 km² zwartej zabudowy | Liniowo na 147 km² |
|---|---|---|---|
| Treść `lublin` w paczce JS (min / gzip) | 2,84 MB / 0,76 MB, czyli 80% sim (3,57 MB); pomiar E0, szkic podawał 5,5 / 0,89 MB | ok. 105 MB / 28 MB | ok. 440 MB / 118 MB |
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

### E0: kontrakt (4.12, gałąź feat/mapa-kafle-e0)

**Pomiar dziś** (main `1b89f675`, 23 chunki, ok. 0,95 km²):
- Paczka JS (`pnpm bundle:size`, nowe narzędzie `tools/bundle-size`: każdy bajt zbudowanego JS przypisany do źródła po mapie źródeł, jak `source-map-explorer`): razem 10,83 MB min / 3,02 MB gzip; sim 3,57 / 1,02 MB, z czego tablice miasta (`content/lublin/*.generated.ts`) 2,84 / 0,76 MB. Sprawdzone niezależnie buildem z pustymi tablicami: 7,99 / 2,26 MB, czyli dokładnie −2,84 / −0,76 MB. Największy plik (6,7 MB) to sim razem z engine (1,5 MB), częścią Babylona (0,96 MB) i UI (0,37 MB); bez tablic 3,87 MB. Szkic ADR-u podawał „5,5 MB treści z 6,7 MB”, prawie dwa razy za dużo (tabela w Kontekście poprawiona: na 147 km² liniowo ok. 440 MB min / 118 MB gzip zamiast 850 / 140).
- Pamięć w node (test sesji bez renderera, heap po GC, trzy przebiegi): import treści `lublin` (tablice i rozkodowanie rekwizytów) +76,5 MB; import reszty `@seki/sim` +107 MB (moduły liczą przy imporcie struktury z całego miasta: grunt, indeksy, tłum, ruch); moduły sesji +71–77 MB; nowa gra i 60 kroków +22–24 MB; razem ok. 300 MB.
- Czas w node (ciepła pamięć transformacji Vitesta): import `lublin` 0,27–0,34 s, import `@seki/sim` 6,6–8,1 s, moduły sesji 1,6–3,9 s, `setup` 0,39–0,49 s, `newGame` 0,23–0,31 s.
- Przeglądarka (SwiftShader, `?models=off`, jeden przebieg jako raport, load 1,35): rozruch do `ready` 28,7 s; `prepare`: etap `city` 8,8 s, `shaders` 9,7 s; `usedJSHeapSize` 1,72 GB.

**Kafel.**
- 256 m, z całymi chunkami: chunk należy do kafla pod swoim środkiem. Chunki dzielnic mają 150–220 × 180–250 m, więc chunk wychodzi poza swój kwadrat najwyżej o pół chunka; dlatego kafle wokół gracza wybiera się po granicach chunków z indeksu (`mapTilesWithin`), nie po siatce.
- Dziś 16 kafli po 1–4 chunki, 79–545 KB JSON (21–132 KB gzip). Przy 512 m: 9 kafli do 8 chunków i 1 MB JSON w jednym kaflu, czyli dłuższe parsowanie jednym kawałkiem przy tym samym zysku. Cały Lublin to ok. 2250 kafli 256 m, zwarta zabudowa (35 km²) ok. 530.
- Warstwy: plik na warstwę kafla, jak warstwy danych World Partition: `chunks` (pisze `pnpm osm:build`) i `props` (pisze `pnpm osm:props`). Każdy generator pisze tylko swoją warstwę. Place budowy (`construction.generated.ts`, 7,6 KB, obiekty na kilku chunkach) zostają na razie w kodzie.
- Indeks `map/index.json`: dla każdego kafla id, chunki z granicami i dla każdej warstwy SHA-256 tekstu pliku z rozmiarem. Gra trzyma indeks w całości od startu (dziś ok. 3 KB, na całe miasto ok. 0,5 MB; wtedy do podziału).

**Format: JSON, gzip w transporcie** (pomiar na 16 kaflach 256 m, node, mediana z 5):
- JSON 2870 KB; gzip-9 748 KB; brotli-11 614 KB; binarny prototyp (szkielet JSON i liczby jako varint z różnic setnych) 2085 KB, po gzip 827 KB.
- Rozkodowanie całego miasta: `JSON.parse` 18 ms, gunzip i parse 28 ms, brotli i parse 32 ms, prototyp binarny 62 ms. Największy kafel: parse 3,8 ms.
- Binarny po kompresji jest większy niż JSON po gzip i wolniejszy w JS, więc JSON. Brotli jest o 18% mniejszy, ale `DecompressionStream` w przeglądarkach i WebView zna na pewno tylko gzip i deflate.
- W repo kafel leży jako tekst, nie `.json.gz`: jedna pozycja listy na linię jak dziś w tablicach, więc diff w PR i scalanie linia po linii zostają (ADR-0083: konflikt w danych w 5 z 30 scaleń), a git pakuje tekst z deltami, czego nie robi z blobami gzip. Gzip daje serwer albo krok budowania (decyzja przy E1, gdy będzie wiadomo, czy host kompresuje JSON).
- Wersja `MAP_TILE_FORMAT = 1` w każdym pliku i w indeksie; czytelnik odmawia innej z komunikatem z obiema wersjami.
- Skrót: SHA-256 tekstu pliku w indeksie. Służy pamięciom podręcznym (adres pliku ze skrótem, skan per kafel w E4) i sprawdzeniu, że indeks zgadza się z plikami.

**Kontrakt** (`packages/core/src/ports/map-tile-port.ts`, zgoda w briefie orkiestratora 4.12):
- `MapTilePort` dla gry: `index(): Promise<MapTileIndex>`, `load(id, layer): Promise<unknown>`; `MapTileSyncPort` dla testów i narzędzi: to samo synchronicznie, z dysku. Port przenosi JSON warstwy, jej kształt (typy chunków) zna sim.
- `MAP_TILE_SIZE = 256`, `MAP_TILE_LAYERS = ["chunks", "props"]`, `mapTileAt`, `mapTileId` (`"<kolumna>_<wiersz>"`), `checkMapTileFormat`.
- Promień: kafle z chunkiem bliżej niż `MAP_TILE_LOAD_RADIUS = 172 m` (44 m zwalniania ADR-0014 plus 128 m, czyli 2,5 s auta przy 50 m/s na pobranie) są w pamięci; zwalniane dopiero od `MAP_TILE_UNLOAD_RADIUS = 236 m` (histereza ćwierć kafla).

**Różnice wobec wzorców (dopisek do Decyzji):**
- World Partition wybiera komórki po siatce wokół źródła strumieniowania; my po granicach chunków z indeksu, bo chunk ADR-0014 nie leży w siatce 256 m.
- Warstwy danych jak w World Partition, ale tylko dwie i stałe, bo każdą pisze inny generator.
- Addressables trzymają katalog treści z kluczem i skrótem; nasz indeks jest takim katalogiem, ale z geometrią chunków, bo wybór po kluczu wymaga położenia.

### E1: podział (4.12, wynik analizy przy E0)
E1 w jednym PR-ze jest za duże i za ryzykowne. Tablice czyta synchronicznie przy imporcie modułu ok. 100 miejsc w `sim`, `engine`, `app` i narzędziach, a moduły sim liczą przy imporcie struktury z całego miasta (+107 MB, 7 s). Podział:
- **E1a. Treść poza paczką JS, całe miasto ładowane przed grą.** Generator pisze warstwy kafli i indeks do `packages/app/public/map/` zamiast `*.generated.ts`. Rejestr kafli w sim (stan w `globalThis`, żeby osobne grafy modułów Vite w narzędziach widziały tę samą treść) instalowany przed importem reszty: w grze `boot.ts` pobiera indeks i wszystkie kafle, potem importuje `main`; w testach plik `setupFiles` z adapterem dyskowym; w narzędziach import instalatora jako pierwszy. Paczka −2,84 MB, pamięć i hash bez zmian, start nie wolniejszy (16 plików równolegle zamiast parsowania 2,84 MB JS). Do zrobienia przy okazji, bo inaczej zmiana kafla przejdzie bez testów:
  - `tools/ci-scope`: dziś `packages/app/public/**` uruchamia tylko testy app i engine, a kafle muszą uruchamiać sim, skan i job „Map tables”;
  - `tools/merge-main.sh`: konflikty w kaflach rozwiązywać jak w `*.generated.ts`;
  - `pnpm test:related`: plik kafla nie ma importów, więc graf importów nie znajdzie zależnych testów; kafel ma liczyć się jak dawny plik tablicy;
  - klucze pamięci miasta (`tools/osm-import/test/city.ts`, `INPUTS`) i skanu (`scan-cache`): kafle to wejście `osm:props`;
  - `tools/osm-import/src/props-build.ts` podmienia moduł tablicy rekwizytów we własnym grafie Vite (`tableAs`): zostaje, jeśli warstwa `props` ma swój moduł;
  - `tools/build-artifact.mjs`: pliki `map/*.json` do artefaktu;
  - ok. 45 plików testów i narzędzi importuje `*.generated.ts` po ścieżce.
- **E1b. Pochodne z całego miasta liczone leniwie i per chunk.** Moduły sim, które przy imporcie składają struktury z `LUBLIN_CHUNKS`, dostają pamięć per chunk albo per kafel. Bez zmian zachowania; pomiar pamięci przed i po.
- **E1c. Strumieniowanie kafli wokół gracza.** `WorldStreamer` prosi o kafle w promieniu `MAP_TILE_LOAD_RADIUS`; etap `city` w `prepare` czeka na kafle wokół startu. Test: kolejność ładowania kafli nie zmienia stanu (złoty hash bez zmian, dwa równe przebiegi Lublina).

### E1a: treść poza paczką JS (4.12, gałąź feat/mapa-kafle-e1a)

**Co weszło.**
- `pnpm osm:build` pisze warstwę `chunks` każdego kafla i indeks, `pnpm osm:props` warstwę `props` i znów indeks (skróty obu warstw), do `packages/app/public/map/` (16 kafli, 23 chunki, 2,98 MB tekstu). Format linii jak w dawnych tablicach: element listy w linii, wiersz wysokości terenu w linii, rekwizyt w linii, więc diff i scalanie linia po linii zostają. Znikają `krakowskie`, `stare-miasto`, `podzamcze`, `nabrzeze` i `props.generated.ts`; `construction.generated.ts` zostaje (decyzja E0).
- Kontrakt: wpis chunka w indeksie dostaje `order`, miejsce chunka w tablicy całego miasta. Kolejność chunków wyznacza kolejność rezerwacji id (ADR-0014), a kafle przychodzą w dowolnej kolejności; do E2, które da kaflom własne zakresy id, miasto składa się z kafli po `order`. Test: odwrócona, posortowana i przeplatana kolejność kafli daje te same tablice bajt w bajt.
- Rejestr w sim (`content/lublin/tile-slot.ts`): tablice miasta w `globalThis[Symbol.for("seki.lublin-tables")]`, bo narzędzia mają kilka grafów modułów Vite i procesy natywnego node, a treść ma być jedna. Moduły `tables.ts` i `prop-table.ts` czytają z rejestru przy imporcie, jak dawniej z tablic, więc reszta sim, engine i app się nie zmienia; brak instalacji to błąd z nazwą ADR-u, nie puste miasto.
- Instalacja przed pierwszym importem miasta: gra w `boot.ts` (`installMapTilesAsync` przez `fetchTilePort`: indeks z `no-cache`, warstwy równolegle pod adresem `?v=<skrót>`, potem import `main`); testy przez `setupFiles` (`tools/osm-import/src/tiles-install.ts`, dysk); narzędzia importują instalator jako pierwszy. Narzędzia natywne czytają kafle bez sim (`tile-files.ts`, `tile-tables.ts`), bo sim ma importy bez rozszerzeń.
- `props-build.ts` dalej podmienia tablicę rekwizytów we własnym grafie Vite (`tableAs`, G-745), teraz moduł `prop-table.ts`; generator rekwizytów czyta tylko warstwę `chunks` i indeks, więc ślad odczytów joba „Map tables” zostaje czysty.
- Przepięte ryzyka z listy E1: `ci-scope` (kafel uruchamia testy jednostkowe w całości, e2e i „Map tables”), `test:related` (kafel liczy się jak moduł swojej tablicy), `merge-main.sh` (konflikt w kaflu bierze main i regeneruje, sprawdza też nowe pliki), klucze pamięci miasta i skanu, `map-refresh` (statystyki z kafli), `pr:prep` (kafle jako tablice i wejście złotych), `build-artifact.mjs` (pliki `map/*.json`), ok. 30 importów po ścieżce.

**Pomiar.**
- Paczka (`pnpm bundle:size`): sim 3,57 → 0,74 MB min (1,02 → 0,27 MB gzip); razem 10,83 → 8,01 MB min (3,02 → 2,27 MB gzip); największy plik 6,70 → 3,30 MB. Zgodne z buildem bez tablic z E0 (7,99 MB).
- Pamięć w node (ten sam test sesji co w E0, dwa przebiegi): razem ok. 300 → 231,5 MB. Kafle po `JSON.parse` to ok. 15 MB na starcie procesu, zamiast +76,5 MB modułów tablic. Import `@seki/sim` dalej +106,6 MB i 7,0–7,7 s (to E1b). Odczyt kafli z dysku 27–28 ms, `newGame` 0,32–0,35 s.
- Przeglądarka (SwiftShader, `?models=off`; build E0 `b2c9c401` i E1a na zmianę, ta sama maszyna, po dwa przebiegi, load 1,3–4,1): rozruch do `ready` E0 30,4 i 31,1 s, E1a 31,2 i 30,9 s. 33 pliki kafli (774 KB w transferze z gzip serwera podglądu) przychodzą 0,13–0,14 s od startu strony. Od kliknięcia do gry E0 60,8 i 63,1 s, E1a 59,8 i 60,6 s. Start nie jest wolniejszy. `usedJSHeapSize` 1,83 GB w obu.
- `e2e/smoke.spec.ts` lokalnie pada tak samo na E0 i E1a (2 z 3 testów: `beforeAll` 90 s nie wystarcza na rozruch i nową grę pod SwiftShaderem na tej maszynie, strona stoi na etapie „Streets round you”). Wynik w CI rozstrzyga.

**Ryzyka i co dalej.**
- Adres warstwy ma `?v=<skrót>`. Host artefaktu i serwer WebView Capacitora serwują po ścieżce, więc zapytanie im nie przeszkadza, ale też nie unieważnia ich pamięci. Nie sprawdzone na telefonie.
- Gdy pobranie kafla się nie uda, `boot.ts` rzuca błąd i gra się nie uruchamia, bez komunikatu dla gracza. Ekran błędu z ponowieniem to E1c, razem z ładowaniem w `prepare`.
- `order` w indeksie wiąże kafle z kolejnością całego miasta. E2 (własne zakresy id kafla) ma go usunąć.
- E1b i E1c bez zmian w planie. E1b: pamięć w node pokazuje, że koszt jest teraz w modułach sim, nie w tablicach.

**Różnica wobec wzorca.** Addressables ładują treść po kluczu leniwie; E1a ładuje cały katalog przed grą, bo moduły sim czytają miasto przy imporcie (E1b) i streamer nie prosi jeszcze o kafle (E1c).

### E1b, część 1: miasto liczone przy pierwszym użyciu (4.12, gałąź feat/mapa-kafle-e1b)

**Wzorzec.** Lazy Load (Fowler, PoEAA) jako wirtualne proxy (GoF Proxy): eksport zostaje pod tą samą nazwą i typem, czytelnicy się nie zmieniają, praca biegnie raz, przy pierwszym odczycie. `content/lazy.ts`: `lazy` (wartość), `lazyRecord` (rekord po chunku: wartość chunka liczona przy odczycie jego klucza, cały rekord przy wyliczaniu kluczy), `lazyArray` (proxy prawdziwej tablicy: `Array.isArray`, metody i JSON działają). Chunk w `WORLD_CHUNKS` to „ghost” z PoEAA: id, granice i postacie od razu, `props` i `street` przy pierwszym odczycie. Różnica wobec wzorca: treść jest czystą funkcją kafli, więc pamięć podręczna nie potrzebuje klucza treści (ADR-0083) w procesie; klucz zostaje sprawą pamięci miasta w narzędziach.

**Co weszło.** Leniwe są: bariery mapy (`WORLD_BARRIERS`, per chunk; 3,8 s), bryły ulicy i budynki chunków (`WORLD_CHUNKS[].street`, `.props`), `WORLD_SCENERY`, zaparkowane auta (`PARKED_CARS`), pasy i chunki tłumu (`CROWD_LANES`, `CROWD_CHUNKS`), indeksy `barrier-room.ts` i fasety hologramu Fary (ruiny czytają tylko chunki z barierą przy placu). Gorące pętle treści czytają zwykłą tablicę (`parkedCars()`, `crowdLanes()`), nie proxy.

**Dowód równości.** Skróty SHA-256 JSON-u `WORLD_BARRIERS`, `WORLD_STREET_PROPS`, `WORLD_CHUNKS` (także pole po polu), `WORLD_SCENERY`, `PARKED_CARS`, `CROWD_LANES`, `CROWD_CHUNKS`, `ROOM_DETAIL_SCENERY`, `SHAPED_TERRAIN` i fasety Fary: przed i po identyczne (podmiana plików, ten sam przebieg). Test `lazy-content.test.ts`: semantyka pomocników, bariery chunków liczone ponownie w odwrotnej kolejności równe rekordowi, treść czytana w innej kolejności we własnym grafie modułów (`vi.resetModules`) równa treści grafu pliku.

**Pomiar** (node, test sesji bez renderera, po dwa przebiegi na zmianę przed i po, load 1,1–1,3):
- import `@seki/sim`: 5,9–6,1 s → 2,1–2,4 s; pamięć importu 106,6 → 73,3 MB;
- `setup` sesji (tworzy symulację, katalog strumieniowania czyta bryły wszystkich chunków): 0,33–0,37 s → 4,2–4,5 s;
- import, moduły sesji i `setup` razem: 7,5–7,9 s → 7,7–8,1 s; pamięć po nowej grze 231,5 MB bez zmian.
- testy `packages/app` (143 pliki w osobnych grafach modułów, 2 procesy, load 2,5–6): przed 768 i 672 s, po 679 i 734 s, czyli bez różnicy ponad szum;
- przeglądarka (SwiftShader, `?models=off`, buildy E1a i E1b na zmianę, po dwa przebiegi, load 1,6–3,8): rozruch E1a 30,8 i 29,1 s, E1b 31,4 i 29,7 s; od kliknięcia do gry E1a 59,9 i 57,3 s, E1b 56,5 i 59,5 s; etap `city` 9,4–10,0 s w obu. Bez zmiany, zgodnie z tym, że gra dalej liczy całe miasto przed pierwszą klatką.

Praca przeszła z importu do pierwszego użycia. Gra (i każdy test, który tworzy symulację Lublina) dalej liczy całe miasto, bo katalog strumieniowania (`StreamCatalog`) rezerwuje id brył ulicy wszystkich chunków przy starcie i renderer rysuje `WORLD_SCENERY` całe; to zmieni E1c. Zyskują testy i narzędzia, które importują sim bez symulacji Lublina.

**Reszta E1b (plan).**
- Teren (`SHAPED_TERRAIN`, 1,0 s): szwy i strome drogi łączą chunki, więc leniwy tylko w całości; dziś wymuszają go przy imporcie moduły scen, które stawiają elementy przez `groundY` na najwyższym poziomie (pierwszy w profilu: `car-wash-detail.ts`). Najpierw te moduły (sceny, `*-detail.ts`) na `lazyArray`, potem teren.
- `WORLD_STREET_PROPS` (0,35 s z `clearOfGame`): czytają go przy imporcie `furniture-index`, `activity-spots`, `traffic`, `crowd-seats`, `district-targ`, `katedralny-detail`, `plac-zamkowy-*`; te same moduły scen.
- Katalog strumieniowania per chunk (id brył ulicy są już stałe: `STREET_ID_BASE + order * STREET_IDS_PER_CHUNK + i`) i `WORLD_SCENERY` per chunk to E1c.

### E1b, część 2: szybsze algorytmy zamiast przenoszenia pracy (4.12, gałąź feat/mapa-kafle-e1b)

**Wzorzec.** Spatial Partition („Game Programming Patterns”, Nystrom; w repo `SpatialHash` z core) i odsiew po pudełkach (broad phase przed dokładnym testem, jak w wykrywaniu kolizji). Zapytanie kwadratem o boku progu odległości odwiedza każdy element, który mógłby dać wynik, a dokładny test liczy się tymi samymi wzorami, więc odpowiedź jest ta sama co z pętlą po wszystkich. Różnica wobec wzorca: siatki są budowane leniwie przy pierwszym użyciu (Lazy Load z części 1), a `shapeGrid` dzieli nie elementy, tylko punkty siatki terenu na bloki 16 × 16 i każdemu bierze listę podkładek i ramp w zasięgu, w ich kolejności (mieszanie wag zależy od kolejności).

**Dlaczego tak.** Po części 1 `setup` sesji niósł całe dociąganie miasta (4,4–5,2 s), a warunek etapu to start, który nie rośnie. Profil `setup` pokazał, że 80% to pętle po całym mieście dla każdego punktu: linia bariery sprawdzała każdy blok gry, zburzony budynek, postać i drogę (`clearOfGame`), każde zaparkowane auto (`byParkedCar`) i każde schody przy moście (`flightDeckAt` tworzył tablicę i wpis w `WeakMap` przy każdym wywołaniu); miejsce parkingowe każdą trasę ruchu (`fits`); budynek każdy prostokąt zburzenia (`clearedBuilding`); punkt terenu każdą podkładkę i rampę (`shapeGrid`, 0,86 s importu).

**Dowód równości.** Skróty SHA-256 dwunastu struktur jak w części 1 identyczne po każdej zmianie; złoty hash bez zmian. Test `content-culling.test.ts`: `shapeGrid` równy `shapeHeight` punkt po punkcie (trzy losowe zestawy z pierścieniami, kwadratowymi końcami, `fill`, `ceiling`, rampą zerowej długości; wszystkie kawałki mapy); niezmiennik `clearedBuilding`: prostokąt rozłączny z pudełkiem obrysu nachodzi na budynek 0. Sonda: zasięg rampy bez blendu daje czerwony test.

**Pomiar** (node, test sesji bez renderera; przed: HEAD gałęzi po scaleniu e1a, 2 przebiegi, load 1,6–2,8; po: 3 przebiegi, load 3,5–5,8):
- `setup`: 4,44–5,17 s → 2,06–2,24 s;
- import `@seki/sim`: 2,45–2,76 s → 1,76–2,10 s;
- import i `setup` razem: 6,9–7,9 s → 3,8–4,3 s (przed E1b 6,2–6,5 s);
- pamięć bez zmian (232 MB po nowej grze);
- w profilu: `shapeGrid` 857 → 97 ms, `setup` pod profilerem 8,2 → 3,2 s.

**Czego nie zrobiono i dlaczego.** Teren i `WORLD_STREET_PROPS` zostają liczone przy imporcie. Po przyspieszeniu teren kosztuje ok. 0,4 s, a ulica ok. 0,15 s importu. Przeniesienie ich na pierwsze użycie wymaga przepisania na leniwe kilkudziesięciu modułów, które czytają je na najwyższym poziomie (śledzenie: 22 733 odczytów terenu przy imporcie, m.in. `street-props` 9459, `alchemia/front-plaza` 6140, `alchemia/index`, `metro`, `plac-zamkowy-detail`, `crowd`, `lublin/places`, `crowd-seats`, `tessen-w3/quay`; ulicę czytają `furniture-index`, `activity-spots`, `traffic`, `crowd-seats`, `district-targ`, `katedralny-detail`, `plac-zamkowy-*`, `barrier-room`). Gra i tak wymusza obie rzeczy w `setup` (`RenderSync` czyta całe `WORLD_SCENERY`). Zysk w grze byłby więc zerowy, aż powstanie katalog per chunk.

**Plan na E1c.**
- `StreamCatalog` i `WORLD_SCENERY` per chunk: bryły i sceneria chunka liczone, gdy chunk wchodzi do strumienia (id brył ulicy już stałe).
- Teren per chunk z szwami liczonymi parami sąsiadów. Dopiero wtedy moduły scen przechodzą na `lazyArray`, w kolejności z listy śledzenia.
- Dalsze koszty `setup` do odsiewu tą samą metodą: pasy tłumu (0,66 s, `clearRun`, `weave`, `nearBlock`), zaparkowane auta (0,55 s), `furnitureClearance` przy barierach (0,35 s), kompilacja ink narracji (0,3 s, poza sim).

### E1c, część 1: odsiew kosztów `setup` (4.12, gałąź feat/mapa-kafle-e1c)

**Wzorzec** jak w E1b część 2: Spatial Partition (`SpatialHash`) i odsiew po pudełkach, z wynikiem identycznym co do bitu.

**Co weszło.**
- Indeks mebli trzyma pryzmaty każdego kawałka (`furnitureClearance` liczył je od nowa dla każdego punktu): profil 437 → 254 ms, pamięć +7 MB.
- `ParkedClash` (siatka położonych aut) w `kerbCars`, `stripCars` i końcowym odsianiu `parkedCars` zamiast porównań z każdym położonym wcześniej (i kopii tablic przy każdej próbie).
- Siatki miejsc mieszkańców (`bySpot`) i bloków tłumu (`nearCrowdBlock`).
- Testy równoważności z pełnym przeglądem i sondy mutacyjne: `content-culling-near` (E1b: `nearGame`, `byLane`, `byParkedCar`) i `content-culling-e1c`.

**Pomiar** (node, na przemian po i przed, load 8–18): `setup` 2089–2295 ms → 1749–2075 ms; import bez zmian.

**Katalog per chunk: co blokuje.** Katalog strumieniowania mógłby liczyć bryły ulicy chunka przy jego wejściu do strumienia: id tych brył są stałe (`STREET_ID_BASE + order * STREET_IDS_PER_CHUNK + i`), a czyta je tylko `propsOf`. Nic to jednak nie da, dopóki `RenderSync` przy tworzeniu sesji przekazuje rendererowi całe `WORLD_SCENERY`, a renderer zużywa je od razu:
- `map-city` (`furniture.spawn(items)`, `boundsOf(items)`);
- `patrol-world` (słupy i latarnie dla dronów);
- `room-sound-map` (emitery).

Do tego id scenerii są pozycyjne (`SCENERY_ID_BASE + i`), a liczba pozycji zależy od treści (auta, chunki z barierami). Sceneria per chunk wymaga:
- stałych slotów id per chunk (jak przy bryłach ulicy), co zmienia id widoków, nie stanu symulacji;
- `RenderSync`, który podaje scenerię chunka, gdy wchodzi on w zasięg rysowania;
- odpowiedników per chunk w engine (`map-city`, drony, dźwięk).

To zmiana granicy sim i engine oraz sposobu użycia `RenderPort`, więc potrzebuje decyzji przed budową. Teren per chunk (szwy parami) i `WORLD_STREET_PROPS` per chunk dają zysk dopiero razem z nią.

### E1c i E2 razem: sceneria i id per kafel (decyzja orkiestratora 4.12)
Sceneria per chunk i stałe sloty id łączą się w jeden etap, opisany w [ADR-0115](archiwum/0115-sceneria-i-id-per-kafel.md): pierścienie scenerii wokół gracza, kontrakt `RenderSync`, sloty id z kafla, teren i ulica per chunk, plan commitów. Po sprawdzeniu zapis nie trzyma id bytów ani widoków, więc E2 nie zmienia `SAVE_SCHEMA_VERSION` i nie potrzebuje migracji (wbrew założeniu w punktach „Identyfikatory” i E2 wyżej).

### E3: pomiar i propozycja (13.12): do decyzji
Po E2 (ADR-0115, łańcuch B3c do B3c8d3b) gra ładuje kafle wokół gracza i zwalnia dalekie, więc paczka JS i pamięć gry nie rosną z mapą. Z mapą rosną dane w repozytorium i czas narzędzi, które liczą całe miasto. Przed kodem E3 zmierzyłem, co z tego leży w gicie i jak urośnie.

**Co już jest poza gitem.**
- Surowe zbiory GUGiK (LoD1, LoD2, BDOT10k) w `~/.cache/seki-gugik` (ok. 107 MB), z manifestem sha256 `data/gugik/sources.json` (`tools/gugik/src/fetch.ts`). Kafle NMPT i ortofotomapy w pamięciach podręcznych, manifest `data/orto/sources.json`. Workflow `map-refresh.yml` trzyma te pamięci w cache akcji z kluczem z manifestu.
- Surowy XML OSM i kafle NMT z WCS w `data/osm/cache/` (w `.gitignore`), bez manifestu skrótów (`tools/osm-import/src/fetch.ts`).

W gicie leżą wyciągi, czyli wejścia `osm:build` po dzielnicach, i wynik dla gry. To one rosną z km².

**Pomiar (main 7a461d28, mapa 0,95 km², cztery dzielnice).** Bajty w drzewie, gzip, liniowo na 147 km² (×154,8):
- `data/osm` (wyciągi dzielnic, punkty): 2,17 MB, gzip 0,54 MB, ok. 336 MB;
- `data/terrain` (mozaiki NMT 1 m z marginesem `ELEVATION_MARGIN`): 3,03 MB, gzip 0,56 MB, ok. 469 MB (górna granica, bo margines rośnie wolniej niż pole);
- `data/gugik/nmpt` (wysokości drzew dzielnic): 1,14 MB, gzip 0,48 MB, ok. 176 MB;
- `data/orto` (pokrycie z ortofotomapy): 0,33 MB, gzip 0,29 MB, ok. 51 MB;
- `data/gugik` LoD1, LoD2 i BDOT10k: 8,2 MB, już dziś cały powiat 0663 (172 kafle 1 km), więc nie rośnie;
- wynik `packages/app/public/map` (66 plików): 5,09 MB, gzip 1,46 MB, ok. 788 MB.

Razem ok. 12,4 MB na km² w drzewie roboczym, czyli ok. 1,8 GB dla całego miasta w każdym worktree osobno (maszyna agentów: 42 GB wolnego dysku, 6 worktree w chwili pomiaru). Historia gita rośnie o zmienione bajty każdego odświeżenia (`map-refresh` co tydzień przepisuje wyciągi i warstwy). Klon jest płytki, więc historii nie zmierzyłem.

Ścieżki `data/osm`, `data/terrain`, `data/gugik` i `data/orto` czyta dziś 58 plików źródeł narzędzi i pakietów oraz 30 plików testów.

Czasy narzędzi nad całym miastem (log `seki-heavy`, pojedyncze przebiegi na maszynie agentów): `osm:build` 103 s, `osm:props` 26 s, `map:bake:terrain` 110 s, test skanu glitchy 74 s. Liniowo na 147 km² to kilka godzin na każde, więc praca tylko na zmienionych kaflach (E4) jest pilniejsza niż przeniesienie bajtów.

**Propozycja.**
1. **Próg zamiast przeniesienia teraz.** Do ok. 10 km² (ok. 125 MB danych i wyniku w drzewie) wyciągi i wynik zostają w gicie. Przeniesienie dziś zmienia 88 plików, które czytają `data/`, dla zysku kilkunastu MB.
2. **E3a (narzędzia, bez decyzji).** Manifest skrótów surowych kafli OSM i NMT (`data/osm/sources.json`, jak `data/gugik/sources.json`): adres, data, rozmiar i sha256 każdego kafla pobrania. `osm:fetch` zgłasza kafel pamięci podręcznej o innym skrócie, a `map-refresh` przywraca manifest różny tylko datą. Wyniku i wyciągów nie zmienia.
3. **E3b (po decyzji, przy progu).** Wyciągi poza gitem w magazynie adresowanym treścią: w gicie manifest `data/inputs.json` (plik, sha256, rozmiar), pliki pod nazwą skrótu w magazynie, `pnpm map:inputs` pobiera brakujące do `~/.cache/seki-map/<sha>` i układa je pod `data/`. CI bierze je z cache akcji po skrócie manifestu. Narzędzia i testy czytają przez jedną funkcję zamiast ścieżek `data/...`.
4. **E3c (po pilocie E5).** Wynik `public/map` z tego samego magazynu przy wdrożeniu, gdy przekroczy próg. Pilot da realny przyrost na km² zamiast ekstrapolacji z czterech dzielnic.

**Magazyn (pytanie do użytkownika).**
- (a) Zasoby wydania (release assets) repozytorium na GitHubie: bez nowej usługi, plik do 2 GB, pobranie przez `gh` i token CI. Rekomendacja, przy progu.
- (b) Git LFS: przezroczysty dla ludzi, ale każdy checkout CI i worktree pobiera pliki z miesięcznego limitu transferu konta.
- (c) Wszystko w gicie z płytkim klonem i sparse checkout per dzielnica w worktree: bez nowej usługi, ale testy całego miasta i CI dalej potrzebują całości.

**Kolejność (propozycja).** E3a w dowolnym momencie, potem E4 (skan i testy per kafel), E3b przy progu, E5 pilot. Pilot przed E3b nie przekroczy progu.

**Wzorce i różnice.** DVC (Data Version Control): w gicie mały plik ze skrótem, dane w zdalnym magazynie po skrócie; pamięć zdalna Bazela i Nixa (adresowanie treścią). Różnica: bez nowego narzędzia (DVC to Python i własny zdalny magazyn); manifest to JSON, jaki narzędzia już piszą (`tools/assets/sources.json`, `data/gugik/sources.json`).

**Pytania do decyzji.** (1) Próg przeniesienia wyciągów: ok. 10 km² albo 125 MB w drzewie. (2) Magazyn: (a), (b) czy (c). (3) Kolejność: E4 przed E3b.

#### Wykonanie (E3a, 13.12)
`pnpm osm:fetch` zapisuje w `data/osm/sources.json` każdy pobrany kafel OSM (`osm-*.osm`) i NMT (`nmt-*.asc`) pod nazwą pliku pamięci podręcznej: adres, datę pobrania, rozmiar i sha256 (`tools/osm-import/src/fetch-manifest.ts`, `FetchManifest`). Kafel czytany z pamięci podręcznej bez wpisu albo o innych bajtach jest zgłaszany ostrzeżeniem z obu skrótami, jak w `tools/gugik/src/fetch.ts`. Plik jest pisany tylko wtedy, gdy coś pobrano, także po przerwanym pobraniu (kafle zapisane przed błędem zostają z wpisem), z kaflami w kolejności nazw, więc te same pobrania dają te same bajty. `map-refresh` dopisuje go do `DATED_MANIFESTS`: te same bajty pobrane w innym dniu nie są zmianą mapy.

- **Wyciągi i wynik bez zmian.** Manifest powstanie przy pierwszym pobraniu (`map-refresh` co tydzień albo import dzielnicy pilota). Kafli z dzisiejszej mapy nie pobrałem: OSM zmienia się w czasie, a ponowne pobranie przepisałoby też wyciągi dzielnic.
- **Testy.** `tools/osm-import/test/fetch-manifest.test.ts`: wpis kafla pobranego, sprawdzenie kafla z pamięci podręcznej (te same bajty, inne, bez wpisu), odczyt zapisanego pliku i ta sama treść przy innej kolejności pobrań, przywrócenie starego tekstu przez `restoreDateOnly` przy samej zmianie daty i brak przywrócenia przy innym skrócie.
- **Nie sprawdzone.** Pętla pobrania w `fetch.ts` (sieć) bez testu: zmiana to wspólna funkcja `rawTile` zamiast dwóch kopii warunku „pobierz, gdy brak”.

## Konsekwencje
- Zmiana dotyka sim (ładowanie, id), core (port), persistence (migracja), tools (generator, skan) i app (serwowanie kafli). Każdy etap to osobny PR; E1 i E2 to ryzykowne zmiany symulacji i zapisu (CLAUDE.md: zawsze osobno).
- Dopóki E1 nie wejdzie, nowe dzielnice nie trafiają do main (każda dokłada ok. 3 MB paczki na km², pomiar E0).
- Krawędzie dzielnic zostają niesprawdzone aż do scalenia całości: w tym czasie mogą tam być dziury, podwójne krawężniki i ucięte budynki. Skan je znajdzie po włączeniu kontroli krawędzi.
- Dalszy krok (poza tym ADR): wielopoziomowe LOD dalekiego miasta dla całego Lublina (dziś `FarCity` obejmuje zestaw ręczny).

## Wykonanie E4 (skan i testy per kafel)
Decyzje użytkownika 13.12 do pytań z E3 (`docs/decyzje.md`): próg przeniesienia wyciągów ok. 10 km², magazyn w zasobach wydania na GitHubie, kolejność E4 przed E3b.

### E4 cz. 1: skan wybranych kafli (13.12)
**Pomiar przed kodem (main 7a461d28).** Pełny skan 77 s (346 testów, 323 rodzaje). Czas rozkłada się na wszystkie rodzaje: najdroższy 4,4 s (`paving-overlap-step`), dziesięć najdroższych razem 27 s. Przyspieszenie kilku rodzajów nie zmienia więc wzrostu z mapą; skan musi liczyć mniej miasta.

**Podzbiór kafli.** Tabele miasta z części kafli (`readCity(dir, withProps, only)`, `SEKI_MAP_TILES` w `tiles-install.ts`) i porównanie z bazą tylko kluczy kafli celu (`SEKI_SCAN_TILES`, `scanScope` w `tools/glitch-scan/src/scan-tiles.ts`). Sieć ruchu zostaje cała (tabela tras wymienia każdy kafel). `pnpm scan:tiles <dzielnica|kafel>` wczytuje cel, jego wiersz `CONTENT_REACH`, 8 sąsiadów i kafle dzielnic z kuracją; strażnik rzuca, gdy proces wczytał mniej niż cel, zasięg i sąsiadów. `GLITCH_BASELINE=accept|update` pisze tylko klucze celu, raport ma pole `tiles`, a `scan:diff` porównuje wtedy tylko te kafle.

**Rdzeń.** Treść z kuracją szuka swoich chunków po miejscu przy imporcie modułów (pawilony metra, tarasy Alchemii, deptak, pryzmaty mebli), więc bez nich import rzuca. Próba z każdym kaflem pominiętym osobno: 8 z 16 kafli jest potrzebnych przy imporcie, a bez części pozostałych rzucają trzy rodzaje kontraktów i dwa testy konkretnych budynków (G-050, G-708 na `stare-miasto-1-1`). Rdzeniem są więc wszystkie kafle dzielnic z kuracją (`CORE_DISTRICTS`). Dziś to cała mapa, więc `pnpm scan:tiles nabrzeze` wczytuje 16 z 16 kafli (71 s, wynik równy main). Surowa dzielnica nie ma takich modułów: jej skan kosztuje rdzeń i ją, niezależnie od liczby innych surowych dzielnic.

**Równość z pełnym skanem (pomiar na gałęzi).**
- Pełny skan bez zmiennych: 73 s, `scan:diff origin/main report` bez zmian (4809 → 4809).
- Cel Nabrzeże 9_0 i 10_0, wczytane 10 z 16 kafli (bez sześciu kafli Krakowskiego, Starego Miasta i Podzamcza, których import nie wymaga): 48 s; 320 z 320 rodzajów, które przeszły, ma na celu te same klucze co pełny skan (354 klucze); `GLITCH_BASELINE=accept` nie zmienił bazy. Rzuciło pięć testów kafli pominiętych (trzy rodzaje kontraktów, G-050, G-708).
- Cel Krakowskie −1_−1, wczytane 11 z 16 kafli: 53 s, 320 z 320 rodzajów równych (181 kluczy).

**Nie zrobione w tej części.**
- Wykrycie zmienionych kafli ze skrótu wejść i wynik reszty z pamięci podręcznej (w CI z cache akcji). Dziś skan czyta też wejścia całego miasta: wyciągi `data/osm` scalane w całości (`readSourceOsm`), `traffic-routes.json`, miasto z danych (`generatedCity`). Ich zmiana unieważnia każdy kafel, więc skrót per kafel potrzebuje najpierw podziału tych wejść (E4 cz. 2, razem z wyciągami per kafel z E3b).
- Baza skanu w plikach per kafel: dziś plik per rodzaj, a skan kafli pisze tylko klucze celu, więc dwie dzielnice importowane równolegle zmieniają rozłączne wiersze tych samych plików.
- Kontrole krawędzi: klucze `poza` i `? …` nie należą do żadnego kafla i sprawdza je tylko pełny skan.

### E4 cz. 2: skrót wejść kafla i pamięć wyników (13.12)
**Skrót kafla** (`tools/glitch-scan/src/tile-inputs.ts`). Każdy plik, który czyta skan, należy do kafla albo do części wspólnej. Kafla: warstwy `chunks`, `props`, `map` i wpis w indeksie. Wspólne: moduły skanu i procesów, które uruchamia, z importami (tablice `*.generated.ts` też), lockfile, konfiguracja Vitesta i każdy inny plik danych skanu (`data/*`, sieć ruchu, modele `public/city`, `docs/world`, `docs/topografia.md`, `docs/mapa-pokrycie.json`). Plik, którego podział nie zna, jest wspólny, więc nieznany czytelnik kosztuje czas, a nie przeoczoną zmianę. Skrót kafla to część wspólna i części kafli, które wczytuje jego skan (`loadTiles`). Liczenie skrótów całej mapy trwa 0,2–0,3 s.

**Pamięć** (`tile-memory.ts`, `node_modules/.cache/seki-scan-tiles/<kafel>.json`). Skan kafli, który przebiegł wszystkie rodzaje i wczytał pełny zestaw `scan:tiles`, zapisuje klucze każdego kafla celu pod skrótem z chwili startu. Zapisuje znalezione klucze, nie wynik porównania, więc zmiana bazy nie wymaga skanu. `pnpm scan:tiles --changed` skanuje kafle bez zapisu pod obecnym skrótem, zapisane porównuje z bazą (`diffKind`) i pisze raport wszystkich kafli. Pełny skan nie zapisuje nic i zostaje źródłem prawdy na main i w nocnym przebiegu.

**Podział wejść całego miasta (pomiar).**
- `generatedCity` nie dzieli się per kafel. Generowanie z danymi wszystkich dzielnic nad czterema kaflami Nabrzeża daje na Nabrzeżu inny grunt niż całe miasto (`ground[27]` chunka 9_0). Tak samo z dołożoną połową pozostałych kafli. Bez jednego dalekiego kafla (3_2, −1_−1, 2_0) wynik jest równy. Generator ma więc zależność dalekiego zasięgu: zakres nie wyszedł poza część miasta.
- Odczyt `data/osm` i `data/terrain` tylko dzielnic wczytanych kafli (próba na gałęzi) niczego by nie dał, bo `generatedCity` i tak czyta całość. Wycofany, więc surowe dane należą do części wspólnej.
- Sieć ruchu zostaje wspólna (cz. 1: tabela tras wymienia każdy kafel).

**Pomiar (gałąź, 16 kafli).**
- Pełny skan: 76 s (346 testów).
- `--changed` po zmianie kodu: 16 z 16 kafli, 75 s. Bez zmian: 0 z 16, 0,6 s.
- Raport z pamięci ma klucze równe skanowi (4678 kluczy, 323 rodzaje). `scan:diff origin/main report` nie pokazuje zmian.
- Zmiana warstwy jednego kafla unieważnia dziś 16 z 16 kafli, bo każdy kafel jest rdzeniem. Bez rdzenia unieważniłaby 4–5 kafli (cel, sąsiedzi, zasięg).

**Zostaje.**
- Lokalność generatora, czyli `generate` nad podzbiorem chunków równy całości na celu, i sieci ruchu. Dopiero wtedy surowe dane i ruch przejdą do części kafla. Zmiana generatora wymaga przeglądu kuratora.
- Tablice `content/lublin/*.generated.ts` per kafel: dziś są kodem, a import dzielnicy je przepisuje.
- Cache akcji w CI (`actions/cache` na `node_modules/.cache/seki-scan-tiles`), gdy zmiana surowej dzielnicy przestanie unieważniać całość.
- Baza per kafel i kontrole krawędzi, jak w cz. 1.

### E4 cz. 3: lokalność generatora (14.12)
**Przyczyny (dwie, sondą etapów `generateMap` na Nabrzeżu i Podzamczu).**
- Clipper w sieci ulic. `graphBands` kładł ulice wszystkich dzielnic sieci (Krakowskie, Podzamcze, Nabrzeże) jedną operacją. Clipper2 przycina punkt przecięcia po zaokrągleniu do pasa skanowania (`addNewIntersectNode` w `clipper2-ts`), a pasy tną wierzchołki całego wejścia. Wierzchołki Krakowskiego 2 km dalej przesuwały wierzchołek sumy jezdni Nabrzeża o 1 mm (2560,533; 234,242 zamiast 2560,534; 234,243), a zaokrąglenie do 0,1 m i podział gruntu robiły z tego inne kawałki (`ground[27]` chunka 9_0 z wierzchołkiem więcej, kawałek chodnika jako trawa). Każda zmiana zbioru wierzchołków (pominięty daleki kafel) zmienia pasy, więc wynik raz się zgadzał, raz nie. Nabrzeże samo wobec całego miasta: grunt 4 z 4 chunków, 147 z 1025 kawałków, 38 m² przesunięte. Etapy przed siecią (pasy obszarów i linii, łączenia, cięcie chodników) są na Nabrzeżu równe.
- Woda. `coveredByWater` rozstrzyga po całym biegu rzeki, a generator czytał tylko wody przy budowanych chunkach. Podzamcze ze Starym Miastem kładło pas Bystrzycy (w1222609708 z danych Nabrzeża, ramka na całe miasto), którego całe miasto nie kładzie, a pas wchodził do operacji sieci ulic Podzamcza.

**Poprawka wody (na gałęzi, bez zmiany całości).** Rozstrzygają wszystkie wody z danych (`generateMap`). `pnpm osm:build --check` zgodny z tablicami. Test na małej mapie w `generate.test.ts`; `pnpm dowod`: pada bez zmiany, przechodzi z nią.

**Poprawka sieci (przyjęta 16.12, zgoda użytkownika na nowy grunt i hashe, `docs/decyzje.md`).** `graphBands` kładzie każdą dzielnicę osobno z pasów nad jej chunkami (`districtGraph`), a stare pasy ulic sieci tnie tylko dzielnicami, w które sięgają. Test `generate-local.test.ts`: Nabrzeże zbudowane samo równe całemu miastu na 4 kaflach (`pnpm dowod`: pada bez zmiany, przechodzi z nią; 5–6 s na zimno przy limicie 20 s). Bez zmiany całości się nie da: grunt Nabrzeża w całym mieście zależy dziś od wierzchołków Krakowskiego, a generator lokalny liczy go bez nich. Wielkość zmiany całego miasta: tylko `ground`, 18 chunków (wszystkie Krakowskiego, Podzamcza i Nabrzeża, Stare Miasto bez zmian), 394 z 6907 kawałków, 75 m² przesuniętych (chodnik 41, jezdnia 17, trawa 14, reszta 3), najwięcej 13 m² na chunk (`nabrzeze-0-0`). Tablice: `chunks` i `map` 14 kafli i `index.json`, potem `map:bake:terrain`, `osm:props`, `map:bake` i hashe. Gałąź nie ma tablic: przepisuje je ten, kto scali po zgodzie, z przeglądem kuratora.

**Wykonanie (16.12).** Przegląd `topography-curator`: ZGODNE, inne zaokrąglenie przecięć, ok. 48 m² widocznego gruntu w 19 chunkach. Scalone na main z tablicami z `pnpm map:przelicz` (sześć kroków, kody 0): `chunks` i `map` 14 kafli i `index.json` jak w pomiarze, a do tego `props` 9 kafli (rekwizyty przy ulicach przesunięte o ok. 0,1 m, bo `osm:props` stawia je przy nowym krawężniku). Tablice `*.generated.ts` i `traffic-routes.json` bez zmian. Złote hashe (`determinism`, `map-ground-golden`, `ground-cut`) bez zmian (`hashes:check --bez-pamieci`). Skan całego miasta wobec main: suma 4809 → 4810, 28 kluczy doszło, 27 odeszło, wszystkie na chunkach ze zmienionym gruntem (Krakowskie, Podzamcze, Nabrzeże), w rodzajach czułych na geometrię krawężnika (`kerb-gap-bare` 14, `kerb-jag` 5, `ground-strip-gap` 4, `sidewalk-width-jump` 3, `sidewalk-gap` 1, `lawn-strip-on-paving` 1). Wcześniejszy wynik „0 zmian” w pakiecie przeglądu porównywał bazy skanu, a nie przebieg skanu. Klucze przyjęte do bazy po przeglądzie kuratora (szum zaokrąglenia i przesunięcia), dwa miejsca jako G-1302 i G-1303 (S4). Test `generate-local.test.ts` budował całe Nabrzeże (17 s w bramkach przy limicie 20 s), więc sprawdza teraz `graphBands` na przypadku z danych zawężonym ddmin do 4 pasów (`test/fixtures/graph-local.json`, ok. 0,5 s; `pnpm dowod`: pada bez zmiany, przechodzi z nią), a równość całej dzielnicy z miastem jest pomiarem `node tools/osm-import/test/generate-local.ts <dzielnica>` (Nabrzeże: 4 z 4 chunków równe).

**Zasięg lokalności z poprawką (pomiar).** Jednostką jest dzielnica z sąsiadami, czyli ramkami w odległości `FILL_MARGIN` od siebie: pas drogi wchodzącej z sąsiada kończy się okrągło albo prosto zależnie od tego, czy jej węzeł łączy drogę położoną w sąsiedzie (`groundJoints`), i wchodzi do operacji sieci dzielnicy. Równe całemu miastu: Nabrzeże samo; Krakowskie ze Starym Miastem (bez niego inny grunt `krakowskie-1-0`); Podzamcze samo i ze Starym Miastem; Stare Miasto z Krakowskim i Podzamczem. Wewnątrz dzielnicy chunki nie są lokalne: cel z 8 sąsiadami bez reszty dzielnicy ma inne pasy skanowania. Długi pas z ramką przez wiele dzielnic (rzeka, długa ulica) wchodzi do operacji każdej z nich, więc jednostka trzyma się dziś danych, nie konstrukcji; pewniej byłoby przyciąć wejścia `districtGraph` do ramki dzielnicy z zapasem (znów zmiana całości).

**Surowe dane w części kafla: odłożone do E5 (ocena 16.12, po poprawce sieci).**
- Dziś nie daje zysku. Skan każdego kafla wczytuje wszystkie kafle rdzenia (`CORE_DISTRICTS` w `scan-tiles.ts`), a rdzeniem są wszystkie cztery dzielnice z danymi. Skrót każdego kafla zawierałby więc części wszystkich plików `data/osm` i `data/terrain`, czyli to samo co dziś część wspólna.
- Podział po plikach byłby błędny, a błąd podziału to przeoczona zmiana (stara baza bez ostrzeżenia), nie tylko strata czasu. Woda do `coveredByWater` jest czytana ze wszystkich danych (`waterRings`), więc wody każdego pliku należą do każdego kafla. Jednostką lokalności jest dzielnica z sąsiadami, nie kafel: Krakowskie bez Starego Miasta daje inny grunt `krakowskie-1-0`.
- Wykonanie przy pierwszej surowej dzielnicy spoza rdzenia (E5): część dzielnicy to skrót elementów plików, których ramki (z `FILL_MARGIN`) sięgają jej chunków, wody w części wspólnej, z testem „generator nad jednostką równy całości” dla tej dzielnicy (jak `generate-local.test.ts`).
- Zasięg pliku nie jest zasięgiem dzielnicy: OSM API daje całe drogi. Ramki dróg (z `FILL_MARGIN`): `krakowskie.json` sięga Starego Miasta (151 dróg) i Podzamcza (9), `stare-miasto.json` Krakowskiego (170) i Podzamcza (125), `podzamcze.json` Starego Miasta (122) i Krakowskiego (9), `nabrzeze.json` trzech pozostałych jedną drogą, Bystrzycą. Część kafla brałaby więc skrót elementów pliku, których ramki sięgają jednostki kafla (jak depfile), a nie cały plik; inaczej zmiana Nabrzeża unieważnia całe miasto.
- `--changed` po zmianie jednej obecnej dzielnicy dałby i tak 16 z 16: każda jest rdzeniem (cz. 2), a `osm:build` przepisuje warstwy jej kafli. Zysk ma dopiero surowa dzielnica spoza rdzenia (E5).

**Sieć ruchu (ocena, bez zmiany).** `traffic-routes.json` ma 109 tras, 58 w jednym kaflu, 51 przez 2–4 kafle, z polem `fingerprint` całej sieci. Część kafla mogłaby brać trasy, których `tiles` mają kafel wczytany przez skan, z ich `links`, i warstwy `traffic` tych kafli, bez `fingerprint`. Trasy piecze `pnpm osm:props` z tablic kafli i mebli (ADR-0115 B3c5b), nie z surowych danych, więc ten podział nie czeka na generator; sprawdzić trzeba, czy wynik skanu kafla zależy od tras spoza jego wczytanych kafli (cz. 1: tabela wymienia każdy kafel).

## Wykonanie E5 (pilot, 16.12)

### Wybór dzielnicy: Dolina Czechówki
- **Dolina Czechówki** (`czechowka`): prostokąt x 100..520, z 160..790 (0,265 km², 2 × 3 chunki po 210 m, krawędzie z jak `zEdges` Podzamcza 160, 370, 580, 790), od północnej krawędzi Krakowskiego (Plac Ofiar Getta, Świętoduska) przez Kowalską, Cyruliczą, Szewską i Probostwo w dół do doliny Czechówki z aleją Solidarności. Najpierw nazwałem ją Czwartkiem i wziąłem prostokąt do z 580, ale wyciąg OSM pokazał, że wzgórze Czwartek z kościołem św. Mikołaja leży już w północnym rzędzie Podzamcza (ok. x 880, z 560); pobranie powtórzyłem z prostokątem do z 790 i nazwą od doliny (czas obu w tabeli).
- **Przylega do dwóch obecnych dzielnic**: Krakowskiego na południu (z 160) i Podzamcza na wschodzie (x 520, Lubartowska), więc pilot sprawdza też jednostkę lokalności „dzielnica z sąsiadami” (E4 cz. 3) na prawdziwym szwie, a nie na samotnej dzielnicy jak Nabrzeże.
- **Dane w otwartych źródłach**: OSM (ODbL), NMT 1 m i NMPT z WCS GUGiK, BDOT10k, LoD1 i LoD2 już w pamięci podręcznej (cały powiat 0663). Skarpa ku dolinie Czechówki to dobry sprawdzian terenu NMT.
- **Mały przyrost**: ok. 28% obecnej mapy (0,95 km²), według pomiaru E3 ok. 3,3 MB w drzewie, daleko od progu 10 km² i 125 MB (E3b niepotrzebne w pilocie).
- **Nowe kafle**: środki chunków leżą w kaflach (0,1), (1,1), (0,2) i (1,2), których dziś nie ma, więc żaden kafel obecnych dzielnic nie dostaje nowego chunka.
- Odrzucone: pas na zachód od Krakowskiego (Ogród Saski, Wieniawa: większy, park z małą liczbą ulic, słabszy sprawdzian sieci), dzielnica przy Nabrzeżu (samotna, bez szwu z obecną mapą).

### Plan i pomiar czasu
Każdy krok osobno, czas ścienny z maszyny agentów (`seki-heavy`, `map:przelicz` podaje czas kroku), wynik w tabeli poniżej. Kroki:
1. Deklaracja dzielnicy w `tools/osm-import/src/config.ts` i id gry `czechowka` (rodzaj dzielnicy w `core`, nazwy, reguły pionu, paleta): surowa dzielnica dostaje własne id, a nie id sąsiada, bo kolejność chunków i tablice per dzielnica (`build.ts`, `tables.ts`) zakładają jedno id na prostokąt.
2. Pobranie: `osm:fetch --only=czechowka` (OSM i NMT), `osm:hydrants`, `osm:entrances`, NMPT (`gugik:nmpt`), ortofoto (`tools/orto`), wyciąg BDOT i LoD z pamięci podręcznej.
3. Przeliczenie: `pnpm map:przelicz` (`osm:build`, `map:bake:terrain`, `osm:props`, `map:bake`, punkt stały, test tablic).
4. Test lokalności „generator nad jednostką równy całości” dla doliny i pomiar całej dzielnicy (`generate-local.ts czechowka`).
5. Skan `pnpm scan:tiles czechowka` (nowe klucze do oceny kuratora, nie do bazy) i złote hashe (`hashes:check`).
6. Szkic karty dzielnicy, wiersz w tabeli statusu (`docs/backlog.md`), mapa kodu.

Tablice mapy (`public/map`, `*.generated.ts`) i złote hashe nie wchodzą do gałęzi pilota: liczby idą do raportu, a tablice przepisuje po zgodzie użytkownika ten, kto scali (`pnpm map:przelicz`), jak w E4 cz. 3.

### Pomiar (16.12, maszyna agentów, pojedyncze przebiegi)
Czasy kroków (ścienne):
- `osm:fetch --only` (OSM i NMT): 387 s dla pierwszego prostokąta (1 kafel OSM), 368 s dla ostatecznego (2 kafle OSM, NMT 556 × 755 m); ponowny wyciąg z pamięci podręcznej po zmianie nazwy 1 s.
- NMPT (`nmpt-fetch --only`, nowa opcja, i wyciąg): 802 s za 9 kafli przy pustej pamięci, 251 s za dobranie trzeciego rzędu. Jeden kafel ok. 90 s, więc NMPT jest najwolniejszym krokiem pobrania.
- Ortofotomapa (`orto/src/fetch.ts --only`): bieżący nalot 2025-04 pobrany (4 komórki), archiwalny 2024-06 odpowiada wyjątkiem WMS dla `czwartek-1-0`; pominięta (64 s), pokrycie gruntu bez niej.
- BDOT10k, LoD1, LoD2: bez pracy (cały powiat już w `data/gugik`). Punkty miasta (`data/osm/points`: meble, słupki, hydranty, wejścia, gatunki drzew): pominięte, bo pliki obejmują całe miasto i ich odświeżenie pobiera od nowa wszystkie dzielnice.
- `pnpm map:przelicz` (całe miasto z nową dzielnicą): `osm:build` 62 s, `map:bake:terrain` 66 s, `osm:props` 38 s, `map:bake` 73 s, punkt stały 51 s, test tablic 33 s (razem 323 s; pada tylko liczba pomostów w `baked-terrain.test.ts`, 13 → 16, trzy nowe pomosty w dolinie).
- `hashes:check --bez-pamieci` 45 s: złote hashe (`determinism`, `map-ground-golden`, `ground-cut`) bez zmian.
- `pnpm scan:tiles czechowka` 113 s: 1372 nowe klucze w 35 rodzajach, wszystkie w chunkach doliny, zero nowych, urosłych i ubyłych w obecnych dzielnicach. Najwięcej `landuse-bare` 456 (brak ortofotomapy), `ground-strip-gap` 326, `kerb-gap-bare` 238.
- Budowa jednostki (dolina z sąsiadami, 25 chunków) 42 s.

Przyrost danych: wyciągi 1,62 MB (OSM 0,46, NMT 0,84, NMPT 0,32, manifest kafli 5 kB) i nowe kafle `public/map` 0,94 MB (gzip 0,25), razem 2,57 MB na 0,265 km², czyli ok. 9,7 MB na km² (E3 szacowało 12,4 z ortofotomapą). Mapa 1,215 km², dane mapy w drzewie ok. 14,3 MB plus stałe 8,2 MB GUGiK: próg 125 MB daleko. Liniowo 147 km² to ok. 1,4 GB.

Znaleziska:
- **Globalne numery w kaflach.** Nowa dzielnica przepisała 56 plików obecnych kafli (także Nabrzeża 2 km dalej) i `index.json`, `traffic-routes.json` oraz 5 tablic `*.generated.ts`: `rank` łańcuchów ulic (`chainRefs`, numer w całym mieście) i indeksy sieci ruchu przesuwają się przy każdej nowej ulicy. Dodanie dzielnicy unieważnia więc skróty wszystkich kafli (E4 cz. 2, `--changed`) i daje churn w gicie przy każdej dzielnicy. Do poprawy przed seryjnym importem: numer lokalny (id łańcucha z kafla) zamiast globalnego.
- **Manifest E3a w folderze wyciągów.** Pierwsze pobranie zapisało `data/osm/sources.json`, a skan i 11 testów czytają każdy `data/osm/*.json` jako wyciąg; poprawione przeniesieniem do `data/osm/sources/tiles.json`.
- **Jednostka lokalności to dzielnica z sąsiadami** także dla doliny: sama daje inne pierścienie na szwach (`weldTJunctions` dokłada wierzchołki kawałków sąsiadów, ten sam grunt). Test `generate-local.test.ts` sprawdza dolinę z sąsiadami wobec sieci całego miasta (ok. 1,2 s).
- **Nowe id gry dotyka 11 plików** w `core`, `sim` i `engine` (rekordy per dzielnica). Przy kilkudziesięciu surowych dzielnicach potrzebna jest wartość domyślna dla dzielnicy bez karty zamiast wpisu w każdym rekordzie.

**Tablice (decyzja użytkownika 16.12, „Tak zgadzam się”).** Użytkownik zgodził się na tablice mapy z doliną: przeliczone `pnpm map:przelicz` na main po scaleniu (nie z patcha pomiaru), razem z liczbą pomostów w `baked-terrain.test.ts` (13 → 16). Przegląd `topography-curator` i ocena kluczy skanu po scaleniu tablic.

**Następne kroki (znaleziska pilota, bez wdrożenia).**
1. Numery łańcuchów ulic (`rank` z `chainRefs`) i indeksy sieci ruchu liczone w obrębie kafla albo po stałym id zamiast w całym mieście, żeby nowa dzielnica nie przepisywała kafli pozostałych (warunek zysku `--changed` z E4 i małego churnu w gicie).
2. Wartość domyślna dla dzielnicy bez karty (nazwa, pas, paleta, pion, puste miejsca zdarzeń) zamiast wpisu w 11 plikach rekordów per dzielnica.
3. Punkty miasta (`data/osm/points`: meble, słupki, hydranty, wejścia, gatunki drzew) per dzielnica albo z `--only`, żeby surowa dzielnica dostała swoje punkty bez pobierania całego miasta; dolina jest dziś bez nich.
4. Ortofotomapa doliny: ponowić nalot archiwalny 2024-06 albo dopuścić pokrycie z samego nalotu bieżącego.

## Podwale: pierwsza surowa dzielnica po pilocie (17.12, w main, zapis z budowy)
- **Wybór:** `podwale`, x 760..1120, z −240..160 (0,144 km², 2 × 2 chunki po 180 × 200 m, wiersze na krawędzi Starego Miasta z −40), luka między Starym Miastem (zachód) a Podzamczem (północ): Podwale pod murami, zielony stok na południe od wzgórza zamkowego, aleja Unii Lubelskiej, szkoły i budynki służb (43 budynki w prostokącie, 45 trawników). Środki chunków w nowych kaflach 3_-1, 4_-1, 3_0, 4_0, więc żaden kafel obecnych dzielnic nie dostaje chunka. Odrzucone na ten etap: pas na zachód od Krakowskiego i Doliny (większy), południe Krakowskiego (szersze, bez szwu z dwiema dzielnicami naraz).
- **Deklaracja:** te same 13 plików rekordów per dzielnica co dolina (krok 2 „Następnych kroków” wciąż otwarty) i 4 testy z listą dzielnic; punkt poza mapą testu `pinned-far-sleep` (790; 140) wypadł w Podwalu.
- **Czasy (maszyna agentów):** `osm:fetch --only=podwale` 364 s (1 kafel OSM, NMT 485 × 523 m); ortofoto `orto/src/fetch.ts --only podwale` 141 s, wszystkie trzy naloty (2025-04, 2024-06, 2023-09) bez pustych komórek, pokrycie `orto/src/build.ts --only podwale` 6 s (krok 4 „Następnych kroków” nie dotyczy Podwala); NMPT `nmpt-fetch --only=podwale` 1288 s za 4 kafle (ok. 320 s na kafel, jedno zerwane połączenie z ponowieniem; w dolinie ok. 90 s), wyciąg 3 s, najwolniejszy krok jak w dolinie. Dane w drzewie: 0,93 MB (OSM, NMT, NMPT, pokrycie), bez kafli `public/map`.
- **Tablice (17.12, gałąź):** `map:przelicz` 524 s (osm:build 84, bake:terrain 102, osm:props 47, map:bake 126, bake-fixpoint 103, test tablic 62); cztery nowe kafle 0,55 MB, `public/map` 6,06 → 6,63 MB, mapa 1,21 → 1,36 km². Jak w dolinie przepisane są kafle wszystkich dzielnic (ulice i ruch, a w `props` także meble i latarnie: `reach:equal` 74 różnic w meblach, latarniach i ciałach przy nich), czyli krok 1 „Następnych kroków” obejmuje też rekwizyty. Cztery budynki na granicy prostokątów przeszły do Podwala (r5601275 i w65351895 z podzamcze-2-0, w106936650 ze stare-miasto-1-1, w66293125 ze stare-miasto-1-0), skrawek kładki 1 m na północnym brzegu dokłada pomost. Tablice czekają na zgodę użytkownika przed PR-em, jak w E5.
- **Pomiary:** lokalność `generate-local.ts podwale` 37 s, 4 z 4 chunków jak całe miasto; `ring:edge` 0 braków (z wierszami `CONTENT_REACH` main 168, więc nowe wiersze są potrzebne); sterta przy starcie bez `release` 255,8 → 261,9 MB (kafle po drodze 20 → 24), z `release` 235,8 → 239,6 MB; sesja START 2415 → 2611 ms (jeden przebieg, szum); pełny skan 142–154 s.
- **Skan:** +817 kluczy, −80 (`GLITCH_BASELINE=accept`); w Podwalu 739 do oceny kuratora (ground-strip-gap 270, landuse-bare 101, kerb-gap-bare 84, bare-on-cover 64, lawn-on-leafoff-paving 39, canopy-without-tree 33), poza nim 78 przy krawędzi albo pod budynkami z granicy (krawędź, do scalenia, decyzja 4.12). `scan:tiles podwale` nie wystarcza: rodzaje `contract-*` padają na planie gruntu bez chunków pomostów spoza wczytanych kafli (mapa kodu, „Skan wybranych kafli”), więc skan pełny.
- **Budynek przez szew dzielnic (T-395, G-1382, decyzja orkiestratora 17.12):** budynek ze środkiem poza mapą (G-556) cięty jednym prostokątem gubił kawałek w sąsiedniej dzielnicy (VIVO r5601275: 1732 m² w Podzamczu po dodaniu Podwala). Jeden obrys przez obie dzielnice sięgał 79,7 m za granice chunka, ponad `BUILDING_OVERHANG` 40 m, którego nie podnosimy. Budynek dostaje więc kawałek w każdej dzielnicy, ciętej jej prostokątem: największy zostaje z dotychczasowym id (klucze skanu, wiersze T i zapis innych budynków bez zmian), pozostałe to `<id>/<k>` w chunkach swoich dzielnic; wygląd fasady, wysokość i części z budynku źródłowego, lokale tylko w kawałku, w którym leżą ich punkty. Budynek cięty brzegiem liczy wysokość od stopy LoD1, gdy jego stopa leży niżej, więc dachy kawałków są na jednej wysokości. Kontrola skanu `building-cut-loss` (powierzchnia OSM w dzielnicach minus obrysy w grze, próg 20 m²).

## Niecała: druga surowa dzielnica po pilocie (17.12, w main, zapis z budowy)
- **Wybór:** `niecala`, x −200..100, z 160..790 (0,189 km², 2 × 3 chunki po 150 × 210 m, wiersze na krawędziach Doliny Czechówki z 370 i 580), wklęsły narożnik na zachód od doliny i na północ od Krakowskiego: 3 Maja, Cicha, Chmielna i kliniki przy Staszica, w dół Niecałą i Dolną 3 Maja do alei Solidarności (163 budynki w wyciągu z marginesem, wśród nich Pałac Zylbera, Dwór Chrzanowskich, dom zakonny Szarytek). Dwa szwy naraz jak Podwale, a mapa staje się zwartym prostokątem x −200..1120, z −240..790. Środki chunków w nowych kaflach −1_1 i −1_2. Gęstość z LoD1 przed pobraniem (budynki w prostokącie, pokrycie): Niecała 90, 17,5%; odrzucone na ten etap: północ doliny i Podzamcza z 790 (99, 18,9%, pas 1 km), wschód od Podwala i Podzamcza od x 1120 (46 budynków na 0,31 km², rzadki), południe Starego Miasta i Podwala (81), południe Krakowskiego (79, szersze ulice) i zachód Krakowskiego (81, 31,8%, najgęstszy).
- **Deklaracja:** ten sam zestaw plików rekordów per dzielnica co Podwale (krok 2 „Następnych kroków” wciąż otwarty) i 3 testy z listą dzielnic; komórki w `docs/mapa-pokrycie.json`.
- **Czasy (maszyna agentów, obciążenie 17–45):** `osm:fetch --only=niecala` 194 s (2 kafle OSM, NMT 435 × 750 m); ortofoto 187 s, trzy naloty bez pustych komórek (dla dwóch komórek bieżący nalot z usługi standardowej), pokrycie 6 s; NMPT 335 s w trzech przebiegach (8 kafli, 4 z pamięci podręcznej po sąsiadach, dwa zerwane połączenia po ponowieniu), wyciąg 2 s. Dane w drzewie 1,2 MB.
- **Tablice (gałąź `lublin-niecala` na `lublin-podwale`):** `map:przelicz` 452 s (osm:build 74, bake:terrain 90, osm:props 48, map:bake 91, bake-fixpoint 81, test tablic 68, bez zmiany oczekiwań); dwa nowe kafle 0,36 MB (gzip 0,10), `public/map` 6,61 → 7,37 MB, bo jak w dolinie i na Podwalu przepisane są kafle wszystkich dzielnic (`reach:equal` 84 różnic, meble i latarnie w każdym chunku); mapa 1,36 → 1,55 km². Tablice czekają na zgodę użytkownika przed PR-em.
- **Pomiary (`lublin:pomiary --ref lublin-podwale`):** lokalność `generate-local.ts niecala` 45 s, 6 z 6 chunków jak całe miasto (jednostka z Krakowskim i doliną); `ring:edge` 0 braków (wiersze `CONTENT_REACH` refu 112); sterta bez `release` 263,6 → 271,3 MB (kafle po drodze 24 → 26), z `release` 241,4 → 246,7 MB; czasy sesji przy obciążeniu 17–45 to szum.
- **Skan (pełny, 192 s):** +981, −64 (`GLITCH_BASELINE=accept`); w Niecałej 928 do oceny kuratora (ground-strip-gap 273, landuse-bare 144, kerb-gap-bare 101, bare-on-cover 89, sidewalk-gap 62, canopy-without-tree 55); poza nią 53 w pasie Krakowskiego z 150..160 i doliny x 100..110 albo przesunięte o 1–3 m na ulicach przez szew (krawędź, do scalenia, decyzja 4.12). `building-cut-loss` bez nowych kluczy.

## Chopina: następna dzielnica od centrum (18.12, w main, zapis z budowy)
- **Wybór (zasada „od centrum”, decyzja użytkownika 17.12, Zalew Zemborzycki ciągiem dzielnic bez priorytetu kierunku):** `chopina`, x −500..−200, z −270..160 (0,129 km², 2 × 2 chunki po 150 × 250/180 m, wiersze na krawędzi Krakowskiego z −20), zachodni koniec Krakowskiego Przedmieścia z Chopina, Ogrodową, Ewangelicką, Karłowicza i Spokojną. Odległość od Placu Litewskiego (początek układu, `LUBLIN_ANCHOR`): najbliższy punkt 200 m, środek 354 m. Kandydaci przy obecnym zasięgu (BDOT10k `OT_BUBD_A`, środki budynków): południe Krakowskiego x −200..130, z −570..−270 (270 m i 421 m, 87 budynków), zachód Niecałej x −500..−200, z 160..790 (256 m i 590 m, w kolejce po scaleniu Niecałej, PR #1843), południe Starego Miasta (519 m i 724 m), północ doliny i Podzamcza (796 m), wschód Podwala (1120 m). Sąsiedztwo: jeden szew z Krakowskim (430 m), narożnik Niecałej. Środki chunków w nowych kaflach −2_−1 i −2_0, więc żaden kafel obecnych dzielnic nie dostaje chunka. Podwale scalone (#1809), więc dokończenie go nie było mniejszym krokiem.
- **Czasy (maszyna agentów):** `osm:fetch --only=chopina` 71 s (2 kafle OSM, NMT 427 × 550 m), ponowne z `--refresh` po zmianie nazwy ok. 2 min; NMPT `nmpt-fetch --only` 192 s za 6 kafli (5 pobranych, ok. 35 s na kafel), wyciąg 2,5 s; ortofoto `orto/src/fetch.ts --only chopina` 106 s, trzy naloty bez pustych komórek (nalot 2025-04 tylko w rozdzielczości standardowej), pokrycie 3,6 s. Punkty miasta pominięte jak w dolinie i na Podwalu.
- **Tablice (gałąź `lublin-chopina`, osobny commit):** `map:przelicz` 455 s (osm:build 72, bake:terrain 79, osm:props 47, map:bake 118, punkt stały 82, test tablic 56); dwa nowe kafle 0,74 MB (gzip 0,20), `public/map` 6,63 → 7,37 MB, mapa 1,36 → 1,49 km²; 96 budynków, 34 odcinki ulic (12 nazw), 4 chunki. Budynki z brzegu (G-556) Cicha 6, Cicha 8 i w980143453 przechodzą z Krakowskiego, Pałac Morskich jest cały. Cztery kładki OSM 2–3 m dokładają pomosty (17 → 21). Złote hashe bez zmian. Tablice czekają na zgodę użytkownika przed PR-em.
- **Skan:** pełny (rodzaje `contract-*` w `scan:tiles` padają jak przy Podwalu) +1060, −28; w Chopinie 1034 w 34 rodzajach do oceny kuratora (landuse-bare 296, kerb-gap-bare 168, ground-strip-gap 166, bare-on-cover 161), poza nią 26 na pasie Krakowskiego przy szwie i na brzegu z 160 (krawędź, do scalenia, decyzja 4.12).

## Dane do budowy (22.12)

### Stan na main
- **Mapa:** osiem dzielnic. Import Doliny Czechówki (#1771), Podwala (#1809), Niecałej (#1843) i Chopina jest w main. Kafle, id per kafel, manifest pobrań (#1745) i skan per kafel działają.
- **Cztery nowe dzielnice są puste:** zero spotkań (`ENCOUNTERS`), zero miejsc zleceń (`CONTRACT_SITES`), karty lokacji to szkice.
- **Rozrost stoi** (decyzje użytkownika 20.12 i 22.12). Magazyn wyciągów (E3b, E3c) czeka do ok. 10 km².
- **Warunki wznowienia**, wszystkie naraz: (1) grunt Starego Miasta skończony, czyli przełączony na graf (ADR-0104 E4c); (2) import naprawiony, etapy N1 i N2 niżej; (3) cztery sceny i cztery zlecenia w main. To warunki z decyzji 22.12. Przegląd zaleca jeszcze dwa: (4) G-1752 naprawione, powrót patrolu do 300 s; (5) import nie dodaje nowych rodzajów wpisów w skanie.

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| D0 | Pełne karty czterech dzielnic: frakcja, mieszkańcy, światło, nazwy 2077 | M | kurator | `docs/lokacje/dzielnica-*.md`, `docs/narrative/lublin-names.md` |
| D1 | Niecała: scena i zlecenie | M | D0 | patrz niżej |
| D2 | Chopina: scena i zlecenie | M | D0 | jak wyżej |
| D3 | Dolina Czechówki: scena i zlecenie | M | D0 | jak wyżej |
| D4 | Podwale: scena i zlecenie | M | D0 | jak wyżej |
| N1 | Numery ulic i ruchu liczone w kaflu | M | nic | `tools/osm-import` (`chainRefs`, sieć ruchu), wszystkie kafle raz |
| N2 | Dzielnica zgłaszana w jednym miejscu w narzędziu i jednym w sim, reszta z wartości domyślnych | M | N1 | `config.ts`, `world-map.ts`, dziś 11–13 plików z rekordem per dzielnica |
| N3 | G-1752: powrót patroli do 300,25 s po rozroście mapy. Dwa sposoby zmierzone 20.12 zawiodły: strefy zamieszkania (385,6 i 434,5 s) i komórki do Zamojskiej i Unii (377,2, 391,4 i 426,4 s). Czeka na odpowiedź użytkownika (31.12); zalecenie: skrócić rewiry, limit 5 minut zostaje | M | odpowiedź użytkownika; potrzebne dopiero przy wznowieniu rozrostu | `packages/sim/src/world/police-*`, test `police-over-tiles` |
| N4 | Punkty miasta i ortofotomapa doliny per dzielnica | S | N1 | `tools/osm-import`, `tools/orto` |

Każdy PR D1–D4 dotyka: `packages/sim/src/content/{encounters,encounter-rewards,contract-plans,district-bands}.ts`, `packages/core/src/contracts/contracts.ts`, `packages/narrative/ink/{pl,en}`, `i18n/{pl,en}`, `changelog.d/`. Test `wave2-encounters.test.ts` wymaga dziś w dzielnicy zera albo 3–5 spotkań, więc D1 zmienia go na „co najmniej jedno” dla czterech nowych dzielnic.

### Cztery sceny
Scena to krótkie spotkanie w ink (ADR-0032), raz na grę, promień 4 m. Imiona nie występują w grze. Punkty to propozycje z danych OSM i obrysów main: do najbliższego budynku jest co najmniej 6 m, meble i auta sprawdza pierwszy krok PR-a.

| Dzielnica | Miejsce i punkt | Godziny | Co się dzieje | Skutek |
|---|---|---|---|---|
| Niecała | „Kolejka po numerek”: schody na końcu ulicy Niecałej (w178280126), (8; 333), między Wydziałem Organizacji a Urzędem Pracy, pod muralem (−0,7; 334,4) | 5–9 | Fumi trzyma miejsce w kolejce po pracę na dziś i chce je sprzedać. Algorytm wydaje numerki, a ostatni jest zawsze o jeden za mały | kupić miejsce i oddać komuś, namówić Fumi, żeby został, albo podejrzeć listę; +1 u mieszkańców, plotka o klinice, która prowadzi do zlecenia |
| Chopina | „Żywe kwiaty”: targ Murek Kwiatowy (w893952119), (−315; −42) | 8–18 | Wakana sprzedaje ostatnie prawdziwe kwiaty. Sztuczne bierze od niej Takumi z Rynku | kupić kwiat (przedmiot bez wpływu na walkę), zapytać o Takumiego; kto dał kwiat Mei, słyszy tu inne zdanie |
| Dolina Czechówki | „Rzeczy nieodebrane”: przed Archiwum Pamięci, czyli gmachem w439892391 nad doliną, (431; 284) | 21–3 | Sumi, nocna sprzątaczka archiwum, wynosi pudło nieodebranych wspomnień. Jedno ma numer podobny do numeru Seki | wziąć, zostawić, odnieść; nic nie zdradza z wątku głównego, dopisuje zdanie w telefonie |
| Podwale | „Pismo ręczne”: pod tablicą szkoły (783,2; 54,7), punkt (785; 53) | 18–22 | Tadashi po godzinach uczy dorosłych pisać ręcznie, bo kartki żaden skaner nie czyta | podpisać się ręcznie, ostrzec przed patrolem albo donieść; ślad zostaje na murze |

### Cztery zlecenia
Każde to istniejący rodzaj zlecenia w nowym miejscu, żeby nie dokładać mechaniki. Trafia do stałej puli zleceniodawcy.

| Dzielnica | Zlecenie | Miejsce (`ContractSiteId`) | Zadanie | Liczby |
|---|---|---|---|---|
| Niecała | Kaito, `delivery`: „Lek do kliniki” | `niecala_clinic`, parking przy klinikach (w1283047048), (−22; 208) | zanieść chłodzoną paczkę, zanim się ogrzeje; bez walki | 468 m w linii prostej od Neon Koi; limity 215, 280 i 345 s, zapłata 400, 325 i 250 jak przy trzech dzisiejszych limitach |
| Chopina | Kaito, `eliminate`: „Komornik po godzinach” | `chopina_lot`, parking za sądami (w232634882), (−309; −166) | cel i ochrona przy aucie, nocą pusto | pas dzielnicy 1–8, 2–3 cele jak dziś |
| Dolina Czechówki | Hana, `retrieve`: „Skrzynka pod kładką” | `czechowka_footbridge`, przy kładce nad Czechówką (w1255384597), (279; 450) | odebrać skrzynkę ekipie Hebi na dnie doliny | pas 10–20, ekipa ze wzoru `crewOf` |
| Podwale | Genzō, `hack`: „Lista z granicy” | `podwale_border`, terminal przy ścianie placówki straży (w231832065), (835; −167) | utrzymać połączenie i skreślić nazwiska uciekinierów z listy | pas 5–20, fala jak na nabrzeżu, dojście ochrony od (856; −188) |

### Wartości
| Co | Wartość | Źródło |
|---|---|---|
| Scena i zlecenie na dzielnicę | po jednej i jednym | decyzja użytkownika 22.12 |
| Pasy trudności | 10–20, 5–20, 1–20, 1–8 | `district-bands.ts` |
| Limity dostawy na Niecałą | 215, 280, 345 s | propozycja: droga ok. 640 m (468 × 1,3) sprintem 5,95 m/s (3,5 × `SPRINT_MULTIPLIER` 1,7) trwa 108 s; dzisiejsze 50, 65 i 80 s to 2–3,2 czasu sprintu (25 s, `contracts.ts:234`) |
| Zapłata za tę dostawę | 400, 325, 250 | te same kwoty co dziś; wzór `deliveryBase` (`200 + (90 − limit) × 5`) przy 215 s dałby −425, więc D1 liczy zapłatę z numeru limitu |
| Odstęp od zleceniodawcy | ponad 25 m | ADR-0110 |

### Test przyjęcia
- **D1–D4, scena:** testy `wave2-encounters` (otwarty teren, własna dzielnica, godziny), dojście pieszo z głównej osi dzielnicy, oba języki; sprawdzone na 10 ziarnach.
- **D1–D4, zlecenie:** `contract-variation` (miejsca ochrony, zasadzki i sobowtóra na otwartym gruncie), poziom z pasa dzielnicy, przejście od przyjęcia do zapłaty w teście bez renderera. Dziś pada, bo takich miejsc nie ma.
- **D1, dostawa:** bot biegnący chodnikami mieści się w najkrótszym limicie na 10 ziarnach z zapasem co najmniej 30%.
- **N1:** import jednej próbnej komórki zmienia tylko jej kafle i kafle sąsiadów (dziś 56 plików, także Nabrzeża).
- **N2:** nowa dzielnica to jeden wpis w `config.ts` i jeden w sim, bez zmian w innych plikach kodu.
- **N3:** najdroższa droga patrolu do 300,25 s na mapie z próbną dzielnicą `narutowicza` (na gałęzi było 389 s).

### Przypadki brzegowe
- **Wczytanie w połowie zlecenia:** tak jak w obecnych miejscach, plan odtwarza się z id zlecenia; skrzynka i terminal wracają na swoje miejsce.
- **Śmierć:** zlecenie zostaje, limit dostawy liczy się dalej.
- **Auto i odległość:** paczkę wolno wieźć autem; terminal i skrzynka stoją poza pasem ruchu; ekipa powstaje po wczytaniu kafla, a znacznik na mapie działa od razu.
- **Słaby telefon:** ekipy najwyżej 4 osoby (5 przy `hack`), bez nowych świateł z cieniem.

### Zapis i złoty hash
- Id miejsca zlecenia jest w zapisie jako tekst (`validate-contract.ts`), a nowe wartości nie wymagają migracji. Starsza wersja gry nie wczyta zapisu z nowym miejscem, jak przy każdej nowej treści.
- `eliminate` losuje miejsce z listy, więc szóste miejsce zmienia losowania i dwa testy (`m1-domain`, `w5-street-balance`). `retrieve`, `hack` i `delivery` dostają losowanie miejsca na końcu, po dotychczasowych, żeby ekipa i zapłata się nie zmieniły.
- Złoty hash podłogi testowej liczy mały świat bez zleceń, więc nie powinien się zmienić. Gdy zmieni go przyjęte zachowanie, wolno go podnieść bez pytania: ręcznie, po przyjęciu przez weryfikatora, z przyczyną w commicie (użytkownik, 23.12).

### Czego nie wiadomo
- Jak krótkie muszą być rewiry, żeby każdy powrót zmieścił się w 300,25 s: pomiar w N3 po odpowiedzi użytkownika. Dzisiejszej mapy to nie dotyczy.
- Nazwy instytucji: w grze stoją nazwy zmyślone (Archiwum Pamięci, Straż Graniczna Tessen), prawdziwe zostają tylko w kartach i tu.
- Karta Chopina mówi o cmentarzu ewangelickim przy Lipowej, a dane mają go przy Ewangelickiej, wokół kościoła (w291214071, (−321; 6)): prostuje kurator w D0.
