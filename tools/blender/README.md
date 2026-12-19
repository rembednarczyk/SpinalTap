# Detal pomieszczeń z Blendera (ADR-0098)

Modele rzeczy z inwentarzy kart pomieszczeń (`docs/pomieszczenia/`), budowane skryptami w Blenderze bez okna. Wynik trafia do `packages/app/public/city/room-detail-props.glb`.

- `shapes.py`: biblioteka kształtów we współrzędnych gry (x w bok, y w górę, z przód modelu, metry, stopa na y = 0). Gra jest lewoskrętna jak Babylon, a Blender i glTF prawoskrętne: `Model` odbija x przy przejściu do Blendera i odwraca ściany, więc x modelu to x świata przy obrocie 0 (bez tego model w grze wychodził lustrzany). Zawiera pudła z fazkami, walce, rurki między punktami, bryły obrotowe z profilu i płaskie czworokąty. Każda ściana ma rolę palety zestawu miasta (`tools/city_kit_palette.py`) jako nazwę materiału.
- `rooms/<pomieszczenie>.py`: modele jednego wnętrza według jego karty (`MODELS`: funkcje zwracające `shapes.Model`). Model stoi w ramce bryły symulacji, którą rysuje.
- `props/<plik>.py`: modele, które nie są detalem pomieszczenia, tylko rekwizytem stawianym przez silnik tam, gdzie kładzie go symulacja (`props/loot.py`: torba na wynos łupu, ADR-0119 E3 cz. 4, plik `loot-props.glb`, rysuje ją `packages/engine/src/renderer/loot-takeaway.ts`). Ten sam `MODELS` i `FILE`, bez klucza w `ROOM_DETAIL_SHAPES`.
- `build.py`: buduje wszystkie modele i eksportuje jeden glTF.
- `../city_blender.py`: uruchamia `build.py`, wypieka role na UV palety i zapisuje plik rekwizytów z `extras` {size, styles}.

Przebudowa: `python3 tools/city_blender.py packages/app/public/city` (wymaga `blender` na ścieżce i `numpy`; Blender 4.0 i `python3-numpy` z apt instaluje skrypt startowy środowiska chmurowego, od 17.12). Te same skrypty dają ten sam plik: bez losowości, warianty z `hashf`.

Nowy model:
1. Dopisz go do karty pomieszczenia (inwentarz docelowy, źródło: Blender).
2. Dodaj funkcję do `rooms/<pomieszczenie>.py`.
3. Dodaj klucz na końcu `ROOM_DETAIL_SHAPES` (`packages/core/src/world/room-detail.ts`).
4. Postaw model w grze jako rekwizyt `room-detail` (np. `packages/sim/src/content/koi-detail.ts`). Bryła, którą rysuje, dostaje `scenery`.
5. Przebuduj plik, potem `pnpm rooms:write`.

## Auta z plików wyglądu (ADR-0058, decyzja użytkownika 17.12)

Zbliżenia Porsche 930 i Datsuna 240K GT (`veh-porsche-hi.glb`, `veh-datsun-hi.glb`) piecze `tools/city_vehicle_looks.py` jak dotąd, a radiowozu Tessena (`veh-tessen-hi.glb`) `tools/city_vehicle_hover.py` (gondole kształtuje meshoptimizer, opcja `meshopt`, AO w całą skórę przez `darkened`), a dwa kroki robi Blender bez okna (`tools/city_vehicle_blender.py`, opcje `hi.blender`, `hi.ao` i `hi.flat_cells` wyglądu w `tools/city_vehicle_look_table.py`):

- `decimate.py`: upraszczanie części nadwozia (kolaps krawędzi, modyfikator Decimate) z zachowaniem szwów UV i normalne z uproszczonej powierzchni, gładkie do 35° i rozcięte powyżej (auto smooth). Wcześniej meshoptimizer niósł normalne źródła przez kolapsy: w pliku przed zmianą róg co piątego trójkąta lakieru i co drugiego plastiku miał normalną odchyloną od ściany o ponad 60°, a pasma cieniowania toon rysowały to jako poszatkowane łaty. Blender działa tu na jednym wątku z ustalonym układem pamięci (`setarch -R`): przy remisach kolaps wybiera kolejność za alokacjami, więc pod obciążeniem jedna część na ok. 200 wychodziła inaczej. Trójkąty niższe niż 0,1 mm wypadają (plik zaokrągla wierzchołki do 0,1 mm, ich ściany obracały się dowolnie). Datsun (`flat_cells`, komórki płaskie): rogi jednego miejsca w jednej komórce dostają wspólne UV, inaczej interpolowane UV dzieliły wierzchołki.
- `bake_ao.py`: okluzja otoczenia (Cycles, 64 próbki, zasięg 0,5 m, ziemia na y = 0) pieczona w UV źródła lakieru i plastików (unikalne: 0,2 i 2,9 % tekseli dwa razy) i mnożona w ich tekstury, zanim trafią do komórek skóry. Skóra ma ten sam rozmiar (2048), gra nie płaci nic. Datsun bez AO: UV jego źródła nakładają się (92 % tekseli lakieru).

Wejście i wyjście to tablice numpy (`.npz`), więc ten sam Python co reszta narzędzia (Blender 4.0 z `python3-numpy`). Przebudowa: `python3 -I tools/city_kit.py --looks DIR --out packages/app/public/city/vehicles`; dwa przebiegi dają te same bajty.

## Drony miejskie (ADR-0058 etap 7, decyzja użytkownika 17.12)

`tools/city_drone_rotors.py` daje płatowiec drona przez ten sam `decimate.py` (część po części, budżet według pola, normalne do 35°) i wycina wirniki wentylatorów (łopaty i piasta) jako ostatnie wierzchołki modelu z osią w `extras.rotors`; silnik je obraca (`drone-rotors.ts`). Przebudowa: `python3 -I tools/city_kit.py --drones DIR --out packages/app/public/city`; dwa przebiegi dają te same bajty.

## Postacie z sześciu widoków (ADR-0132)

`characters/`: sześcian widoków (sześć kamer ortograficznych w sześcianie 2,0 m), referencje z `views.svg` albo z modelu, maski modelu, IoU w procentach i odległość konturów w milimetrach na widok, arkusz nakładek i `scene.blend` z obrazami na ścianach. Opis i konwencje w `characters/README.md`, prowadzenie w umiejętności `generator-postaci`. Te same wejścia dają te same bajty raportu, masek i arkusza.
