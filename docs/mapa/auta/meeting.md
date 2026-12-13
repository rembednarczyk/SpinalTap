---
title: meeting, poziomy podłogi i dachu
kind: object
description: które punkty bryły nadwozia pytają grunt w podkroku; siatka poziomu i przejście z highestIn (E1)
status: verified
date: 2026-12-13
commit: 14fc9e92
---
# meeting, poziomy podłogi i dachu

`meeting` wybiera punkty poziomu bryły (podłogi albo dachu), które mogą dotknąć gruntu, i łączy każdy z jego lustrem przez oś auta w grupy dla `groundContacts` i `bodyUnder`.

## Why this shape
- Bryła to kilka poziomów punktów, nie pudło: punkty przeciw polu wysokości, jak wierzchołki pudła w ODE (komentarz na początku `body-ground.ts`). Podłoga leży `DRIVE_OVER` 0,25 m nad podłogą w spoczynku, więc krawężnik należy do kół, wyższy grunt do nadwozia.
- Poziom to siatka co `SPACING` na całym obrysie (sedan 8 × 17 = 136 punktów). Czytanie wszystkich w każdym podkroku jest drogie, więc przejście (`descend`) dzieli siatkę na prostokąty i pyta grunt o maksimum w każdym (`highestIn`): prostokąt z gruntem pod najniższym narożnikiem odpada bez próbkowania (Ericson rozdz. 4, maximum mipmaps Tevs i in. 2008). Na równej drodze wystarcza jedno pytanie, a bloczek między rzędami jest widziany (G-1254). Grunt bez `highestIn` czyta wszystkie punkty.
- Dach jest poziomem kontaktu w każdej pozie (G-1266). Pytany tylko przy up.y < `UPRIGHT` (auto na boku albo dachu), u auta na kołach pochylonego nosem w dół przy czołowym uderzeniu w stopień 2 m wchodził w lico 0,09-0,31 m. U auta na kołach przejście odrzuca dach jednym pytaniem `highestIn`, póki grunt jest pod nim; grunt dachu czytany z wysokości podłogi (`seenLower`), a tylko pas dachu poza obrysem podłogi ([groundContacts](ground-contacts.md)).
- Pary lustrzane (G-1227): punkt rozwiązywany sam przed swoim lustrem brał impuls obu i kładł auto na bok. Rzędy przodu, środka i tyłu idą pierwsze, jak przed E1: krawędź leżąca wzdłuż gruntu wychodzi końcami (sedan na boku pod 55° nie pełznie po krawędzi).

## Shape
- Stałe: `packages/sim/src/world/vehicle/body-ground.ts:138 SPACING` (0,3 m), `packages/sim/src/world/vehicle/body-ground.ts:128 UPRIGHT` (auto na kołach dla obrotu i jego przemiatania; kontakt pyta dach w każdej pozie, G-1266), `packages/sim/src/world/vehicle/body.ts:14 DRIVE_OVER`.
- Poziom: `packages/sim/src/world/vehicle/body-ground.ts:166 Level` (siatka `xs` × `zs`, `points` rząd po rzędzie, kolejność `rows`), budowany przez `packages/sim/src/world/vehicle/body-ground.ts:220 levelAt` z `packages/sim/src/world/vehicle/body-ground.ts:162 lines`.
- Bryła modelu: `packages/sim/src/world/vehicle/body-ground.ts:238 Frame` (wysokości poziomów, podłoga, dach), robiona raz na model w `packages/sim/src/world/vehicle/body-ground.ts:255 frameOf` (pyłek, `packages/sim/src/world/vehicle/body-ground.ts:248 FRAMES`).
- Wybór: `packages/sim/src/world/vehicle/body-ground.ts:322 meeting` (pary od końców rzędu do środka) z przejściem `packages/sim/src/world/vehicle/body-ground.ts:281 descend` (węzeł to prostokąt siatki, dzielony dłuższym bokiem do komórki). Drzewo węzłów i pary lustrzane są zrobione raz z poziomem (`Level.nodes`, `Level.pairs`, znaczniki `Level.near` czyszczone przy każdym przejściu: nowa tablica co podkrok kosztowała tyle co reszta kontaktów, G-1266), przejście idzie po liście i pyta grunt z `need` (najniższy narożnik węzła), a `groundContacts` sprawdza grupę tanim `clear` przed kontaktami; zbiór i kolejność punktów bez zmian, co do bitu (`car:probe`).
- Koszt (ADR-0120 E1, `pnpm bench:ab`): jezdnia −25 do −33% wobec main, krawężniki −19%, pole bloczków +51% (limit 2×). Z dachem auta na kołach (G-1266) i znacznikami raz na poziom: jezdnia −11% wobec main, pole bloczków +2,5%, grunt testowy bez `highestIn` +26%.

## Connected to
- Czyta: [CarGround](car-ground.md) (`highestIn` w przejściu, `heightAt` w punktach).
- Woła: [groundContacts](ground-contacts.md) i `bodyUnder` ([obrót na koła](obrot-na-kola.md)), ten sam zbiór punktów.
- `meeting` daje punkty, które mogą dotknąć gruntu; `groundContacts` z nich odsiewa punkty wnętrza rzędów pośrednich niewystające ponad niższy koniec rzędu o `INSIDE` ([groundContacts](ground-contacts.md)). `bodyUnder` czyta wszystkie.
- Wygląda podobnie, ale to nie to: `floorUnder` czyta wszystkie punkty siatki podłogi bez przejścia, a `rowsUnder` tylko rzędy przodu, środka i tyłu; to miary, nie zbiór kontaktów.

## If you change this
- **Hits:** zbiór kontaktów w każdym podkroku każdego auta (bity `pnpm car:probe` wszędzie), miary obrotu na koła przez `bodyUnder`, testy `vehicle-bank` i `vehicle-high-centred`. Kolejność grup ustala kolejność rozwiązywania (lustro, `car:probe mirror`). Zmiana `SPACING` rusza też `floorUnder` i próg testu przyjęcia G-1254.
- **Does not hit:** kół i zawieszenia ([bottomOut](bottom-out.md), `suspensionForces` mają własne promienie); `determinism` (podłoga testowa bez aut); kolizji z bryłami miasta (`collideSolids`).

## Surfaces
Tylko `sim`: `groundContacts` w podkroku, `bodyUnder` w `righting.ts`; sonda `field` mierzy podłogę przez `floorUnder`.

## See
ADR-0120 D2 i E1 (przejście przez `highestIn`, jeden zbiór dla kontaktu i miary). G-1254, G-1195, G-1198, G-1227.
