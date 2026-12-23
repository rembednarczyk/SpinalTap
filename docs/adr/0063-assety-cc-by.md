# ADR-0063: Assety CC-BY 4.0 obok CC0 i paczka od użytkownika

Status: Przyjęty, reguła stała dla nowych assetów CC-BY; etapy paczki są w main, resztki pokoju kapsułowego w `docs/backlog.md`.

## Kontekst
ADR-0058 dopuszcza tylko modele na licencji CC0. Użytkownik przekazał (31.10, folder na Google Drive) sześć modeli ze Sketchfaba, wszystkie na CC-BY 4.0 (licencja i autor zapisane w `asset.extras` pliku glTF):

| Plik | Autor | Rozmiar | Trójkąty | Tekstury |
|---|---|---|---|---|
| `electric_pole.glb` | Just_Eh | 1,2 MB | 18 tys. | brak (16 materiałów) |
| `robotic_animal.glb` | igor.tesV | 7,8 MB | 9,6 tys. | 4 (bez szkieletu i animacji) |
| `cyberpunk_building.glb` | igor.tesV | 25 MB | 11 tys. | 20 |
| `futuristic_compact_room.glb` | igor.tesV | 41 MB | 14 tys. | 19 |
| `hw_4_cyberpunk_sci-fi_building.glb` | Just_Eh | 11,8 MB | 225 tys. | 11 (56 materiałów) |
| `sci-fi_megacity_cluster.glb` | TRYFIELD | 62 MB | 503 tys. | 11 |

Użytkownik zdecydował (31.10): dopuszczamy CC-BY 4.0.

## Decyzja
- **Licencje:** CC0 albo CC-BY 4.0 (od 15.11 także NC i NC-SA, sekcja „Zmiana 15.11”; od 4.12 CC-BY-SA dla modeli, sekcja „Zmiana 4.12”). Inne (płatne, bez licencji) dalej odpadają. Dotyczy modeli, tekstur i dźwięków (ADR-0060 bez zmian w części o głosach).
- **Wyjątek: CC BY 3.0 dla ikon game-icons.net** (decyzja użytkownika 6.11, ADR-0073 etap 2). Tylko ikony z game-icons.net (repozytorium `game-icons/icons`, plik `license.txt`: „Creative Commons 3.0 BY”), tylko jako źródło rysunków ikon przedmiotów w `packages/ui/src/icons/`, zawsze z atrybucją: wpis na ekranie „Autorzy” (sekcja „Ikony przedmiotów”, jeden wiersz na autora z tytułami ikon), wiersz na ikonę w `packages/ui/src/icons/README.md` (tytuł, autor z linkiem, strona ikony, licencja z linkiem, opis zmian) i źródło z sha256 w `tools/assets/sources.json` (`game-icons-<autor>`). Ikony z dopiskiem CC0 w `license.txt` są bez ograniczeń; inne paczki na CC BY 3.0 dalej odpadają.
- **Uznanie autorstwa:**
  - każdy plik CC-BY ma wiersz w README katalogu (`packages/app/public/*/README.md`): tytuł, autor z linkiem, źródło, licencja z linkiem, opis zmian („uproszczony, kolory sprowadzone do palety”);
  - ekran „Autorzy” w menu tytułowym i pauzy czyta listę z jednego pliku danych (`credits`), żeby README i ekran się nie rozjechały; test sprawdza, że każdy plik CC-BY w `public` ma wpis;
  - teksty ekranu przez katalogi i18n (ADR-0056), nazwy autorów i tytuły zostają oryginalne.
- **Źródła:** surowe pliki nie trafiają do repo. `tools/assets/sources.json` dostaje URL pobrania, sha256, autora, licencję i link do strony modelu, a `tools/assets/fetch.mjs` je pobiera (ADR-0058).
- **Dopasowanie do stylu NPR:** tak jak paczki z ADR-0058, modele przechodzą przez `tools/city_kit.py` (albo bliźniacze wejście):
  - kolory z tekstur uśrednione na trójkąt i sprowadzone do palety kitu (ADR-0022); emisja zostaje jako świecenie przez glow;
  - uproszczenie siatki do budżetu: rekwizyt do ok. 1,5 tys. trójkątów, budynek do ok. 8 tys., panorama w kilku LOD-ach;
  - wynik to małe GLB w `packages/app/public/` z kluczem, frontem na +Z, w metrach i z `extras.size`, bez tekstur.
