---
title: Obrót na koła (highCentred, bodyUnder, floorUnder)
kind: object
description: kiedy auto nie stoi na kołach i jak obrót sprawdza pozy - nadwozie na krawędzi i miary głębokości bryły w gruncie
status: verified
date: 2026-12-13
commit: 565f67ad
---
# Obrót na koła (highCentred, bodyUnder, floorUnder)

Auto, które leży na boku, na dachu albo zawisło nadwoziem na krawędzi (`highCentred`), po odczekaniu jest obracane na koła w najbliższym miejscu, gdzie się mieści. Pozy obrotu i miejsce postawienia sprawdzają dwie miary głębokości bryły w gruncie: `bodyUnder` i `floorUnder`.

## Why this shape
- Nadwozie oparte na krawędzi (koła w powietrzu albo przyczepność kół napędzanych mniejsza niż tarcie podłogi) nie zjedzie samo ani na gazie, jak prawdziwe auto osadzone na progu (G-1198 r2, G-1201). To sprawdzanie „utknięcia” z gier wyścigowych, ale z obciążenia nadwozia i przyczepności kół, nie z postępu na trasie.
- `bodyUnder` czyta punkty jak `groundContacts` przez to samo [meeting](meeting.md), więc ocena pozy i kontakt to jeden model (D2 ADR-0120). `floorUnder` czyta całą podłogę co `SPACING`, bo same rzędy i boki przepuszczały bloczek między rzędami (G-1209): auto stawiane było na bloczku co 3-4 s. Luźna miara `rowsUnder` (same rzędy) zostaje dla auta na boku albo dachu, gdy żadne miejsce nie stoi pod całą podłogą (G-1202: nie przez płot).
- Auto z kierowcą, które się poddało (`gaveUp`: `STAYS` albo dwa obroty bez stania), stoi na kołach z nadwoziem niosącym ciężar i jedzie wolniej niż `CRAWL` (0,7 m/s), pełznie na pedale bez ręcznego: podłoga ślizga się bez tarcia tylko w kierunku, w którym ciągną ją koła, w poprzek i pod prąd tarcie zostaje (G-1267). Na polu bloczków 0,3 m co 1,2 m szerszym niż zasięg szukania stało na zawsze 18/18; po zmianie 6/18 (na main 12/18 przez G-1254 i G-1263). Bez tarcia w każdą stronę auto w poprzek zbocza 15-30% zjeżdżało 0,8-2,2 m, także z ręcznym (runda 2). Bez progu prędkości sunęło jak po lodzie 6 m/s i siadało podłogą w bokach bloczków (mediana 10 cm). Nic go nie pcha: auto z kołami w powietrzu (bloczki 0,35 m) stoi dalej. Wzorzec: nadwozie bez tarcia z gier wyścigowych, tu tylko po poddaniu się i pod pedałem.
- „Nie rusza pod pedałem” (`pushedInVain`) liczy się tylko wtedy, gdy opony pchają auto w stronę biegu (suma `w.fx`) mocniej, niż zbocze ciągnie je z powrotem (`m·g` razy składowa pionowa przodu) (G-1273). Van u stóp zbocza 30% na gazie 0,3 stawał przednimi kołami na zboczu, a ogonem podłogi na płaskim (zwis tylny, nos w górę 15°); podłoga niosła 28% ciężaru, opony pchały 1960 N wobec 3400 N zbocza. Podłoga trzymała go przed stoczeniem, nie zatrzymywała. Obracany 1 m w górę zbocza staczał się na ogon i był obracany drugi raz (2 z 2 krawędzi, po zmianie 0). Inne modele stoją tam na samych kołach.
- Auto już na kołach (zawieszone, up ≥ `UPRIGHT`) dostaje obrót tylko na miejsce, gdzie stoi cała podłoga; bez takiego miejsca `turnFor` zwraca `STAYS` i auto od razu się poddaje (G-1263). Miejsce z luźnej miary stawiało je tam, gdzie już stało (pole bloczków: obrót co 4,4 s); reset, który nic nie zmienia, to pętla resetów. Pozę spoczynku w miejscu `standsAt` obniża o tyle, o ile grunt pod najniższym kołem leży pod płaszczyzną spod środka (nigdy nie podnosi): środek nad bloczkiem, koła w szczelinach, auto siadało podłogą na bloczek i było obracane w miejscu co 4,2 s (G-1263 runda 3, pole 1,2 m).
- Miejsce postawienia odpada, gdy normalna któregoś koła, czytana tak jak czyta ją koło (`groundNormal`, różnica centralna ±0,25 m), odchyla się od nachylenia gruntu pod środkiem bardziej niż stopień `DRIVE_OVER` na tej rozpiętości (27°) (G-1269). Auto na dachu w poprzek rowu 0,4×1 m stawiane było z przednimi kołami 5-11 cm za dalszą krawędzią: koła widziały zbocze 39°, sprężyny cofały auto, koła wpadały do rowu i auto było obracane drugi i trzeci raz (10/28 przebiegów, po zmianie 0/28). Sprawdzenie czyta normalną koła, więc pójdzie za poprawką G-1225.
- Gdy szukanie kończy się bez obrotu czystego (na limicie odczytów `SWEEP.reads` albo po wszystkich miejscach), `atCap` bierze najbliższe miejsce, gdzie stoi cała podłoga (`floorUnder`), dopiero potem to, gdzie stoją same rzędy (`rowsUnder`), a na końcu najbliższe (G-1271). Auto na dachu w poprzek wału 0,4×1 m przy każdym miejscu z całą podłogą przemiatało nadwozie przez wał (`sweeps`), więc trafiało okrakiem nad wał (wał między rzędami), siadało na nim podłogą po ugięciu sprężyn i było obracane drugi raz (13/56 przebiegów, wał 0,8×2 m 21/56; po zmianie 0). Przemiatania ta ścieżka nie czyta: obrót przejeżdża nad wałem przez `liftOut`.

