---
title: groundContacts
kind: object
description: kontakt nadwozia z gruntem w podkroku - punkt pod gruntem, droga wyjścia, wypchnięcie i tarcie
status: verified
date: 2026-12-13
commit: 14fc9e92
---
# groundContacts

`groundContacts` to ostatni krok podkroku auta: każdy punkt bryły pod gruntem dostaje drogę wyjścia i głębokość, a grupa (punkt z lustrem) idzie razem do `pushOut` i do tarcia `scrape`.

## Why this shape
- Promienie kół wnoszą auto tylko na to, czego sięgają. Skarpa wyższa niż mocowania (niecka W-3) wpuszczała nadwozie w teren i pod mapę (G-1158). Nadwozie ma więc własny kontakt jak podwozie `btRaycastVehicle` z bryłą sztywną.
- Stopnie terenu są dla bryły bryłami: punkt wychodzi krótszą drogą, bokiem przez lico stopnia albo w górę (najmniejsze nakładanie się osi rozdzielającej, G-1158 r5). Normalna z różnic jednostronnych z minmod, bo różnica centralna czytała stopień 2 m jako zbocze 76° (G-1158 r4).
- Na krawędzi stopnia normalna twarzy bryły zamiast normalnej gruntu, tylko poza stożkiem tarcia (G-1204, jak `btAdjustInternalEdgeContacts`).
- Punkt i lustro razem (G-1227), lustro dołącza w `SLOP` 5 mm nad gruntem.
- Punkt między bokami w rzędach pośrednich (nie przód, środek, tył) wchodzi do kontaktów tylko wtedy, gdy grunt pod nim jest wyżej niż pod niższym końcem rzędu o więcej niż `packages/sim/src/world/vehicle/body-ground.ts:158 INSIDE` 0,05 m (ADR-0120 E1 runda 2): rząd leżący w poprzek brzegu rowu trzymają jego końce, a osobne impulsy par wnętrza przewracały auta w rowie (sonda ditch 16 -> 88 na bok). Przód, środek i tył zostają w całości: bez nich nos auta zrzuconego przodem na płaski grunt wchodził 1,7-2,1 cm (test `vehicle-floor-inside`, runda 3).
- Para w przeciwległych licach dwóch bloków (drogi wyjścia przeciwne, para źle uwarunkowana) wychodzi wzdłuż twarzy poziomu, a nie bokiem: żaden ruch bryły nie wyjmuje obu punktów bokiem, a odwrócony prawie osobliwy blok rzucał auto o 1,4-24 m (G-1256, ADR-0120 D3).

## Shape
- Wejście: `packages/sim/src/world/vehicle/body-ground.ts:432 groundContacts` (z h podkroku dla miękkiego `pushOut`, ADR-0120 E4); poziomy podłoga i dach w każdej pozie (G-1266; wcześniej dach tylko przy up.y < `UPRIGHT`), grupy z [meeting](meeting.md). Dach auta na kołach (up.y ≥ `UPRIGHT`) czyta grunt przez `packages/sim/src/world/vehicle/car-ground.ts:41 seenLower`, z wysokości podłogi pod nim: pokład do 0,5 m nad dachem (krawężnik `STEP` w `driveHeightAt`) nie jest jego gruntem, a stopień terenu jest. Czytany jest tylko pas dachu wystający przy pochyleniu poza obrys podłogi (`over`, z tolerancją `SLOP`), a przy wysięgu do `SLOP` dach wcale: nad podłogą grunt spotyka najpierw podłoga, a cała siatka dachu na gruncie bez granicy wydłużała testy `vehicle-righting-solids` o 30-50% (CI #1729). Głębokość dachu w licu 2 m przez to do 2,6 cm.
- Punkt pod gruntem: wewnętrzne `packages/sim/src/world/vehicle/body-ground.ts:437 under` (grunt czytany na nowo w każdej grupie, bo kontakt przesuwa bryłę), droga wyjścia `packages/sim/src/world/vehicle/body-ground.ts:106 wayOut`.
- Droga wyjścia: bokiem w ośmiu kierunkach `packages/sim/src/world/vehicle/body-ground.ts:54 AROUND` do `packages/sim/src/world/vehicle/body-ground.ts:51 FACE` (0,5 m co 5 cm); w górę wzdłuż `packages/sim/src/world/vehicle/body-ground.ts:44 contactNormal` (z `packages/sim/src/world/vehicle/body-ground.ts:36 minmod`) albo `packages/sim/src/world/vehicle/body-ground.ts:79 edgeNormal`; głębiej niż `packages/sim/src/world/vehicle/body-ground.ts:30 WALL` (0,5 m) bez lica w pobliżu: brak kontaktu (druga strona ściany).
- Para przeciwna: `packages/sim/src/world/vehicle/contact.ts:102 opposed`, potem `packages/sim/src/world/vehicle/body-ground.ts:394 alongFace` (normalna `up` bryły dla podłogi, jak `edgeNormal`, głębokość do wierzchu gruntu razy `up.y`; bez zmiany, gdy twarz nie patrzy w niebo).
- Kontakt: `packages/sim/src/world/vehicle/contact.ts:47 Contact` (r od środka masy, n, głębokość). Lustro: `packages/sim/src/world/vehicle/body-ground.ts:145 SLOP`.
- Po grupie: [pushOut](push-out.md), potem tarcie Coulomba `packages/sim/src/world/vehicle/body-ground.ts:446 scrape` (do `packages/sim/src/world/vehicle/body-ground.ts:24 SCRAPE` 0,5 impulsu normalnego, para przez `solve`); gdy auto pełznie (`along`, G-1267), poślizg w kierunku napędu kół jest bez tarcia (`freed`), w poprzek i pod prąd zostaje.

## Connected to
- Woła go `packages/sim/src/world/vehicle/step.ts:81 substep` po `integrateBody` (karta procesu [driveCar](drive-car.md)).
- Czyta [CarGround](car-ground.md) (`heightAt` wiele razy na punkt w `wayOut` i normalnych), [meeting](meeting.md); pisze `pos`, `q`, `vel`, `ang` auta przez [pushOut](push-out.md) i [solve i block](solve-block.md).
- Wygląda podobnie, ale to nie to: `groundNormal` w `suspension.ts` (różnica centralna, dla kół, G-1225 o niej) i `collideSolids` (bryły miasta, po `driveCar`).

## If you change this
- **Hits:** każdy podkrok każdego auta: `pnpm car:probe dips,mirror,field,ledge` (przewrotki, lustro, skoki), testy `vehicle-bank`, `vehicle-high-centred`, `vehicle-righting`. `SCRAPE` czyta też `highCentred` w `righting.ts`. Kolejność grup to kolejność Gaussa-Seidla między grupami.
- **Does not hit:** promieni kół i siły zawieszenia (G-1225 jest po stronie kół, `groundNormal`); `determinism`; zapisu (stan auta bez nowych pól).

## Surfaces
Tylko `sim`. Sondy sterują nim przez `driveCar`.

## See
Komentarz na początku `body-ground.ts` (wzorce Bullet, Box2D, ODE). G-1158, G-1204, G-1227; G-1254 (punkty, których `meeting` nie daje), G-1256 (para w przeciwległych licach, `alongFace`).
