# Dane mapowe: źródła i licencje

Surowe dane, z których `tools/osm-import` generuje Lublin 2077 (ADR-0042). Pobiera je `pnpm osm:fetch`, a `pnpm osm:build` generuje z nich offline `packages/sim/src/content/lublin/*.generated.ts`.

## OpenStreetMap

- **Pliki:** `data/osm/<dystrykt>.json`, `data/osm/points/hydrants.json` (hydranty `emergency=fire_hydrant` z tych samych prostokątów, `pnpm osm:hydrants`, bo wyciągi dystryktów trzymają tylko nazwane punkty), `data/osm/points/entrances.json` (wejścia i drzwi `entrance=*`, `door=*`, `pnpm osm:entrances`, bo wyciągi nie trzymają tagów węzłów obrysów), `data/osm/points/furniture.json` (meble i drzewa: `natural=tree`, ławki, kosze, stojaki, automaty, paczkomaty, słupki, słupy ogłoszeniowe, latarnie i hydranty, z surowych kafli `pnpm osm:fetch`, posortowane po id węzła) i `data/osm/points/trees.json` (tagi `genus`, `species`, `taxon`, `leaf_type` drzew planu, które mają rodzaj lub gatunek, z `api/0.6/nodes` po id, `pnpm osm:trees`).
  - Wyciąg z `api.openstreetmap.org/api/0.6/map` dla prostokątów dystryktów z marginesem 40 m.
  - Bez metadanych edycji (wersja, autor, zestaw zmian, czas) i bez elementów, których generator nie czyta (trasy, granice, zakazy skrętu).
  - Bez części tagów (notatki, źródła, adresy WWW, telefony, godziny otwarcia).
- **Licencja:** © OpenStreetMap contributors, dane dostępne na licencji Open Database License (ODbL) 1.0: https://www.openstreetmap.org/copyright, https://opendatacommons.org/licenses/odbl/1-0/.
- **Baza pochodna:** wyciągi w `data/osm/` i wygenerowane tabele `packages/sim/src/content/lublin/*.generated.ts` są bazą danych pochodną od OpenStreetMap. Podlegają ODbL 1.0: kto je rozpowszechnia, musi zachować tę atrybucję i udostępnić je (albo sposób ich odtworzenia, czyli to narzędzie i te pliki) na tej samej licencji.
  - Gra, która je wyświetla, jest „Produced Work” w rozumieniu ODbL i wymaga atrybucji „© OpenStreetMap contributors” (README, napisy w menu tytułowym).

### Obszary chronione panoramy megabloków (ADR-0067)

- **Plik:** `packages/engine/src/renderer/mapcity/skyline-protected.ts`.
  - Obrysy dróg w40049437 (Stary cmentarz żydowski), w792467989 i w180729831 (Nowy cmentarz żydowski, z zatrawioną częścią) i w174005440 (Ogród Saski) oraz oś relacji r7577565 (Bystrzyca, ok. 5 km wokół centrum, uproszczona do ok. 4 m).
  - Pobrane z Nominatim (`nominatim.openstreetmap.org`, `polygon_geojson`) 1 listopada 2026 i rzutowane jak w `tools/osm-import` (od `LUBLIN_ANCHOR`).
  - Generator układu megabloków (`skyline-layout-gen.ts`) trzyma wieże z dala od tych miejsc.
- **Licencja:** jak wyżej, © OpenStreetMap contributors, ODbL 1.0; plik jest bazą pochodną.

## Teren: NMT GUGiK

- **Pliki:** `data/terrain/<dystrykt>.json` (nagłówek) i `data/terrain/<dystrykt>.bin` (wysokości).
  - Numeryczny Model Terenu o oczku 1 m z lotniczego skanowania laserowego.
  - Pobrany przez WCS `DTM_PL-KRON86-NH_TIFF`, układ PUWG 1992 (EPSG:2180), wysokości normalne PL-KRON86-NH.
  - Przechowywany jako mozaika 1 m na dystrykt: uint16 little-endian, decymetry ponad 100 m (wartość × 0,1 + 100), 0 oznacza brak danych.
- **Źródło:** Główny Urząd Geodezji i Kartografii (geoportal.gov.pl), NMT.
  - Dane udostępniane bezpłatnie do dowolnego celu (art. 40a ustawy Prawo geodezyjne i kartograficzne).

## Teren zapasowy: EU-DEM

- **Pliki:** `data/terrain/<dystrykt>.eudem.json`, tylko gdy NMT jest niedostępny.
  - Pobiera je `pnpm osm:fetch --eudem` z `api.opentopodata.org`.
  - Obecnie nieużywane: wszystkie dystrykty mają NMT.
- **Źródło:** EU-DEM v1.1, Copernicus Land Monitoring Service, Europejska Agencja Środowiska. Produced using Copernicus data and information funded by the European Union.

## Ortofotomapa PZGiK: pokrycie terenu (ADR-0077)