## Shape
- Stan: `packages/sim/src/world/vehicle/righting.ts:124 overturned` (przechył, koło w powietrzu przy pochyleniu, `highCentred`, `pushedInVain`); `packages/sim/src/world/vehicle/righting.ts:84 highCentred` z progiem `packages/sim/src/world/vehicle/righting.ts:70 BEARS` (koła niosą mniej niż 0,75 ciężaru, `packages/sim/src/world/vehicle/righting.ts:73 carried`) i porównaniem z `SCRAPE`; `packages/sim/src/world/vehicle/righting.ts:107 pushedInVain`.
- Czekanie i szukanie: `packages/sim/src/world/vehicle/righting.ts:437 watchOverturn` (licznik z przeciekiem, G-1236), `packages/sim/src/world/vehicle/righting.ts:338 turnFor`.
- Miary: `packages/sim/src/world/vehicle/body-ground.ts:336 bodyUnder` (podłoga i dach), `packages/sim/src/world/vehicle/body-ground.ts:356 floorUnder` (cała siatka podłogi) i `packages/sim/src/world/vehicle/body-ground.ts:372 rowsUnder` (rzędy przodu, środka i tyłu).
- Użycia miar: przemiatanie póz `packages/sim/src/world/vehicle/righting.ts:249 sweeps` (`bodyUnder`), postawienie `packages/sim/src/world/vehicle/righting.ts:278 standsAt` (koła przez `packages/sim/src/world/vehicle/righting-spots.ts:70 readsLevel`, podłoga przez `floorUnder` albo `rowsUnder`, do `packages/sim/src/world/vehicle/righting.ts:298 FLOOR_CLEAR` 2 cm), brak miejsca dla auta na kołach `packages/sim/src/world/vehicle/righting.ts:53 STAYS`, uniesienie w trakcie `packages/sim/src/world/vehicle/righting.ts:394 liftOut`.
- Pełzanie: `packages/sim/src/world/vehicle/righting.ts:151 crawls` z progiem `packages/sim/src/world/vehicle/righting.ts:134 CRAWL`; czyta je każdy podkrok po sprężynach razem z pedałem gazu (`packages/sim/src/world/vehicle/step.ts:105 crawlsAlong`): obciążeń kół z kroku wcześniej nie ma w zapisie, a czytane przed podkrokami rozjeżdżały wczytaną grę (34/107 zapisów); tarcie tylko na kierunku napędu `packages/sim/src/world/vehicle/body-ground.ts:407 freed`.
- Krok obrotu: `packages/sim/src/world/vehicle/righting.ts:479 stepRighting` (przed podkrokami w `driveCar`; w trakcie obrotu podkroków nie ma).

## Connected to
- Czyta obciążenie kół (`w.load`, `w.contact`) z zawieszenia poprzedniego kroku i [CarGround](car-ground.md) przez miary.
- `floorUnder` to też miara testu przyjęcia G-1254 (mediana podłogi najwyżej 0,03 m w bloczku przy miękkim kontakcie) i sondy `field` ([car:probe](car-probe.md)).
- Wygląda podobnie, ale to nie to: `catchFallen` w `world-car.ts` (siatka pod mapą, przywraca ostatnią pozę na kołach).

## If you change this
- **Hits:** zmiana `meeting` albo `SPACING` rusza `bodyUnder` i `floorUnder`, więc wybór miejsca obrotu (`vehicle-righting`, `vehicle-righting-solids`, `vehicle-high-centred`, G-1202 przez płot, G-1263 na polu bloczków) i zapis w trakcie obrotu (`vehicle-righting-save`, `car:probe save`). Zmiana `groundNormal` (G-1225) albo `DRIVE_OVER` rusza też wybór miejsca przez `readsLevel` (`vehicle-righting-ditch`). Zmiana `atCap`, `sweeps` albo `SWEEP` rusza auto na dachu w poprzek wału (`vehicle-righting-ditch`, `car:probe roof`). Zmiana `BEARS` albo `SCRAPE` przesuwa, kiedy auto na krawędzi jest obracane i kiedy pełznie. Zmiana `pushedInVain` (warunek zbocza, G-1273) rusza auto na gazie u stóp zbocza (`vehicle-righting-slope`) i na bloczku (`vehicle-high-centred`). Zmiana `CRAWL`, `gaveUp` albo `overturned` rusza pełzanie (`vehicle-stuck-field`, `car:probe field`).
- **Does not hit:** kontaktu w podkroku (`groundContacts` nie czyta `floorUnder`; czyta tylko `along` z `crawlsAlong`); kół i odboju; `determinism`; sondy lustra (2 s, przed pierwszym poddaniem się).

## Surfaces
`sim` (`driveCar`: `stepRighting` przed podkrokami, `watchOverturn` po nich), zapis aut (`saved-cars.ts` niesie stan obrotu), HUD nie.

## See
ADR-0120 D2 i E1 (`bodyUnder` przez to samo przejście, G-1202 zielony). G-1198, G-1201, G-1203, G-1209, G-1236, G-1263, G-1269.
