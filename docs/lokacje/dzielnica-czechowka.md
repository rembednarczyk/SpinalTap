# Dolina Czechówki (`dzielnica-czechowka`)

Status: **surowa** (pilot ADR-0114 E5). Karta ma wszystkie sekcje rejestru lokacji (`tools/rooms/test/locations.test.ts`), ale ich treść to stan importu: pełna kuracja (mieszkańcy, sceny, światła gry) przed pierwszym zadaniem albo sceną w dzielnicy (decyzja użytkownika 4.12). Krawędzie z Krakowskim i Podzamczem niesprawdzone do scalenia całości.

Dzielnica `czechowka` (`DISTRICTS` w `tools/osm-import/src/config.ts` i w `world-map.ts`: „Dolina Czechówki”): sześć chunków `czechowka-0-0`…`czechowka-1-2`, x 100..520, z 160..790, wiersze na krawędziach Podzamcza (z 370, 580). Od północnej krawędzi Krakowskiego (z 160, Świętoduska, Staszica i Niecała) przez Szewską i Probostwo w dół do doliny Czechówki z aleją Solidarności i dalej na zbocze Prusa i Biernackiego; na wschodzie zachodnia pierzeja Lubartowskiej i Podzamcze (x 520). Plac Ofiar Getta (z −4..165) leży w Krakowskim i Starym Mieście, a Cyrulicza (x 549..631) i większa część Kowalskiej (x 512..624) w Podzamczu (T-400). Wzgórze Czwartek z kościołem św. Mikołaja leży w północnym rzędzie Podzamcza (ok. x 880, z 560). Nazwy z wyciągu OSM `data/osm/czechowka.json`.

## Historia
Czechówka płynie z zachodu do Bystrzycy dnem doliny na północ od Śródmieścia; jej koryto w mieście jest w dużej części zakryte, a dolinę przecina aleja Solidarności. Zbocze od strony Krakowskiego Przedmieścia zabudowały w XIX i XX wieku kamienice Staszica, Świętoduskiej i Probostwa, z kościołem Niepokalanego Poczęcia NMP (Szarytek) przy Staszica; zachodnią pierzeję Lubartowskiej tworzą kamienice dawnej dzielnicy żydowskiej, z kamienicą synagogi Chewra Nosim (w66324533). Za doliną zbocze Prusa i Biernackiego.

W 2077 dolina to zaplecze mieszkalne między neonami Krakowskiego a Podzamczem: kamienice, garaże i warsztaty, aleja przelotowa w dole. Fabuła gry jeszcze tu nie sięga: brak scen, zleceń i nazw dzielnicy w `docs/narrative/lublin-names.md`.

## Klimat
- Światło: latarnie drogowe i parkowe z importu (plan ulic, reguła `lit`), szyldy lokali z importu (11 lokali z nazwą 2077 w `venue-names.ts`), bez świateł gry. Paleta dzielnicy (`district-palette.ts`, `czechowka`): przyciemniona paleta Podzamcza.
- Dźwięk: ruch na alei Solidarności i Lubartowskiej (auta, trolejbusy), bez emiterów własnych.
- Zapach: mokra trawa i muł doliny, spaliny alei, piwnice kamienic.
- Kontrast: neony Lubartowskiej nad ciemnym dnem doliny; kościół Szarytek nad skarpą, pod nim aleja przelotowa.
- Ruch: tylko auta i patrole (dwa rewiry Tessen: Szewska i Wodopojna z Probostwem, `patrolBeats`); bez tłumu, postaci z mebli i mieszkańców.

## Przeznaczenie
- Dzielnica tła, bez zleceń, terytoriów, kryjówek, spotkań i przestępstw w toku (`MICRO_SPOTS` puste, `encounter-rewards.ts`: brak).
- Pasmo trudności (`district-bands.ts`): 10–20, jak sąsiednie Podzamcze.
- Metro: brak stacji.
- Główne osie: aleja Solidarności dnem doliny (wschód–zachód), Lubartowska na wschodzie, Staszica, Świętoduska i Probostwo na zboczu, Prusa i Biernackiego na północy.

## Topografia
- Prawdziwe miejsce: dolina Czechówki między Krakowskim Przedmieściem, Lubartowską i Probostwem, z terenem z NMT (wypiek 2,5 m).
- Zgodne: siatka ulic, budynki i kościół z OSM, kładka nad Czechówką.
- Odstępstwa: Czechówka bez wody w korycie (G-1325), brak ortofotomapy, więc goły grunt przy budynkach (G-1327), szew z Krakowskim na z = 160 (G-1328), kościół Szarytek na wysokości domyślnej (G-1329), część biurowa Prusa 8 poza grą (G-1330).

## Inwentarz docelowy
Architektura:
- kamienice zbocza i pierzei Lubartowskiej, kościół Szarytek, budynki Prusa i Biernackiego (import OSM, reguły pionu `vertical.ts` łagodniejsze niż na Podzamczu, bez szyldów sklepów z pakietu);
- koryto Czechówki z wodą i kładka (dług, G-1325).
Duże obiekty:
- latarnie, przystanki, auta zaparkowane przy ulicach (meble importu).
Drobiazg w skupiskach:
- brak (punkty miasta `data/osm/points` nie obejmują doliny; dług).

## Frakcja i zasady
Frakcja: ulica (mieszkańcy; Hebi po obu stronach, na Lubartowskiej i Krakowskim, więc pełna karta rozstrzygnie, czy dolina jest ich zapleczem).
- §12 częściowo: wąskie ulice zbocza otwierają się na szerokie dno doliny z aleją; progi i schody z importu bez przeglądu.
- §13 niesprawdzone: tylko latarnie importu, bez świateł gry i bez pomiaru 60-30-10.
- §14 niezgodne: makro z importu, mikro puste (bez punktów miasta i drobiazgu).
- §15 częściowo: mokry asfalt i dachy jak w mieście, koryto bez wody (G-1325).
- §16 niesprawdzone: frakcja nierozstrzygnięta, brak śladów ulicy.
- §17 częściowo: ruch uliczny i patrole, bez mieszkańców i emiterów.

## Scenariusz tła
- Kto tu bywa: kierowcy na alei Solidarności i Lubartowskiej, patrole Tessen z rewirów Szewskiej i Wodopojnej; mieszkańców jeszcze brak (surowa dzielnica).
- Co się dzieje: aleja szumi dnem doliny dzień i noc, patrol objeżdża rewir między Szewską a Probostwem, nocą światło dają tylko latarnie i neony Lubartowskiej.
- Ślad obecności: auta zaparkowane przy krawężnikach zbocza i szyldy lokali Lubartowskiej; śladów mieszkańców brak do pełnej karty.

## Dług sceny
- Mieszkańcy, tłum i postacie z planem dnia (`packages/sim/src/content/schedules.ts`), spotkania i przestępstwa w toku (`MICRO_SPOTS`).
- Woda Czechówki w korycie (G-1325), okładka ortofoto (G-1327), szew z Krakowskim (G-1328), wysokość kościoła (G-1329), część Prusa 8 (G-1330).
- Punkty miasta (meble, hydranty, wejścia, gatunki drzew) z odświeżenia `data/osm/points` dla całego miasta.
- Wycięcia pod znane sceny: brak; żadna scena ani zadanie nie stoi dziś w prostokącie (pasy przy Krakowskim i Lubartowskiej do sprawdzenia przy scaleniu krawędzi).