- **Pliki:** `data/orto/<obszar>.cover.png`, `data/orto/<obszar>.cover.json` i `data/orto/sources.json`.
  - Raster klas pokrycia co 0,5 m w układzie gry, paleta 4-bitowa: brak zdjęcia, zieleń, jasna nawierzchnia, asfalt, cień, nieznane. Obok nagłówek rastra.
  - Manifest: usługi i warstwa, arkusze i daty nalotów, data pobrania, progi i wersja klasyfikatora.
  - Wynik pochodny klasyfikacji kolorów ortofotomapy (`tools/orto`). Surowe zdjęcia zostają w pamięci podręcznej narzędzia, poza repozytorium.
  - Pobrane przez WMS `PZGIK/ORTO/WMS/HighResolution` (obraz bieżący) i `PZGIK/ORTO/WMS/StandardResolutionTime` (naloty archiwalne, parametr `TIME`), warstwa `Raster`, EPSG:2180. Daty nalotów ze skorowidza `SkorowidzeWgAktualnosci`.
- **Źródło:** Główny Urząd Geodezji i Kartografii, państwowy zasób geodezyjny i kartograficzny (geoportal.gov.pl), ortofotomapa.
  - Dane udostępniane bezpłatnie, do dowolnego wykorzystania (art. 40a ustawy Prawo geodezyjne i kartograficzne).
  - Regulamin: https://www.geoportal.gov.pl/pl/o-geoportalu/regulamin/

## Budynki 3D i BDOT10k: GUGiK (ADR-0077)

- **Pliki:** `data/gugik/` (wyciągi pochodne dla całego miasta, kafle 1 km w układzie gry; format w `data/gugik/index.json`), manifest paczek `data/gugik/sources.json` (adres, data pobrania, `Last-Modified`, rozmiar, sha256) i próbki `tools/gugik/test/fixtures/*.gml` (Collegium Maximum).
  - Modele 3D budynków LoD1 (stan 2024, `measuredHeight`): `opendata.geoportal.gov.pl/InneDane/Budynki3D/LOD1/2024/06/0663.zip`.
  - Modele 3D budynków LoD2 (CityGML 2.0, stan 2017, kształty dachów): `opendata.geoportal.gov.pl/InneDane/Budynki3D/LOD2/0663_gml.zip`.
  - Baza Danych Obiektów Topograficznych BDOT10k powiatu 0663 (GeoPackage): `opendata.geoportal.gov.pl/bdot10k/schemat2021/GPKG/06/0663_GPKG.zip`; w wyciągu `bdot.json` tylko linie ścian oporowych, umocnień brzegu, murów historycznych, ekranów akustycznych i żywopłotów; w `jezdnie.json` jezdnie z szerokością (`OT_SKJZ_L`, `pnpm gugik:roads`); w `przystanki.json` przystanki autobusowe i trolejbusowe (`OT_OIKM_P`, wersja obiektów do 31.12.2023, paczka z 3.10.2026 pobrana 11.11.2026, `pnpm gugik:stops`).
  - Pobiera je `pnpm gugik:fetch` do pamięci podręcznej poza repo (`${XDG_CACHE_HOME:-~/.cache}/seki-gugik`), wyciągi tworzy `pnpm gugik:extract`. Surowe paczki nie trafiają do repo.
  - Cieki BDOT10k na powierzchni przy mapie (`OT_SWRS_L`, `OT_SWRM_L`, z szerokością) w `cieki.json` (`pnpm gugik:waterways`); mały ciek OSM narysowany obok koryta bierze z nich przebieg (`tools/osm-import/src/bdot-waterways.ts`).
- **Źródło i licencja:** Główny Urząd Geodezji i Kartografii (geoportal.gov.pl), dane na licencji Creative Commons Uznanie autorstwa 4.0 (CC BY 4.0): https://creativecommons.org/licenses/by/4.0/.
  - Wyciągi są przetworzone: współrzędne przeliczone z PUWG 1992 (EPSG:2180) do układu gry, obrysy zaokrąglone do 0,1 m, wysokości dachów liczone z powierzchni LoD2.
  - W grze: `pnpm osm:build` bierze z LoD1 wysokość okapu budynków bez wysokości w OSM (`tools/osm-import/src/lod1-heights.ts`, ADR-0077 krok 3), a z LoD2 okap, kalenicę i kształt dachu budynków bez tagów dachu w OSM (`tools/osm-import/src/lod2-roofs.ts`, krok 4), więc tabele `packages/sim/src/content/lublin/*.generated.ts` są też pochodną LoD1 i LoD2.
  - Przystanki BDOT10k bez słupka OSM w 15 m (ani słupka tej samej nazwy w 60 m) dochodzą do słupków przystanków w kaflach mapy (`busStops`), a słupek OSM na jezdni bierze pozycję z BDOT10k (`tools/osm-import/src/bus-stops.ts`, decyzja 17.12).

## Rejestr zabytków: NID (G-2253)

