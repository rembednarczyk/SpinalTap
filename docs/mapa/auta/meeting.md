---
title: meeting, poziomy podłogi i dachu
kind: object
description: które punkty bryły nadwozia pytają grunt w podkroku; heurystyka near do wymiany w E1
status: verified
date: 2026-12-12
commit: 47b2fa41
---
# meeting, poziomy podłogi i dachu

`meeting` wybiera punkty poziomu bryły (podłogi albo dachu), które mogą dotknąć gruntu, i łączy każdy z jego lustrem przez oś auta w grupy dla `groundContacts` i `bodyUnder`.

## Why this shape
- Bryła to kilka poziomów punktów, nie pudło: punkty przeciw polu wysokości, jak wierzchołki pudła w ODE (komentarz na początku `body-ground.ts`). Podłoga leży `DRIVE_OVER` 0,25 m nad podłogą w spoczynku, więc krawężnik należy do kół, wyższy grunt do nadwozia.
- Sprawdzanie wszystkich 136 punktów podłogi w każdym podkroku jest drogie, więc końce rzędów zawsze, a punkty boków tylko wtedy, gdy grunt przy końcu odcinka jest blisko (`near`, test granicy przed dokładnym, Ericson rozdz. 4). Ta heurystyka nie widzi bloczka między rzędami: G-1254.
- Pary lustrzane (G-1227): punkt rozwiązywany sam przed swoim lustrem brał impuls obu i kładł auto na bok.

## Shape
- Stałe: `packages/sim/src/world/vehicle/body-ground.ts:138 SPACING` (0,3 m między punktami odcinka), `packages/sim/src/world/vehicle/body-ground.ts:145 NEAR` (0,1 m), `packages/sim/src/world/vehicle/body-ground.ts:128 UPRIGHT` (dach pytany przy up.y < 0,7), `packages/sim/src/world/vehicle/body.ts:14 DRIVE_OVER`.
- Poziom: `packages/sim/src/world/vehicle/body-ground.ts:162 Level` (6 końców, rzędy przód, środek i tył, boki lewe i prawe), budowany przez `packages/sim/src/world/vehicle/body-ground.ts:192 levelAt` z `packages/sim/src/world/vehicle/body-ground.ts:175 ROWS`, `packages/sim/src/world/vehicle/body-ground.ts:180 SIDES` i `packages/sim/src/world/vehicle/body-ground.ts:169 between`.
- Bryła modelu: `packages/sim/src/world/vehicle/body-ground.ts:199 Frame` (wysokości poziomów, podłoga, dach i `area`, cała podłoga z `packages/sim/src/world/vehicle/body-ground.ts:207 areaOf`), robiona raz na model w `packages/sim/src/world/vehicle/body-ground.ts:224 frameOf` (pyłek, `packages/sim/src/world/vehicle/body-ground.ts:217 FRAMES`).
- Wybór: `packages/sim/src/world/vehicle/body-ground.ts:265 meeting`; pary z `packages/sim/src/world/vehicle/body-ground.ts:244 mirrored`; punkt `packages/sim/src/world/vehicle/body-ground.ts:238 Point` niesie wysokość gruntu odczytaną na końcu rzędu.
- Liczby sedana (ADR-0120 „Podkrok auta dziś”): 6 końców, 24 punkty rzędów, 28 punktów boków, 136 punktów całej podłogi (te czyta tylko `floorUnder`).

## Connected to
- Czyta: [CarGround](car-ground.md) (`heightAt` na końcach).
- Woła: [groundContacts](ground-contacts.md) z `whole = true` (rzędy zawsze w całości) i `bodyUnder` z `whole` jako argumentem ([obrót na koła](obrot-na-kola.md)).
- Wygląda podobnie, ale to nie to: `areaOf` i `floorUnder` czytają całą podłogę bez `near`; to miara, nie zbiór kontaktów.

## If you change this
- **Hits:** zbiór kontaktów w każdym podkroku każdego auta (bity `pnpm car:probe` wszędzie), miary obrotu na koła przez `bodyUnder`, testy `vehicle-bank` i `vehicle-high-centred`. Kolejność grup ustala kolejność rozwiązywania (lustro, `car:probe mirror`). Zmiana `SPACING` rusza też `floorUnder` i próg testu przyjęcia G-1254.
- **Does not hit:** kół i zawieszenia ([bottomOut](bottom-out.md), `suspensionForces` mają własne promienie); `determinism` (podłoga testowa bez aut); kolizji z bryłami miasta (`collideSolids`).

## Surfaces
Tylko `sim`: `groundContacts` w podkroku, `bodyUnder` w `righting.ts`, sonda `field` przez `bodyUnder`.

## See
ADR-0120 D2 (`near` znika, przejście piramidą przez `highestIn`, jeden zbiór dla kontaktu i miary). G-1254 w naprawie (E1), G-1195, G-1198, G-1227.