- **Przeznaczenie:**
  1. `electric_pole` i `robotic_animal`: rekwizyty ulic (słupy z kablami nad bocznymi ulicami Podzamcza i Nabrzeża, robopies przy straganach i bramach), pieczone do siatek bloków jak w ADR-0058.
  2. `sci-fi_megacity_cluster`: megawieże na horyzoncie poza danymi Lublina (pierścień panoramy, ADR-0051), tylko daleki LOD, jedna wspólna siatka.
  3. `futuristic_compact_room`: wnętrze kapsułowego mieszkania (kryjówka Seki albo pokój do wynajęcia), z obszarem `INTERIORS` i autozapisem przy wejściu (ADR-0061).
  4. `cyberpunk_building` i `hw_4_cyberpunk_sci-fi_building`: nowe budynki w miejscach, gdzie Lublin 2077 celowo odchodzi od dzisiejszego miasta, np. Alchemia na Placu Ofiar Getta (backlog), po przeglądzie kuratora topografii i z wpisem T-0xx; nigdy w miejsce prawdziwej kamienicy.
- **Etapy (osobne PR-y):** 1) licencje, ekran „Autorzy”, potok i rekwizyty (słup, robopies); 2) panorama megacity; 3) wnętrze kapsuły; 4) budynki (Alchemia).

## Wdrożenie (etap 3, 2.11): pokój kapsułowy przy Jezuickiej
- **Miejsce:** parter kamienicy Jezuicka 14 na Starym Mieście (OSM w66286373, `building=apartments`, 3 kondygnacje), drzwi od ulicy naprzeciw Wieży Trynitarskiej. Wybór z danych: kamienica mieszkalna bez nazwy i bez lokali z OSM, ze ścianą od ulicy prawie równoległą do osi x (wymóg `RoomSite`), co najmniej 5 m głębi, płaskim terenem (1,10–1,20 m) i brukiem przed drzwiami. Pokój jest wycięty w budynku jak klinika i Neon Koi (ADR-0045), bez nowej bryły; fasada wyprostowana na z = −134,5 (T-1xx: wpis w `docs/topografia.md` na gałęzi rejestru).
- **Kryjówka czy pokój:** w backlogu i planach nie ma decyzji o kryjówce Seki, więc to pokój do wynajęcia bez wpływu na fabułę (`interior.capsule`: „Capsule room to let”, „Pokój kapsułowy na wynajem”). Kryjówka (łóżko jako zapis, skrytka) czeka na decyzję użytkownika. Nota (23.11.2026): kapsuła zostaje wnętrzem fabularnym jako kryjówka gracza (decyzja rekomendowana, pod nieobecność, `docs/backlog.md`); łóżko do zapisu i skrytka to dług sceny w `docs/pomieszczenia/capsule.md`. **Decyzja użytkownika 23.12.2026:** kapsuła jest mieszkaniem Seki; projekt w `docs/plany/pomysly-23-12/kapsula.md`, budowa po „pokojach, które pamiętają” (ADR-0099).
- **Model:** `room-props.glb` (`tools/city_room.py`, `city_kit.py --room`): bez okna-kapsuły za ścianą boczną (w kamienicy wychodziłoby do sąsiada, ADR-0061) i płyt pod podłogą, 14 088 → 5 893 trójkątów (budżet wnętrza 8 000), skala 0,2 (3,66 × 2,75 × 4,41 m), kolory z 19 tekstur sprowadzone do palety, pasy światła i ekrany jako `neon-cyan` bez upraszczania. Plik 318 KiB (z 41 MB), odtwarzalny bajt w bajt.
- **Symulacja:** ściany z drzwiami 1,2 × 2,3 m, sufit 2,8 m, podłoga (próg 0,1 m nad brukiem) i trzy bryły mebli z modelu (kuchnia, wnęka z łóżkiem, skrzynia) w nowym polu `ChunkDef.rooms`, z id od `ROOM_ID_BASE` = 4 000 000 poza alokatorem (jak meble ulicy, ADR-0050). Żadne id treści się nie przesunęło: złoty hash determinizmu i schemat zapisu bez zmian. Obszar `capsule` w `INTERIORS` daje autozapis przy wejściu (ADR-0061).
- **Rysowanie:** `engine/.../rooms/`: powłoka z brył symulacji i model w jednej siatce na materiale kitu (1 wywołanie, 2 z G-buforem), bez cienia księżyca i warstwy glow, z ciepłą lampą jako światłem punktowym; włączona tylko do 45 m od pokoju. Bez pliku meble są z prostopadłościanów.
- **Budżety** (`npr-perf`, gałąź na main 2ff5f5c, wywołania / aktywne siatki): reference 193 / 82, krakowskie-tpp 375 / 164, rynek-tpp 232 / 91, podzamcze-tpp 284 / 114, nabrzeze 236 / 102, phone-low 225 / 148, czyli tyle co po etapie 7 ADR-0058; sceny stoją ponad 100 m od pokoju. Migawka NPR bez zmian.
- **Dalej:** okna wnętrza zgodne z fasadą (uzupełnienie ADR-0061, osobny etap dla wszystkich wnętrz), skrzydło drzwi (dziś otwarty otwór), szyld nad wejściem, decyzja o kryjówce Seki.

