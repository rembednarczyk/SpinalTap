---
title: Obrót na koła (highCentred, bodyUnder, floorUnder)
kind: object
description: kiedy auto nie stoi na kołach i jak obrót sprawdza pozy - nadwozie na krawędzi i miary głębokości bryły w gruncie
status: verified
date: 2026-12-12
commit: 47b2fa41
---
# Obrót na koła (highCentred, bodyUnder, floorUnder)

Auto, które leży na boku, na dachu albo zawisło nadwoziem na krawędzi (`highCentred`), po odczekaniu jest obracane na koła w najbliższym miejscu, gdzie się mieści. Pozy obrotu i miejsce postawienia sprawdzają dwie miary głębokości bryły w gruncie: `bodyUnder` i `floorUnder`.

## Why this shape
- Nadwozie oparte na krawędzi (koła w powietrzu albo przyczepność kół napędzanych mniejsza niż tarcie podłogi) nie zjedzie samo ani na gazie, jak prawdziwe auto osadzone na progu (G-1198 r2, G-1201). To sprawdzanie „utknięcia” z gier wyścigowych, ale z obciążenia nadwozia i przyczepności kół, nie z postępu na trasie.
- `bodyUnder` czyta punkty jak `groundContacts` przez to samo [meeting](meeting.md), więc ocena pozy i kontakt to jeden model (D2 ADR-0120 to wzmacnia). `floorUnder` czyta całą podłogę co `SPACING`, bo same rzędy i boki przepuszczały bloczek między rzędami (G-1209): auto stawiane było na bloczku co 3-4 s.

## Shape
- Stan: `packages/sim/src/world/vehicle/righting.ts:116 overturned` (przechył, koło w powietrzu przy pochyleniu, `highCentred`, `pushedInVain`); `packages/sim/src/world/vehicle/righting.ts:81 highCentred` z progiem `packages/sim/src/world/vehicle/righting.ts:67 BEARS` (koła niosą mniej niż 0,75 ciężaru, `packages/sim/src/world/vehicle/righting.ts:70 carried`) i porównaniem z `SCRAPE`; `packages/sim/src/world/vehicle/righting.ts:100 pushedInVain`.
- Czekanie i szukanie: `packages/sim/src/world/vehicle/righting.ts:370 watchOverturn` (licznik z przeciekiem, G-1236), `packages/sim/src/world/vehicle/righting.ts:274 turnFor`.
- Miary: `packages/sim/src/world/vehicle/body-ground.ts:290 bodyUnder` (podłoga i dach, `whole` opcjonalnie) i `packages/sim/src/world/vehicle/body-ground.ts:309 floorUnder` (cała podłoga, `area`).
- Użycia miar: przemiatanie póz `packages/sim/src/world/vehicle/righting.ts:211 sweeps` (`bodyUnder`), postawienie `packages/sim/src/world/vehicle/righting.ts:238 standsAt` (`floorUnder` albo `bodyUnder` z `whole`, do `packages/sim/src/world/vehicle/righting.ts:244 FLOOR_CLEAR` 2 cm), uniesienie w trakcie `packages/sim/src/world/vehicle/righting.ts:327 liftOut`.
- Krok obrotu: `packages/sim/src/world/vehicle/righting.ts:407 stepRighting` (przed podkrokami w `driveCar`; w trakcie obrotu podkroków nie ma).

## Connected to
- Czyta obciążenie kół (`w.load`, `w.contact`) z zawieszenia poprzedniego kroku i [CarGround](car-ground.md) przez miary.
- `floorUnder` to też miara testu przyjęcia G-1254 (podłoga najwyżej 0,02 m w bloczku). Sonda `field` mierzy dziś `bodyUnder` bez wnętrza ([car:probe](car-probe.md)).
- Wygląda podobnie, ale to nie to: `catchFallen` w `world-car.ts` (siatka pod mapą, przywraca ostatnią pozę na kołach).

## If you change this
- **Hits:** zmiana `meeting` albo `SPACING` rusza `bodyUnder` i `floorUnder`, więc wybór miejsca obrotu (`vehicle-righting`, `vehicle-righting-solids`, `vehicle-high-centred`, G-1202 przez płot) i zapis w trakcie obrotu (`vehicle-righting-save`, `car:probe save`). Zmiana `BEARS` albo `SCRAPE` przesuwa, kiedy auto na krawędzi jest obracane.
- **Does not hit:** kontaktu w podkroku (`groundContacts` nie czyta `floorUnder`); kół i odboju; `determinism`.

## Surfaces
`sim` (`driveCar`: `stepRighting` przed podkrokami, `watchOverturn` po nich), zapis aut (`saved-cars.ts` niesie stan obrotu), HUD nie.

## See
ADR-0120 D2 (`bodyUnder` przez to samo przejście, G-1202 zielony). G-1198, G-1201, G-1203, G-1209, G-1236.
