# Chopina (`dzielnica-chopina`)

Status: **surowa** (trzecia dzielnica po pilocie ADR-0114 E5, następna od centrum). Karta ma wszystkie sekcje rejestru lokacji (`tools/rooms/test/locations.test.ts`), ale ich treść to stan importu: pełna kuracja (mieszkańcy, sceny, światła gry) przed pierwszym zadaniem albo sceną w dzielnicy (decyzja użytkownika 4.12). Krawędź z Krakowskim Przedmieściem niesprawdzona do scalenia całości (decyzja 4.12).

Dzielnica `chopina` (`DISTRICTS` w `tools/osm-import/src/config.ts` i w `world-map.ts`: „Chopina”): cztery chunki `chopina-0-0`…`chopina-1-1`, x −500..−200, z −270..160 (0,129 km²), wiersze na krawędzi Krakowskiego (z −20). Zachodni koniec Krakowskiego Przedmieścia z ulicami Chopina, Ogrodową, Ewangelicką, Karłowicza i Skłodowskiej-Curie, na południu Okopowa, Lipowa i Spokojna z cmentarzem ewangelickim; na wschodzie Krakowskie (x −200), na północy narożnik Niecałej (z 160, PR #1843), na zachodzie Ogród Saski i Wieniawa poza mapą.

## Historia
Pas na zachód od Placu Litewskiego to XIX-wieczne Przedmieście Krakowskie: ulice Ogrodowa, Chopina i Karłowicza wytyczone na dawnych ogrodach, kamienice i wille urzędników, sądy i gmachy wydziałów KUL, kościół ewangelicki Świętej Trójcy przy Ewangelickiej i cmentarz ewangelicki przy Lipowej.

W 2077 to zaplecze urzędów na zachód od deptaku: sądy, delegatury i biura prawników w starych kamienicach, ciche ulice z parkingami. Fabuła gry jeszcze tu nie sięga: brak scen, zleceń i nazw dzielnicy w `docs/narrative/lublin-names.md`.

## Klimat
Jedno zdanie: urzędowe zaplecze deptaku, ciche ulice kamienic i sądów, nocą ciemniejsze od Krakowskiego, z murem cmentarza ewangelickiego na południu. Miejsca wyróżnione: kościół ewangelicki Świętej Trójcy, cmentarz ewangelicki przy Lipowej, gmachy sądów i Wydziału Prawa KUL.
- Światło: latarnie drogowe z importu (reguła `lit`), bez świateł gry i szyldów lokali. Paleta dzielnicy (`district-palette.ts`, `chopina`): przyciemniony ciepły bursztyn Krakowskiego.
- Dźwięk: ruch na Krakowskim Przedmieściu i Lipowej (auta), bez emiterów własnych.
- Zapach: mokry bruk i liście starych drzew przy cmentarzu, spaliny Lipowej.
- Kontrast: jasny koniec deptaku na wschodzie, ciemne ulice kamienic i zieleń cmentarza na południu.
- Ruch: tylko auta; bez tłumu, postaci z mebli, mieszkańców i rewirów patroli.

## Przeznaczenie
- Dzielnica tła, bez zleceń, terytoriów, kryjówek, spotkań i przestępstw w toku (`MICRO_SPOTS` puste, `encounter-rewards.ts`: brak).
- Pasmo trudności (`district-bands.ts`): 1–8, jak sąsiednie Krakowskie.
- Metro: brak stacji. Przez dzielnicę biegnie linia możliwej stacji „Ogród Saski” (`METRO_PLANNED` w `packages/sim/src/content/metro.ts`, przez (−242; −67) i (−480; −88), stacja (−630; −84) poza mapą, T-151).
- Główne osie: Krakowskie Przedmieście (wschód–zachód), Lipowa i Ogrodowa.

## Topografia
- Prawdziwe miejsce: zachodnia część Śródmieścia między Placem Litewskim a Ogrodem Saskim, z terenem z NMT (wypiek 2,5 m), NMPT i ortofotomapą trzech nalotów.
- Zgodne: siatka ulic, budynki z OSM, trawniki, cmentarz i parkingi.
- Odstępstwa: do oceny kuratora po imporcie (punkty miasta, szew z Krakowskim, budynki z brzegu mapy z G-556 przy x −200, np. Cicha 6 i 8, Pałac Morskich).

## Inwentarz docelowy
Architektura:
- kamienice, sądy, biura i gmachy uczelni z importu OSM (reguły pionu `vertical.ts` łagodne, bez szyldów sklepów z pakietu).
Duże obiekty:
- latarnie i auta zaparkowane przy ulicach i na parkingach (meble importu).
Drobiazg w skupiskach:
- brak (punkty miasta `data/osm/points` nie obejmują dzielnicy; dług jak w dolinie i na Podwalu).

## Frakcja i zasady
Frakcja: korporacja (Tessen, porządek; sądy, delegatury i uczelnia prawa, więc pełna karta rozstrzygnie, czy to zaplecze urzędów korporacji przy deptaku półświatka).
- §12 częściowo: wąskie ulice kamienic otwierają się na Krakowskie i Lipową; progi i schody z importu bez przeglądu.
- §13 niesprawdzone: tylko latarnie importu, bez świateł gry i bez pomiaru 60-30-10.
- §14 niezgodne: makro z importu, mikro puste (bez punktów miasta i drobiazgu).
- §15 częściowo: mokry asfalt i dachy jak w mieście, zieleń cmentarza bez śladów pogody.
- §16 niesprawdzone: frakcja nierozstrzygnięta, brak śladów urzędów.
- §17 częściowo: ruch uliczny, bez mieszkańców, patroli i emiterów.

## Scenariusz tła
- Kto tu bywa: kierowcy na Krakowskim i Lipowej; mieszkańców i patroli jeszcze brak (surowa dzielnica).
- Co się dzieje: za dnia urzędy, nocą ulice stoją puste, światło dają tylko latarnie.
- Ślad obecności: auta na parkingach sądów i kamienic; śladów mieszkańców brak do pełnej karty.

## Dług sceny
- Mieszkańcy, tłum i postacie z planem dnia (`packages/sim/src/content/schedules.ts`), spotkania i przestępstwa w toku (`MICRO_SPOTS`), rewiry patroli.
- Punkty miasta (meble, hydranty, wejścia, gatunki drzew) z odświeżenia `data/osm/points` dla całego miasta.
- Wycięcia pod znane sceny: brak; prostokąt leżał poza mapą, więc żaden chunk sceny ani zadania w nim nie stoi. Linia możliwej stacji metra „Ogród Saski” (T-151) przechodzi przez dzielnicę: przy jej budowie trasa i wejście do sprawdzenia z kuratorem.