## Wdrożenie (etap 4, 4.11): Alchemia 2077 na Placu Ofiar Getta
- **Miejsce:** ogrodzony nieużytek OSM w1559354343 (`proposed:landuse=retail`, 4,4 tys. m²) między Świętoduską, Lubartowską i Bajkowskiego, na tyłach Ratusza; w 2077 roku stoi tam food hall z planu spółki Arkady. Celowe odstępstwo T-145 (`docs/topografia.md`). Hala w (421, 45) frontem na SSW do parkingu w173531008 i Ratusza, pięć stoisk w rzędzie wzdłuż zachodniego płotu witrynami do Świętoduskiej; wschodnia połowa działki zostaje placem, oficyna i szopa z OSM bez zmian.
- **Modele:** `alchemia-props.glb` (`tools/city_alchemia.py`, `city_kit.py --alchemia`), osobny plik, bo `city-props.glb` jest blisko limitu. Hala z Cyberpunk Building (igor.tesV): skala 0,7, 11,0 × 12,2 m, płaski dach 11,5 m, 11,4 → 3,8 tys. trójkątów, z napisem ALCHEMIA z rurek `neon-cyan` dołożonym przy wypieku (nazwa własna, bez i18n). Stoiska z HW 4 Cyberpunk Sci-fi Building (Just_Eh): pięć sklepików pliku rozdzielonych po X, skala 1,25, 8,8 × 8,8 × 9,0 m, ok. 1,5 tys. trójkątów każdy. Razem 11,2 tys. trójkątów, 628 KiB, odtwarzalny bajt w bajt.
- **Symulacja:** `alchemia.ts`: każdy moduł na najwyższym bruku pod rzutem (podłogi od −4,4 do −7,1 m, niski pawilon na kilku poziomach w dół placu), bryły w `ChunkDef.rooms` chunku krakowskie-2-1 (id od `ROOM_ID_BASE`): stoisko jako prostopadłościan, hala jako korpus do płaskiego dachu, uskok nad skosem frontu i schody zewnętrzne. Wejścia zamknięte. Złoty hash i schemat zapisu bez zmian.
- **Pod kolejne etapy (decyzja użytkownika 4.11):** do Alchemii przejdą postacie i scenografia targowiska z al. Tysiąclecia, Rin może stać na dachu, a w hali ma działać winda. Ten etap tego nie buduje, ale zostawia drogę: płaski dach hali jest podłogą bryły (`ALCHEMIA_ROOF`, ok. 8 × 9 m na 11,5 m nad podłogą hali; test sesji stawia tam gracza), a `ALCHEMIA_LIFT_SITE` rezerwuje 3 × 3 m na szyb windy przy tylnej ścianie hali, od bruku do dachu, wolne od stoisk, ścieżek i budynków mapy (test). Winda może użyć mechanizmu platformy z ADR-0020 (`Mechanism`), wejście na dach przez nią.
- **Rysowanie:** `renderer/alchemia/`: modele i cokoły w jednej siatce na materiale kitu (1 wywołanie, 2 z G-buforem), bez cienia księżyca i glow, włączona do 150 m od środka grupy. Sceny `npr-perf` stoją 166 m i dalej, więc ich budżety się nie zmieniają (test silnika liczy odległości); migawka NPR bez zmian.
- **Dalej:** wnętrze z autozapisem (ADR-0061), parking podziemny, wydarzenia na placu, targowisko i Rin, winda; ewentualnie kolizja skrzynki i napisu na dachu (dziś tylko wizualne).

