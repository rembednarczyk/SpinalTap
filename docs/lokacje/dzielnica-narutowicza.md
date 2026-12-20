# Narutowicza (`dzielnica-narutowicza`)

Status: **surowa** (kolejna dzielnica od centrum po Chopinie, ADR-0114). Karta ma wszystkie sekcje rejestru lokacji (`tools/rooms/test/locations.test.ts`), ale ich treść to stan importu: pełna kuracja (mieszkańcy, sceny, światła gry) przed pierwszym zadaniem albo sceną w dzielnicy (decyzja użytkownika 4.12). Krawędź z Krakowskim Przedmieściem niesprawdzona do scalenia całości (decyzja 4.12).

Dzielnica `narutowicza` (`DISTRICTS` w `tools/osm-import/src/config.ts` i w `world-map.ts`: „Narutowicza”): trzy chunki `narutowicza-0-0`…`narutowicza-2-0`, x −200..460, z −520..−270 (0,165 km²), kolumny na krawędziach chunków Krakowskiego (x 20 i 240). Południe Krakowskiego Przedmieścia: od jego południowego brzegu (z −270, Pałac Tarłów, Urszulanki, tył Centrum Kultury) w dół Narutowicza, Zesłańców Sybiru, Okopowej, Dolnej Panny Marii i Górnej; na północy Krakowskie (z −270), na zachodzie narożnik Chopiny (x −200), na wschodzie pas na południe od Starego Miasta poza mapą.

## Historia
Pas na południe od Krakowskiego Przedmieścia to dawne ogrody klasztorne i zabudowa przy drodze na Zamość i Kraśnik: Pałac Tarłów, klasztor Sióstr Urszulanek z ogrodami, zabytkowa wieża ciśnień przy Górnej, kamienice Narutowicza i szkoła muzyczna przy Okopowej.

W 2077 to ciche zaplecze deptaku: klasztor i szkoły za murami ogrodów, kamienice Narutowicza schodzące w dół. Fabuła gry jeszcze tu nie sięga: brak scen, zleceń i nazw dzielnicy w `docs/narrative/lublin-names.md`.

## Klimat
Jedno zdanie: ogrody klasztorne i mury szkół za deptakiem, Narutowicza schodząca w dół między kamienicami, nocą ciemniejsza od Krakowskiego, z wieżą ciśnień jako znakiem nad dachami. Miejsca wyróżnione: Pałac Tarłów, klasztor i Ogrody Klasztorne Urszulanek, wieża ciśnień przy Górnej, szkoła muzyczna przy Okopowej.
- Światło: latarnie drogowe z importu (reguła `lit`), bez świateł gry i szyldów lokali. Paleta dzielnicy (`district-palette.ts`, `narutowicza`): przyciemniony ciepły bursztyn Krakowskiego.
- Dźwięk: ruch na Narutowicza i Okopowej (auta), bez emiterów własnych.
- Zapach: mokre liście ogrodów klasztornych, spaliny Narutowicza.
- Kontrast: jasny deptak na północy, ciemne ogrody za murami na południu.
- Ruch: tylko auta; bez tłumu, postaci z mebli, mieszkańców i rewirów patroli.

## Przeznaczenie
- Dzielnica tła, bez zleceń, terytoriów, kryjówek, spotkań i przestępstw w toku (`MICRO_SPOTS` puste, `encounter-rewards.ts`: brak).
- Pasmo trudności (`district-bands.ts`): 1–8, jak sąsiednie Krakowskie.
- Metro: brak stacji. Przez wschodni chunk biegnie linia możliwej stacji „Lublin Główny” (`METRO_PLANNED` w `packages/sim/src/content/metro.ts`, przez (413; −256) i (492; −370)).
- Główne osie: Narutowicza, Zesłańców Sybiru i Okopowa.

## Topografia
- Prawdziwe miejsce: południowa część Śródmieścia między Krakowskim Przedmieściem a Okopową, z terenem z NMT, NMPT i ortofotomapą.
- Zgodne: siatka ulic, budynki z OSM, ogrody i parkingi.
- Plac budowy w179262642 (`landuse=construction`, 180 m², przy (143; −298) w `narutowicza-1-0`, przy Urszulankach): generator ADR-0087 z zestawem `yard` (`LUBLIN_CONSTRUCTION_SITES`), w rejestrze lokacji przy tej karcie do czasu własnej karty budowy.
- Odstępstwa: do oceny kuratora po imporcie (punkty miasta, szew z Krakowskim na z −270 z Pałacem Tarłów i Urszulankami z T-057, brzeg mapy na z −520 i x 460).

## Inwentarz docelowy
Architektura:
- kamienice, klasztor, szkoły i pałac z importu OSM (reguły pionu `vertical.ts` łagodne, bez szyldów sklepów z pakietu).
Duże obiekty:
- latarnie i auta zaparkowane przy ulicach i na parkingach (meble importu).
Drobiazg w skupiskach:
- brak (punkty miasta `data/osm/points` nie obejmują dzielnicy; dług jak w Chopinie).

## Frakcja i zasady
Frakcja: ulica (półświatek zaplecza deptaku; klasztor i szkoły jako enklawa porządku, pełna karta rozstrzygnie).
- §12 częściowo: Narutowicza i Zesłańców Sybiru otwierają się na Krakowskie; progi i schody z importu bez przeglądu.
- §13 niesprawdzone: tylko latarnie importu, bez świateł gry i bez pomiaru 60-30-10.
- §14 niezgodne: makro z importu, mikro puste (bez punktów miasta i drobiazgu).
- §15 częściowo: mokry asfalt i dachy jak w mieście, zieleń ogrodów bez śladów pogody.
- §16 niesprawdzone: frakcja nierozstrzygnięta.
- §17 częściowo: ruch uliczny, bez mieszkańców, patroli i emiterów.

## Scenariusz tła
- Kto tu bywa: kierowcy na Narutowicza i Okopowej; mieszkańców i patroli jeszcze brak (surowa dzielnica).
- Co się dzieje: za dnia szkoły i klasztor, nocą ulice stoją puste, światło dają tylko latarnie.
- Ślad obecności: auta na parkingach przy ulicach; śladów mieszkańców brak do pełnej karty.

## Dług sceny
- Mieszkańcy, tłum i postacie z planem dnia (`packages/sim/src/content/schedules.ts`), spotkania i przestępstwa w toku (`MICRO_SPOTS`), rewiry patroli.
- Punkty miasta (meble, hydranty, wejścia, gatunki drzew) z odświeżenia `data/osm/points` dla całego miasta.
- Wycięcia pod znane sceny: brak; prostokąt leżał poza mapą, więc żaden chunk sceny ani zadania w nim nie stoi. Linia możliwej stacji metra „Lublin Główny” przechodzi przez wschodni chunk: przy jej budowie trasa i wejście do sprawdzenia z kuratorem.