- **Plik:** `data/nid/register.json`: domy z rejestru zabytków, których OpenStreetMap nie oznacza (`houses`), i wątpliwe (`doubtful`). Zapisany jest identyfikator domu, numer wpisu, numer obiektu, adres i sposób dopasowania, bez obrysów.
- **Źródło:** Narodowy Instytut Dziedzictwa. Obrysy i numery wpisów z usługi WMS „Rejestrowe Zabytki Nieruchome” (`usluga.zabytek.gov.pl/INSPIRE_IMD`, `GetMap` w SVG i `GetFeatureInfo`, 29.12.2026), adresy z mapy albo, gdy mapa ich nie ma, z „Rejestr zabytków nieruchomych, woj. lubelskie”, stan na 30.06.2026, plik z 13.08.2026 (nid.pl).
- **Warunki użycia:** usługa WMS nie podaje ograniczeń (puste pole `AccessConstraints` w `GetCapabilities`, 29.12.2026); warunków ponownego użycia na stronie nid.pl nie potwierdzono. Podajemy źródło i datę pobrania.
- Numer Krakowskiego Przedmieścia 49 różni się między źródłami NID (usługa A/1054, wykaz A/1059, ta sama data 7.02.1992); w pliku jest numer z wykazu.

## Drzewa 3D: GUGiK (decyzja 18.12)

- **Pliki:** `data/gugik/drzewa/<dystrykt>.json`: drzewa nad prostokątem dystryktu z marginesem 3 m, w wierszu miejsce pnia w układzie gry, wysokość nad terenem i zasięg korony (m, zaokrąglone do 0,1 m). Tworzy je `pnpm gugik:drzewa` (`tools/gugik/src/trees*.ts`) z paczki w pamięci podręcznej poza repo (`${XDG_CACHE_HOME:-~/.cache}/seki-gugik/drzewa/0663.zip`, ok. 1,9 GB). Surowa paczka nie trafia do repo.
  - Modele 3D drzew LoD1 (CityGML 2.0, stan 2023, z chmury punktów), powiat 0663: `opendata.geoportal.gov.pl/InneDane/Drzewa3D/LOD1/2023/06/0663.zip`.
- **Źródło i licencja:** Główny Urząd Geodezji i Kartografii (geoportal.gov.pl), dane na licencji Creative Commons Uznanie autorstwa 4.0 (CC BY 4.0): https://creativecommons.org/licenses/by/4.0/.
  - Wyciągi są przetworzone: współrzędne przeliczone z PUWG 1992 (EPSG:2180) do układu gry, z pary obiektów drzewa (korona i pień) tylko miejsce pnia, wysokość i zasięg korony.
  - W grze: `pnpm osm:props` bierze wysokość drzewa GUGiK w promieniu 3 m od drzewa gry bez wysokości w OSM (`tools/osm-import/src/tree-heights.ts`), więc warstwy `props` kafli `packages/app/public/map` są też ich pochodną. GUGiK nie dodaje ani nie usuwa drzew gry.

## Powierzchnia: NMPT GUGiK

- **Pliki:** surowego NMPT nie ma w repo. Trafiają do niego tylko wartości pochodne:
  - `data/gugik/nmpt/<dystrykt>.json` (nagłówek) i `.bin`: wysokość nad terenem (NMPT − NMT z `data/terrain`) w siatce 1 m PUWG 1992 nad prostokątem dystryktu z marginesem 10 m, w każdym oczku najwyższe z czterech oczek 0,5 m, jeden bajt w krokach 0,2 m (255 to brak danych). Tworzy je `pnpm gugik:nmpt` (`tools/gugik/src/nmpt*.ts`; kafle 250 m pokrycia `DSM_PL-EVRF2007-NH`, późniejszego nalotu, w pamięci podręcznej poza repo; wysokości przesunięte o 0,15 m do układu PL-KRON86-NH terenu). Z nich `pnpm osm:props` bierze wysokości drzew (`tools/osm-import/src/tree-heights.ts`, audyt ADR-0077, luka 4);
  - wierzchy budynków `SURFACE_TOPS` w `tools/osm-import/src/corrections-surface.ts` (G-708, T-269), mierzone ręcznie;
  - tabele kontroli skanu `tools/glitch-scan/test/surface-heights.ts` i `landmark-heights.ts` (mediany, okapy i kalenice jako world y).
  - Numeryczny Model Pokrycia Terenu o oczku 0,5 m z lotniczego skanowania laserowego, pobrany przez WCS `DSM_PL-KRON86-NH` (wartości ręczne) i `DSM_PL-EVRF2007-NH` (`data/gugik/nmpt`), układ PUWG 1992 (EPSG:2180).
- **Źródło:** Główny Urząd Geodezji i Kartografii, państwowy zasób geodezyjny i kartograficzny (geoportal.gov.pl), NMPT.
  - Dane udostępniane bezpłatnie do dowolnego celu (art. 40a ustawy Prawo geodezyjne i kartograficzne), jak NMT.