## Wdrożenie (etap 6, 6.11): targ z al. Tysiąclecia w Alchemii, Ren na dachu
- **Decyzja użytkownika (4.11):** targowisko na al. Tysiąclecia (bryła na jezdni bez planu) znika, jego postacie i setting przechodzą do Alchemii, „Rin” stoi na dachu. „Rin” czytamy jako Rena Odagiri, który sypiał na dachu nad targiem (zadanie `m3_lustro`).
- **Treść:** `content/alchemia-market.ts` zamiast `district-targ.ts`. Stragany hali: Sachiko (1, przy parkingu), Kenta (2), Fumiko (3, ramen), Goro (4), Oyaji (5, północny koniec); każdy u stóp schodów swojego stoiska, frontem do ścieżki od Świętoduskiej. Hana z wózkiem na placu za straganami. Skrytka Hebi w zagłębieniu przy ruinie oficyny w66286396 (kamera, neon i głośnik na jej ścianie, wyrównany grunt `HEBI_HOLLOW`), czujka Hebi na północ od niej. Ren na tarasie dachu (winda z etapu 5), torba Hebi obok niego; Kurosawa i czyściciele Kagami na placu przy drzwiach windy. Klucze postaci, skrytek, urządzeń i kontraktów bez zmian.
- **Al. Tysiąclecia:** bez placu `MARKET_PLACE`, wyrównania terenu i wycinki budynków; wracają wiaty przystanku w672635872, w672635873 (w grze dziś jako zamknięte bryły, G-395) i piekarnia „Hunek” w458298766 z OSM, meble ulicy i ruch przez dawny plac. Spotkania uliczne Podzamcza (`enc_targ_*`) zostają na Podzamczu (Plac Zamkowy, place przy Dworcu i halach Bazaru).
- **Testy:** stary targ to podłoga testowa symulacji (`sim/test/fixtures/old-market.ts`, `ChunkDef.nav`) dla skoków, drabin, poziomów i nawigacji; sesja bez renderera (`app/test/alchemia-market.test.ts`) chodzi do sprzedawców, handluje, jedzie do Rena i wczytuje stary zapis.
- **Zapis:** `SAVE_SCHEMA_VERSION` 30; migracja 29 -> 30 (`persistence/src/market-move.ts`, po kroku 28 -> 29 z ADR-0059 etap 4) budzi gracza z dawnego targu na jezdni (785; 350), usuwa zapisane stany ludzi targu (wracają na swoje miejsca), przenosi skrytki targu i torby leżące na dawnym targu.

