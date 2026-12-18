# Niecała (`dzielnica-niecala`)

Status: **surowa** (druga dzielnica po pilocie ADR-0114 E5, po Podwalu). Karta ma wszystkie sekcje rejestru lokacji (`tools/rooms/test/locations.test.ts`), ale ich treść to stan importu: pełna kuracja (mieszkańcy, sceny, światła gry) przed pierwszym zadaniem albo sceną w dzielnicy (decyzja użytkownika 4.12). Krawędzie z Krakowskim Przedmieściem i Doliną Czechówki niesprawdzone do scalenia całości (decyzja 4.12).

Dzielnica `niecala` (`DISTRICTS` w `tools/osm-import/src/config.ts` i w `world-map.ts`: „Niecała”): sześć chunków `niecala-0-0`…`niecala-1-2`, x −200..100, z 160..790 (0,189 km²), wiersze na krawędziach Doliny Czechówki (z 370, 580). Od tyłów Krakowskiego Przedmieścia (3 Maja, Cicha, Chmielna, klinika SPSK1 przy 3 Maja i Radziwiłłowskiej, Collegium Medicum przy Radziwiłłowskiej 11) w dół ulicą Niecałą i Dolną 3 Maja na skarpie do doliny Czechówki z aleją Solidarności i Północną; na południu Krakowskie (z 160), na wschodzie Dolina Czechówki (x 100).

## Historia
Kwartał między Krakowskim Przedmieściem a doliną Czechówki zabudowano w XIX wieku kamienicami przy 3 Maja, Chmielnej i Niecałej oraz pałacykami (Pałac Chrzanowskich, Dwór Chrzanowskich, Pałac Zylbera); przy Radziwiłłowskiej stoją kliniki szpitala uniwersyteckiego i Collegium Medicum uniwersytetu medycznego (Radziwiłłowska 11). Skarpa ku dolinie (Dolna 3 Maja) prowadzi do domów zakonnych, akademika i biur przy alei Solidarności, przelotówce w dnie doliny.

W 2077 Niecała to zaplecze głównego deptaka: kamienice i kliniki na górze, strome przejścia skarpą, na dole szum alei. Fabuła gry jeszcze tu nie sięga: brak scen, zleceń i nazw dzielnicy w `docs/narrative/lublin-names.md`.

## Klimat
- Światło: latarnie drogowe z importu (reguła `lit`), bez świateł gry i szyldów lokali. Paleta dzielnicy (`district-palette.ts`, `niecala`): przygaszony fiolet Krakowskiego.
- Dźwięk: ruch na alei Solidarności i Północnej (auta), bez emiterów własnych.
- Zapach: środki dezynfekcyjne klinik, mokra skarpa, spaliny alei.
- Kontrast: zwarte kamienice na górze, otwarta skarpa i jasna aleja w dolinie.
- Ruch: tylko auta; bez tłumu, postaci z mebli, mieszkańców i rewirów patroli.

## Przeznaczenie
- Dzielnica tła, bez zleceń, terytoriów, kryjówek, spotkań i przestępstw w toku (`MICRO_SPOTS` puste, `encounter-rewards.ts`: brak).
- Pasmo trudności (`district-bands.ts`): 1–20, rozpiętość sąsiednich Krakowskiego i Doliny Czechówki.
- Metro: brak stacji.
- Główne osie: 3 Maja i Niecała (północ–południe, w dół skarpy), aleja Solidarności (wschód–zachód w dolinie).

## Topografia
- Prawdziwe miejsce: kwartał na północ od Krakowskiego Przedmieścia i skarpa doliny Czechówki, z terenem z NMT (wypiek 2,5 m).
- Zgodne: siatka ulic, kamienice, kliniki, pałacyki i domy zakonne z OSM (163 budynki w wyciągu z marginesem), trawniki skarpy, parkingi.
- Plac budowy w1283047037 (`landuse=construction`, `construction=residential`, 1020 m², x −89…−38, z 199…224 w `niecala-0-0`): generator ADR-0087 z pełnym zestawem (`LUBLIN_CONSTRUCTION_SITES`), w rejestrze lokacji przy tej karcie do czasu własnej karty budowy. Drugi plac to budynek w budowie w181333407 (`building=construction`, 1065 m², x −52…−33, z 666…727 na szwie `niecala-0-2` i `niecala-1-2`), bez tablicy, tak samo przy tej karcie.
- Odstępstwa: T-401 w `docs/topografia.md` (surowy import, klucze skanu, szwy z Krakowskim i doliną, przegląd kuratora 17.12); teren pod 3 Maja: T-402.

## Inwentarz docelowy
Architektura:
- kamienice, kliniki i pałacyki z importu OSM (reguły pionu `vertical.ts` jak w dolinie, bez szyldów sklepów z pakietu).
Duże obiekty:
- latarnie i auta zaparkowane przy ulicach i na parkingach klinik (meble importu).
Drobiazg w skupiskach:
- brak (punkty miasta `data/osm/points` nie obejmują Niecałej; dług jak w dolinie i na Podwalu).

## Frakcja i zasady
Frakcja: korporacja (Tessen; kliniki i biura na zapleczu Krakowskiego, pełna karta rozstrzygnie, czy to zaplecze medyczne korporacji).
- §12 częściowo: wąskie ulice kamienic otwierają się na skarpę i dolinę; schody i przejścia skarpą z importu bez przeglądu.
- §13 niesprawdzone: tylko latarnie importu, bez świateł gry i bez pomiaru 60-30-10.
- §14 niezgodne: makro z importu, mikro puste (bez punktów miasta i drobiazgu).
- §15 częściowo: mokry asfalt i dachy jak w mieście, skarpa bez śladów pogody.
- §16 niesprawdzone: frakcja nierozstrzygnięta.
- §17 częściowo: ruch uliczny, bez mieszkańców, patroli i emiterów.

## Scenariusz tła
- Kto tu bywa: kierowcy na alei Solidarności i Północnej; mieszkańców, pacjentów i patroli jeszcze brak (surowa dzielnica).
- Co się dzieje: aleja szumi dzień i noc, kamienice na górze stoją ciche, nocą światło dają tylko latarnie.
- Ślad obecności: auta na parkingach klinik i podwórzach; śladów mieszkańców brak do pełnej karty.

## Dług sceny
- Mieszkańcy, tłum i postacie z planem dnia (`packages/sim/src/content/schedules.ts`), spotkania i przestępstwa w toku (`MICRO_SPOTS`), rewiry patroli.
- Punkty miasta (meble, hydranty, wejścia, gatunki drzew) z odświeżenia `data/osm/points` dla całego miasta.
- Własne karty placów budowy w1283047037 i w181333407 (jak `budowa-plac-koziolka`): prawdziwa inwestycja, tablica, scenariusz tła.
- Wycięcia pod znane sceny: brak; prostokąt leżał poza mapą, więc żaden chunk sceny ani zadania w nim nie stoi; pas przy 3 Maja i Cichej (budynki G-556 z brzegu Krakowskiego, m.in. Cicha 6) do sprawdzenia przy scaleniu krawędzi.
