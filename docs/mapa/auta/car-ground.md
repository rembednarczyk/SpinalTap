---
title: CarGround i highestIn
kind: object
description: grunt auta jako pole wysokości widziane z wysokości from; highestIn dopiero w E1 ADR-0120
status: verified
date: 2026-12-12
commit: 47b2fa41
---
# CarGround i highestIn

`CarGround` to grunt, po którym jedzie auto: wysokość pod punktem (x, z) widziana z wysokości `from`, plus opcjonalne woda, bryły i ściany. `highestIn` na main nie istnieje (ghost): to plan D1 ADR-0120.

## Why this shape
- Miasto to pole wysokości z piętrami jedno nad drugim (taras nad parkingiem, G-1016), więc jedno pytanie `heightAt(x, z, from)` zamiast siatki kolizyjnej. Koła, nadwozie i obrót na koła czytają ten sam grunt.
- Kontrakt leży w `sim`, nie w `core/ports`: implementuje go i czyta tylko `sim` (ADR-0120 D1). Testy i sondy podają własne grunty jako zwykłe obiekty.
- `highestIn(x0, z0, x1, z1, from)` (D1) ma dać granicę „nie niżej niż każda próbka w prostokącie”, żeby `meeting` mógł pominąć kawałek podłogi bez próbkowania (G-1254). Brak metody znaczy: próbkuj wszystko.

## Shape
- Interfejs `packages/sim/src/world/vehicle/suspension.ts:10 CarGround`: obowiązkowe `packages/sim/src/world/vehicle/suspension.ts:11 heightAt`; opcjonalne `packages/sim/src/world/vehicle/suspension.ts:13 waterAt`, `packages/sim/src/world/vehicle/suspension.ts:18 solidIn`, `packages/sim/src/world/vehicle/suspension.ts:24 wallBy` (zwraca `packages/sim/src/world/vehicle/suspension.ts:28 WallEdge`).
- Gra: `packages/sim/src/world/vehicle/world-car.ts:32 driveGround` (wysokość z `packages/sim/src/world/drive-surface.ts:59 driveHeightAt`, woda z `packages/sim/src/world/drive-surface.ts:90 overWater`) i `packages/sim/src/world/vehicle/world-car.ts:25 worldGround` (dokłada `solidIn`, `wallBy`).
- Nakładka `packages/sim/src/world/vehicle/run-over.ts:124 bumpyGround`: leżące ciała jako garby, reszta metod przez `...g`.
- Grunty sond: `tools/car-probes/src/family.ts:73 FLAT`, `tools/car-probes/src/families/dips.ts:42 dipGround`, `tools/car-probes/src/families/field.ts:39 fieldGround`, `tools/car-probes/src/families/save.ts:30 ledgeGround`; testy `packages/sim/test` mają swoje.
- Założenie, którego nikt dziś nie sprawdza testem: `heightAt` nie maleje z `from` (D1 dopisuje test właściwości).

## Connected to
- Czytają: koła (`packages/sim/src/world/vehicle/suspension.ts:31 groundNormal`, `packages/sim/src/world/vehicle/suspension.ts:39 groundHit`), nadwozie (`meeting`, `wayOut`, `contactNormal`, karta [meeting](meeting.md)), obrót na koła (`packages/sim/src/world/vehicle/righting-spots.ts:35 planeAt`, karta [obrót na koła](obrot-na-kola.md)).
- Wygląda podobnie, ale to nie to: `packages/sim/src/world/ground.ts:52 GroundField`, grunt mapy całej symulacji (rozstawianie, nawigacja, strzały). `CarGround` to widok auta na niego, z podniesieniem nawierzchni.

## If you change this
- **Hits:** nowa metoda obowiązkowa łamie każdy grunt testowy i sondy (`tools/car-probes` bierze typ z bieżącego drzewa, `tools/car-probes/src/sim-modules.ts:14 CarGround`). Zmiana znaczenia `from` rusza koła, nadwozie i obrót naraz. `highestIn` w `driveGround` bez nadpisania w `bumpyGround` daje granicę bez garbów, za niską (D1).
- **Does not hit:** `core/ports` ani zapisu (grunt nie jest zapisywany); złotych hashy `determinism`, `map-ground-golden`, `ground-cut` (ADR-0120 „Złote hashe”: piramida to dane pochodne). Metoda opcjonalna nie rusza gruntów, które jej nie mają.

## Surfaces
Czyta i pisze tylko `sim` (`vehicle-system.ts` składa grunt raz na krok) oraz `tools/car-probes`. UI, engine i app go nie znają.

## See
ADR-0120 D1 i E1. G-1254 w naprawie (gałąź `fix/g1254-highestin`, E1 ADR-0120): po jej scaleniu kontrakt przechodzi do `car-ground.ts`, a cytaty tej karty trzeba przesunąć. G-1016 (piętra).
