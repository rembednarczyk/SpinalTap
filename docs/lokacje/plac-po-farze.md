# Plac po Farze (`plac-po-farze`)

Plac po Farze na Starym Mieście (x ≈ 645..700, z ≈ 20..65), na skarpie nad Podzamczem, z zarysem fundamentów fary św. Michała (OSM w173519315, środek (672,8; 43,2)). Od zachodu zamyka go gmach Warsztatów Kultury (r3119721, (641,3; 21,4)), od północy kryta kładka nad Grodzką (ok. (659; 76), karta `grodzka-kladka`), od wschodu taras widokowy i schody Zaułka Panasa w dół ku Podwalu (karta `zaulek-panasa`). Dzielnica `kanal`, chunk `stare-miasto-1-1`. Stan gry na `22b1808`.

## Historia
Na tym miejscu stała fara, czyli kościół parafialny św. Michała, najstarsza świątynia miasta w murach. Według legendy ufundował ją Leszek Czarny po zwycięstwie nad Jaćwingami: we śnie, pod dębem, ukazał mu się archanioł Michał. Kościół podupadł i w połowie XIX wieku został rozebrany. Pusty plac dostał nazwę od tego, czego na nim nie ma: zarys murów pokazują niskie fundamenty, a brązowy model fary stoi przy tarasie, z którego widać Zamek i Podzamcze.

W 2077 plac jest przystankiem między Rynkiem a Bramą Grodzką i balkonem Starego Miasta. Kilkanaście metrów na północ, pod kładką, handlują Hebi (`grodzka-bridge`, zlecenie `kanal_bridge`), a ich rekrut Koji ćwiczy groźby na przechodniach u wylotu placu (`enc_kanal_recruit`). Przed chwilą ktoś zostawił na murku fundamentów puszkę i kartkę z rysunkiem kościoła, który stał tu dwa wieki temu.