## Wdrożenie (ADR-0073 etap 2, 6.11): ikony z game-icons.net
- **Co:** 14 ikon wszczepów i zużywalnych od dwóch autorów: Lorc (layered-armor, brain, sands-of-time, bandage-roll, meat, syringe, crystal-growth) i Delapouite (eye-target, robot-grab, robot-leg, swallow, first-aid-kit, noodles, coffee-cup).
- **Pobranie:** pliki SVG z `raw.githubusercontent.com/game-icons/icons/master/<autor>/<nazwa>.svg` (strona game-icons.net miała 6.11 wygasły certyfikat TLS, API GitHuba było dla sesji zamknięte), User-Agent `SekiSenshi-topo/1.0`, jedno żądanie na plik, bez ponowień. SVG czytane tylko jako tekst (ścieżka `d`), nic z nich nie jest uruchamiane; surowe pliki nie trafiają do repo.
- **Zmiany:** sylwetki 512 px przeskalowane na siatkę 32 × 32 (pole 3–29), krzywe spłaszczone i uproszczone do odcinków na siatce 0,5, drobne elementy pominięte; rysowane jak nasze ikony: kontur `currentColor` w kolorze rzadkości z półprzezroczystym wypełnieniem zamiast białej plamy. Dane w `packages/ui/src/icons/game-icon-paths.ts` razem ze źródłem każdej ikony (`GAME_ICON_SOURCES`), z którego ekran „Autorzy” składa tytuły.
- **Testy:** `packages/app/test/credits.test.ts` (wpis na ekranie, źródło w `sources.json`, wiersz README dla każdej ikony, CC BY 3.0 tylko dla `game-icons-*`), `packages/ui/test/item-icons.test.tsx` (każda ikona z game-icons.net ma autora z wpisem CC BY 3.0, i tylko wszczepy i zużywalne z nich korzystają).

## Zmiana 15.11: licencje NC i NC-SA (decyzja użytkownika)
Gra na razie nie ma celu komercyjnego. Użytkownik dopuścił 15.11 także CC-BY-NC 4.0 i CC-BY-NC-SA 4.0 oraz modele VRoid Hub, których warunki autora zezwalają na użycie niekomercyjne i redystrybucję (gra w przeglądarce udostępnia pliki).
- Każdy asset ma w manifeście swoją licencję i wpis w „Autorach” (autor, tytuł, link, licencja, zmiany).
- Assety SA: zmieniona wersja samego assetu jest udostępniana na tej samej licencji (plik w repo z nagłówkiem licencji); reszty gry to nie dotyczy.
- Test listuje assety NC i NC-SA, żeby przed ewentualną komercjalizacją dało się je wymienić. To jest dług na wypadek zmiany celu, zapisany tutaj.
- Dalej odpadają: Mixamo jako samodzielne modele (zakaz redystrybucji bez względu na cel), BOOTH bez pisemnej zgody twórcy, płatne „royalty free”, pliki bez licencji.

## Zmiana 4.12: CC-BY-SA 4.0 dla modeli (decyzja użytkownika)
- Użytkownik przekazał (4.12) pojazdy ze Sketchfaba; trzy z nich (Karol Miklas: „(FREE) 1972 Datsun 240k GT”, „(FREE) Cyberpunk Hovercar”, „(FREE) Merc Hovercar”) mają CC-BY-SA 4.0. Decyzja: CC-BY-SA 4.0 dopuszczone dla modeli 3D.
- Warunek SA obejmuje przerobiony model (uproszczoną siatkę i kolory po wypieku), nie kod gry ani inne assety w tym samym pliku zestawu. Wiersz w README katalogu podaje licencję CC-BY-SA 4.0 z linkiem i opis zmian, a ekran „Autorzy” ma wpis jak przy CC-BY. Zbiór wspólny (np. `vehicle-props.glb`) jest zbiorem utworów, nie utworem zależnym, więc pozostałe modele zachowują swoje licencje.
- Zdjęcia, tekstury i dźwięki CC-BY-SA dalej odpadają (ADR-0077 o Mapillary bez zmian).

## Konsekwencje
- Więcej gotowych modeli w stylu cyberpunk, kosztem obowiązku podpisu; ekran „Autorzy” robi się stałym elementem menu.
- Pliki źródłowe są duże (do 62 MB); do gry trafiają uproszczone wersje bez tekstur, więc rozmiar buildu i budżety (`tools/perf-budgets.json`) pilnują wyniku.
- ADR-0058 zostaje w mocy poza zdaniem „Tylko CC0”, które zastępuje ten ADR.
