---
title: bottomOut
kind: object
description: koło za odbojem jako sztywny kontakt z nadkolem - przesunięcie samej pozycji, oś po osi, para kół naraz
status: verified
date: 2026-12-12
commit: 3b947624
---
# bottomOut

`bottomOut` to twardy limit zawieszenia: koło, którego promień jest krótszy niż skok z odbojem, opiera się o nadkole, więc bryła idzie w górę wzdłuż swojej osi o nadmiar, oś po osi i oba koła osi naraz, bez impulsu prędkości.

## Why this shape
- Grunt, który wszedł pod koło za odbój od razu (auto postawione okrakiem na krawężniku 0,3 m), brały sprężyna i odbój na limicie (37 kN na koło) i tłumik czytający skok promienia jako prędkość (120 kN w podkroku): auto przewracało się przy 2 m/s (G-1203). Wzorzec: limit zawieszenia PhysX (`PxVehiclePhysXSuspensionLimitConstraintParams`) rozwiązywany samą pozycją jak NGS Catto.
- Para kół osi przez `solve` (G-1255). Koło po kole od lewej dawało lewemu całość i rozjeżdżało start i jego lustro o 1,6e-3 w 2 s nad niecką.
- Bez impulsu prędkości: jeden taki impuls przed pozostałymi kładł auto lądujące na nierównym gruncie na bok. Prędkość w odbój bierze sprężyna z tłumikiem (`strutSpeed`).

## Shape
- `packages/sim/src/world/vehicle/suspension.ts:145 bottomOut`: wołany z `packages/sim/src/world/vehicle/suspension.ts:190 suspensionForces` przed siłami, z progiem `reach - travel - STOP`; po trzymaniu promienie liczone od nowa (`packages/sim/src/world/vehicle/suspension.ts:112 wheelRays`).
- Osie: `packages/sim/src/world/vehicle/suspension.ts:121 AXLES` (przód, potem tył; kolejność zachowuje lustro). Odbój: `packages/sim/src/world/vehicle/suspension.ts:51 STOP` (0,1 m), bez oddawania pchnięcia na wyjściu `packages/sim/src/world/vehicle/suspension.ts:65 REBOUND`.
- Prędkość rozpórki trzymanego koła: `packages/sim/src/world/vehicle/suspension.ts:177 strutSpeed`.
- Para: [solve i block](solve-block.md) wzdłuż `up` bryły; zakłada k12 > 0 dla kół osi (test `vehicle-axle-k12`: 7 modeli, pochylenie i przechył do 80°; tylna oś trolejbusa ma zapas 0,5% k11, G-1259).

## Connected to
- Część zawieszenia (krok 1-2 podkroku, karta procesu [driveCar](drive-car.md)), przed [groundContacts](ground-contacts.md).
- Czyta [CarGround](car-ground.md) tylko przez promienie kół (`groundHit`, `keptContact`).
- Wygląda podobnie, ale to nie to: [pushOut](push-out.md) (nadwozie, wzdłuż normalnej gruntu, z impulsem prędkości).

## If you change this
- **Hits:** zjazdy z uskoków i lądowania (`pnpm car:probe ledge`), auto okrakiem na krawężniku i grzbiecie (`vehicle-bank`, G-1203), lustro osi (`car:probe mirror`, G-1255), postawienie na koła przez `righting` na grzbiecie.
- **Does not hit:** nadwozia przeciw gruntowi (`groundContacts`); zsuwania z krawężnika przez normalną koła (G-1225 to `groundNormal`, nie odbój); `determinism`.

## Surfaces
Tylko `sim`. ADR-0120 D3 zostawia kod bez zmian. Próg `CONDITION` w `block` go nie dotyczy: para kół osi ma uwarunkowanie ok. 0,97.

## See
ADR-0120 D3, E2. G-1203, G-1230 (`REBOUND`), G-1255.