## Klimat
- Światło: 4 latarnie pastorałowe (dwie z OSM przy Archidiakońskiej (653,9; 39,3) i (653,5; 46,6), T-141; dwie z planu przy (674,4; 62,3) i (686; 35,8)), 4 latarenki ścienne na fasadach (m.in. (645,7; 33,9), (691,4; 26,7)), ciepła lampa gry pod kładką (652; 70, #ffcf8a) tuż za północnym skrajem. Neony lokali Warsztatów Kultury: GOŚCINIEC MONARCHÓW i PERŁOWE BĄBELKI (#ffb000). Taras ku wschodowi jest ciemny: w dole świecą Podzamcze i oświetlony Zamek.
- Dźwięk: wiatr na skarpie, gwar ogródka, kroki po żwirze, głosy spod kładki. Źródeł w grze brak.
- Zapach: mokry żwir, kawa i bubble tea z Warsztatów, dym papierosów spod kładki.
- Kontrast: ruina kościoła jako pusty zarys obok holo-rekonstrukcji, którą miasto puszcza za opłatą; puste miejsce po świątyni służy Hebi za poczekalnię.
- Ruch: tłum Starego Miasta (`stare-miasto-1-1`, profil `street` 0,8), Koji wieczorem, klienci kładki.

## Przeznaczenie
- Przejście między Grodzką a Podwalem (schody Zaułka Panasa) i między Rynkiem a Bramą Grodzką; punkt widokowy na Zamek przed drogą aktu III.
- Spotkanie `kanal_recruit` (652; 64) przy północno-zachodnim skraju placu, 16:00–23:00. Miejsce przestępstwa w toku `kanal` (623; 32) przy Grodzkiej i Ku Farze, 50 m na zachód (`MICRO_SPOTS`).
- Wejścia: Grodzka od północnego zachodu, Archidiakońska od zachodu, Ku Farze od południowego zachodu, schody Zaułka Panasa od wschodu.
- Osłony: tylko niskie: murki fundamentów 0,5 m (T-251), ogródek kawiarni, kilka drzew. Plac jest odsłonięty z kładki.
- Punkt widokowy: taras przy modelu fary (683,5; 27,2) na wschód.

## Topografia
- Prawdziwe miejsce: Plac po Farze, fundamenty fary w173519315, model fary (artwork z OSM), Koziołek Lesław (680; 61,7). Teren z NMT ok. 190,0–194,3 m n.p.m. (y −5,8..−1,5), opada ku wschodowi i skarpie.
- Zgodne: obrys placu, położenie fundamentów i modelu, Warsztaty Kultury z OSM.
- Odstępstwa: fundamenty jako bariery 0,5 m bez murowanych lic i żwiru (T-015, G-053 częściowo naprawione, T-251); ruiny `building=ruins` w okolicy pominięte (T-015); dwie latarnie OSM jako fabryczne `lamp-road` (T-141).

## Inwentarz docelowy
Architektura:
- zarys fundamentów z kamienia i cegły z wnęką prezbiterium, żwir w nawie, płyty dróg (do zrobienia: generator barier ADR-0077 z licem i nawierzchnią `gravel`);
- murki oporowe tarasu z balustradą, schody w dół ku Podwalu (mapa, `steps` OSM);
- elewacja Warsztatów Kultury (mapa).
Duże obiekty:
- brązowy model fary na postumencie i holo-rekonstrukcja kościoła nad fundamentami (model gry `artwork`; holo do zrobienia: Blender `tools/blender/rooms/plac_po_farze.py`);
- ławki przy tarasie, kosz, stojak na rowery, ogródek kawiarni (model gry, meble uliczne);
- luneta widokowa na tarasie z płatnym ekranem AR (Blender, ten sam plik).
Drobiazg w skupiskach:
- na murku fundamentów: puszki, niedopałki, kartka z rysunkiem (Blender, `plac_po_farze.py`);
- przy ogródku: kubki bubble tea, słomki, serwetki (generator ADR-0096 `litter`);
- przy wylocie ku kładce: tag Hebi na murze, ulotki (model gry `graffiti`, naklejki).

## Frakcja i zasady
Frakcja: ulica.
- §12 zgodne: wąska, kręta Grodzka otwiera się na plac i dalej na taras z widokiem na całe Podzamcze; schody Zaułka Panasa są ciasnym progiem w dół. To prawdziwa sekwencja Starego Miasta.
- §13 częściowo: wszystkie światła mają oprawy, ciepła lampa pod kładką ma źródło. Nawigacja: zejście schodami ku Podwalu nie ma światła drogi, a taras jest ciemny. 60-30-10 niemierzone (zrzut nocny z Grodzkiej na wschód).
- §14 dług: makro i mezo z mebli (1 ławka, 1 kosz, ogródek, 4 drzewa), mikro 2 rzeczy `clutter`; przy murku i tarasie zero drobiazgu.
- §15 częściowo: mokry bruk Grodzkiej; żwiru i lic fundamentów brak (G-053), więc połowa placu ma jedną nawierzchnię.
- §16 częściowo: plac ulicy bez śladu ulicy; to miejsce, gdzie Hebi czekają na klientów kładki, a nie widać po nich nic.
- §17 dług: wiatru na skarpie i ogródka nie słychać, emiterów brak. Ruch: tłum i Koji wieczorem; skala: ławka, latarnie, drzwi Warsztatów.

## Scenariusz tła
- Kto tu bywa: spacerowicze między Rynkiem a Bramą Grodzką; turyści na tarasie widokowym przy modelu fary; goście ogródka kawiarni; Hebi spod kładki na Grodzkiej i ich rekrut Koji, który po południu ćwiczy groźby na przechodniach (`enc_kanal_recruit`).
- Co się dzieje: w dzień ludzie przysiadają na murkach fundamentów i fotografują Zamek i Podzamcze; po południu u wylotu placu Koji zaczepia przechodniów, a ci przyspieszają ku schodom Zaułka Panasa; nocą plac jest ciemny między latarniami Grodzkiej, a w ruinach fary czuwa kościelna Setsuko z dzieciakiem Nao przy projektorze hologramu (zadanie poniżej).
- Ślad obecności: puszka i kartka z rysunkiem fary na murku fundamentów, filiżanki na stolikach ogródka, niedopałki przy barierce tarasu.

## Zadanie poboczne „Wierni hologramu” (ADR-0108, 29.11)
Ludzie zadania stoją na wyrównanej płycie wewnątrz fundamentów (y −3,6, `fara-pad.ts`), w nawie głównej między dwoma rzędami filarów (z 39,5..45,3), co najmniej 0,6 m od murków i filarów (`packages/sim/src/content/faithful-hologram.ts`, test `packages/sim/test/faithful-hologram.test.ts`):
- kościelna Setsuko: nocą od 20:00 w prezbiterium (684,5; 42,4), zamiata i czuwa; za dnia od 6:00 siedzi u stopy południowo-zachodniego filara wieży (662,6; 40,2); po oddaniu projektora Tessenowi znika z placu;
- Nao: nocą od 18:00 przy projektorze (674,2; 41,4), projektor w środku hologramu (676,0; 42,3); za dnia od 4:00 śpi u północno-wschodniego filara wieży (664,6; 44,6); gdy projektora nie ma (sprzedany skan albo oddany), siedzi na tarasie przy modelu z brązu (686,5; 28,8; y −3,32);
- czuwanie wiernych (cztery osoby, tylko po zakończeniu „chronić”): nocą od 21:00 w prześwicie łuku tęczowego i przed nim (672,6; 44,4), (674,8; 43,8), (677,2; 40,4), (676,8; 44,0); za dnia od 3:00 siedzą w przęśle za wieżą (667,0; 44,4), (669,6; 43,6), (667,0; 40,4), (669,6; 40,0);
- Kurosawa z Kagami czeka poza placem, na wiadukcie Zamkowej ok. 20 m za Bramą Grodzką, na bruku obok podestu schodów w56965515 (738,0; 165,0, chunk `podzamcze-1-0`; przegląd kuratora 29.11), twarzą do Zamku. Pojawia się po nakazie Hideo, który Hideo pokazuje tylko po zmroku, w SAKE albo w bramie na Bramowej, ponad 75 m od niego (zmiana poza wzrokiem gracza).

Renderer (ADR-0108, sekcja „renderer: hologram gaśnie”): po sprzedaży skanu albo oddaniu projektora hologram gaśnie na stałe (`faraHologramLit`, #1122). Po sprzedaży skanu Kagami stawia w miejscu projektora wspólnoty (676,0; 42,3) własny i puszcza z niego reklamę (`faraKagamiAd`): taflę hologramu 12 × 4,8 m wzdłuż osi nawy, 3 m nad koroną fundamentów, z napisem KAGAMI na obu licach (wiersz T w `docs/topografia.md`). Po zakończeniu „chronić” przed łukiem tęczowym palą się znicze czuwania (18, w dwóch rzędach po obu stronach osi, droga Setsuko wolna). Do zrobienia: model projektora.

## Dług sceny
Zrobione 23.11 (`packages/sim/src/content/po-farze-detail.ts`, `tools/blender/rooms/plac_po_farze.py`, test `packages/sim/test/po-farze-scene.test.ts`): luneta widokowa z ekranem AR na wschodniej, otwartej części placu i dwie ławki przy niej (bryły w puli ulicy). Zostaje:
- Fundamenty fary z licem i żwirem w nawie (G-053): generator barier `packages/engine/src/renderer/mapcity` (bariery ADR-0077) i nawierzchnia w `tools/osm-import`, przegląd `topography-curator`.
- Holo-fara nad fundamentami: zrobiona 24.11, poprawiona tego samego dnia według uwagi użytkownika (`fara-holo.ts` w sim, tafle w znakach mapy `fara-holo-signs.ts`): ściany nawy i prezbiterium stoją na murkach fundamentów z mapy (osie murów, test `fara-holo.test.ts`), nawa otwarta łukiem tęczowym do prezbiterium, wieża nad zachodnim przęsłem na czterech filarach z fundamentów; kaplice boczne (trzy północne między przyporami, południowo-zachodnia, południowa), aneks przy prezbiterium od południa i zakrystia od północy na fundamentach, z dachami pulpitowymi; okna ostrołukowe (nawa ponad dachami kaplic, prezbiterium, kaplice, izba dzwonów) i portale (zachodni pod wieżą, południowy w przerwie muru południowego, x 668,1–669,3) z obrysem z rurek światła; fundamenty na jednej wysokości (plac pod murkami wyrównany do -3,6 m, korony murków -3,1 m, płyta `FARA_PAD`, T-347; poza klinem kaplicy południowo-zachodniej na deptaku Archidiakońska), hologram stoi na koronach murków; ściany, dachy i hełm to tafle hologramu jak tablice budów (`holoPanel`: prześwitujące wypełnienie, rama światła, linie skanu, migotanie). Wysokości przybliżone (mury ok. 13 m, kalenica ok. 27 m, wieża 32 m, hełm do 50 m), do sprawdzenia na panoramie Brauna i Hogenberga (1618) i modelu z brązu. Paleta nocą (jasność tafli 0,55): z Grodzkiej 71,9/24,8/3,2% (zgodne, na main poza pasmem), z tarasu 69,9/22,6/7,6% (zgodne), z południa 57,9/34,7/7,4% (zgodne); z bliska od zachodu poza pasmem przez dwie latarnie w kadrze (bez hologramu też, 44,5% światła) (T-345).
- Holo-fara V2 (24.11, prośba użytkownika ze zdjęciami: litografia fary z lat 40. XIX w. i model z brązu na tarasie): ściany wyciągnięte z każdego lica murów fundamentów (`fara-holo-plan.ts`), więc hologram pokrywa je 1:1; lica od wnętrz i filary przygaszone, powłoka jasna. Nawa 13 m z dachem dwuspadowym (kalenica 27 m) od wieży do łuku tęczowego, w przęśle zachodnim niższe dachy boczne do 18 m, prezbiterium 12 m zamknięte trzema bokami ośmioboku, kaplice i aneksy z daszkami pulpitowymi 9→6 m. Wieża na czterech filarach przed dachem nawy, do 38 m (dwie kondygnacje nad kalenicą), z hełmem z litografii (cebula, latarnia, druga cebula, iglica, krzyż na 56 m); lico SW kaplicy SW nad kostką Archidiakońskiej, gdzie gra nie ma muru, stoi na nawierzchni (przegląd kuratora, T-345, T-348). Detal z modelu (`fara-holo-detail.ts`): przypory schodkowe przy absydzie, na nawie i prezbiterium, gzymsy, okna kondygnacji wieży parami, sygnaturka na kalenicy, lukarny, krzyż na dachu prezbiterium, szczyty kaplic północnych, maswerki (słupek i okulus), archiwolty portali. Mury ruin wyrównane: korona każdego odcinka na -3,1 m (`levelTop` w `world-barriers.ts`), tam gdzie teren schodzi z płyty mur jest wyższy, więc hologram dotyka fundamentów wszędzie.
- Skupiska drobiazgu na murku, przy ogródku i u wylotu ku kładce: `po-farze-detail.ts` jak wyżej.
- Ławki wzdłuż krawędzi tarasu ze skarpy (dziś jedna z planu mebli i dwie przy lunecie): plan mebli `tools/osm-import` (gałąź `po-farze.*`).
- Światło drogi przy górnym biegu schodów Zaułka Panasa: zrobione 24.11 jako światło sceny bez bytu (`PO_FARZE_LAMPS` w `po-farze-detail.ts`: żarówka `rd-targ-bulb-pole` przy (694,6; 47,4) i turkusowy akcent ekranu lunety).
- Emiter wiatru na tarasie i gwaru ogródka: `packages/engine/src/audio/spatial.ts`.
- Pomiar 60-30-10 nocą (24.11, `tools/shots/plaza-spots.json`): z zachodu na plac 87/12,8/0,2 przed i 86,9/12,9/0,2 po świetle sceny; z tarasu na schody 84,1/15,3/0,6 przed i 83/16,4/0,5 po. Dalej poza pasmem: plac nie ma akcentu w kadrze. Następny krok to holo-fara nad fundamentami (model z emisją w `plac_po_farze.py`, §16) jako akcent widoczny z Grodzkiej i z tarasu.
- Pomiar 60-30-10 nocą 26.11 (22:00, ujęcie `plac-po-farze` (638; 58) z `tools/shots/plaza-spots.json`, zrzut bez modeli postaci, main po #1050 z holo-farą V2 i światłem placu): 71/24,9/4,1, zgodne z §13 (baza poniżej 75%, światło 20–35%, akcenty od 3%).
