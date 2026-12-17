# Podwale (`dzielnica-podwale`)

Status: **surowa** (pierwsza dzielnica po pilocie ADR-0114 E5). Karta ma wszystkie sekcje rejestru lokacji (`tools/rooms/test/locations.test.ts`), ale ich treść to stan importu: pełna kuracja (mieszkańcy, sceny, światła gry) przed pierwszym zadaniem albo sceną w dzielnicy (decyzja użytkownika 4.12). Krawędzie ze Starym Miastem i Podzamczem niesprawdzone do scalenia całości (decyzja 4.12).

Dzielnica `podwale` (`DISTRICTS` w `tools/osm-import/src/config.ts` i w `world-map.ts`: „Podwale”): cztery chunki `podwale-0-0`…`podwale-1-1`, x 760..1120, z −240..160 (0,144 km²), wiersze na krawędzi Starego Miasta (z −40). Od ulicy Podwale pod wschodnimi murami Starego Miasta przez zielone zbocze na południe od wzgórza zamkowego do alei Unii Lubelskiej; na zachodzie Stare Miasto (x 760, Dominikanie tuż za krawędzią), na północy Podzamcze (z 160).

## Historia
Podwale to pas pod murami miejskimi, dawniej fosa i przedpole bramy; po rozbiórce części murów w XIX wieku zbocze zarosło ogrodami i trawnikami, a w XX wieku powstały tu szkoły (Technikum Ekonomiczno-Handlowe, XV Liceum Ogólnokształcące), dom zakonny i budynki służb miejskich (Straż Miejska, placówka Straży Granicznej). Aleja Unii Lubelskiej przecina dzielnicę z północy na południe jako przelot między Podzamczem a Śródmieściem.

W 2077 Podwale to zielony stok między neonami Starego Miasta a ruchem alei: trawniki, szkoły zamienione na biura służb i garaże, aleja przelotowa na wschodzie. Fabuła gry jeszcze tu nie sięga: brak scen, zleceń i nazw dzielnicy w `docs/narrative/lublin-names.md`.

## Klimat
- Światło: latarnie drogowe z importu (reguła `lit`), bez świateł gry i szyldów lokali. Paleta dzielnicy (`district-palette.ts`, `podwale`): przyciemniony chłodny cyjan Starego Miasta.
- Dźwięk: ruch na alei Unii Lubelskiej (auta), bez emiterów własnych.
- Zapach: mokra trawa stoku, spaliny alei.
- Kontrast: ciemny zielony stok pod oświetlonymi murami Starego Miasta, jasna aleja na wschodzie.
- Ruch: tylko auta na alei; bez tłumu, postaci z mebli, mieszkańców i rewirów patroli.

## Przeznaczenie
- Dzielnica tła, bez zleceń, terytoriów, kryjówek, spotkań i przestępstw w toku (`MICRO_SPOTS` puste, `encounter-rewards.ts`: brak).
- Pasmo trudności (`district-bands.ts`): 5–20, rozpiętość sąsiednich Starego Miasta i Podzamcza.
- Metro: brak stacji.
- Główne osie: aleja Unii Lubelskiej (północ–południe), Podwale pod murami (wschód–zachód).

## Topografia
- Prawdziwe miejsce: stok na wschód od Starego Miasta i na południe od wzgórza zamkowego, z terenem z NMT (wypiek 2,5 m).
- Zgodne: siatka ulic, budynki szkół i służb z OSM (43 budynki w prostokącie), trawniki i parkingi.
- Odstępstwa: do oceny kuratora po imporcie (punkty miasta, ortofotomapa, szwy ze Starym Miastem i Podzamczem).

## Inwentarz docelowy
Architektura:
- szkoły, dom zakonny i budynki służb z importu OSM (reguły pionu `vertical.ts` łagodne, bez szyldów sklepów z pakietu).
Duże obiekty:
- latarnie i auta zaparkowane przy alei i na parkingach (meble importu).
Drobiazg w skupiskach:
- brak (punkty miasta `data/osm/points` nie obejmują Podwala; dług jak w dolinie).

## Frakcja i zasady
Frakcja: korporacja (Tessen, porządek; w dzielnicy stoją Straż Miejska i placówka Straży Granicznej, więc pełna karta rozstrzygnie, czy to zaplecze służb przy Starym Mieście).
- §12 częściowo: wąskie Podwale pod murami otwiera się na szeroki stok i aleję; progi i schody z importu bez przeglądu.
- §13 niesprawdzone: tylko latarnie importu, bez świateł gry i bez pomiaru 60-30-10.
- §14 niezgodne: makro z importu, mikro puste (bez punktów miasta i drobiazgu).
- §15 częściowo: mokry asfalt i dachy jak w mieście, trawniki stoku bez śladów pogody.
- §16 niesprawdzone: frakcja nierozstrzygnięta, brak śladów służb.
- §17 częściowo: ruch uliczny, bez mieszkańców, patroli i emiterów.

## Scenariusz tła
- Kto tu bywa: kierowcy na alei Unii Lubelskiej; mieszkańców i patroli jeszcze brak (surowa dzielnica).
- Co się dzieje: aleja szumi dzień i noc, stok pod murami stoi pusty, nocą światło dają tylko latarnie alei i mury Starego Miasta.
- Ślad obecności: auta na parkingach szkół i służb; śladów mieszkańców brak do pełnej karty.

## Dług sceny
- Mieszkańcy, tłum i postacie z planem dnia (`packages/sim/src/content/schedules.ts`), spotkania i przestępstwa w toku (`MICRO_SPOTS`), rewiry patroli.
- Punkty miasta (meble, hydranty, wejścia, gatunki drzew) z odświeżenia `data/osm/points` dla całego miasta.
- Wycięcia pod znane sceny: brak; prostokąt leżał poza mapą, więc żaden chunk sceny ani zadania w nim nie stoi (chunki spoza kafli, Trasa Podziemna i W-3, leżą w kaflach Starego Miasta i Nabrzeża); pas przy Dominikanach i Podwalu do sprawdzenia przy scaleniu krawędzi ze Starym Miastem.
