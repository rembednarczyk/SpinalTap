---
title: CarGround i highestIn
kind: object
description: grunt auta jako pole wysokości widziane z wysokości from, z granicą highestIn (E1 ADR-0120)
status: verified
date: 2026-12-13
commit: 14fc9e92
---
# CarGround i highestIn

`CarGround` to grunt, po którym jedzie auto: wysokość pod punktem (x, z) widziana z wysokości `from`, plus opcjonalne granica `highestIn`, woda, bryły i ściany.

## Why this shape
- Miasto to pole wysokości z piętrami jedno nad drugim (taras nad parkingiem, G-1016), więc jedno pytanie `heightAt(x, z, from)` zamiast siatki kolizyjnej. Koła, nadwozie i obrót na koła czytają ten sam grunt.
- Kontrakt leży w `sim`, nie w `core/ports`: implementuje go i czyta tylko `sim` (ADR-0120 D1). Testy i sondy podają własne grunty jako zwykłe obiekty.
- `highestIn(x0, z0, x1, z1, from)` (D1) daje granicę „nie niżej niż każda próbka w prostokącie”, żeby `meeting` pominął kawałek podłogi bez próbkowania (G-1254). Brak metody znaczy: próbkuj wszystko.
- Opcjonalny szósty argument `need`: wołający (`descend`) pyta tylko, czy granica leży pod `need`. Część granicy, która już sięga `need` (teren chunka przed podniesieniem nawierzchni, `GroundBound` przed `covers` i pokładami), może wrócić od razu, bo odpowiedź na `< need` jest ta sama, a granica pod `need` jest liczona cała. Tak przejście nie liczy reszty granicy w węzłach, które i tak schodzą niżej (czas testów aut po E1, ADR-0083).

## Shape
- Interfejs `packages/sim/src/world/vehicle/car-ground.ts:8 CarGround`: obowiązkowe `packages/sim/src/world/vehicle/car-ground.ts:9 heightAt`; opcjonalne `packages/sim/src/world/vehicle/car-ground.ts:17 highestIn`, `packages/sim/src/world/vehicle/car-ground.ts:19 waterAt`, `packages/sim/src/world/vehicle/car-ground.ts:24 solidIn`, `packages/sim/src/world/vehicle/car-ground.ts:30 wallBy` (zwraca `packages/sim/src/world/vehicle/car-ground.ts:34 WallEdge`).
- Granica mapy: `packages/sim/src/world/drive-surface.ts:104 driveHighestIn` z `packages/sim/src/world/ground-bound.ts:11 GroundBound` (pudełka, komórki brzegowe przycięte do pudełka) i `packages/sim/src/world/ground-max.ts:16 MaxPyramid` (piramida maksimów siatki terenu, Tevs i in. 2008).
- Gra: `packages/sim/src/world/vehicle/world-car.ts:32 driveGround` (wysokość z `packages/sim/src/world/drive-surface.ts:59 driveHeightAt`, woda z `packages/sim/src/world/drive-surface.ts:90 overWater`) i `packages/sim/src/world/vehicle/world-car.ts:25 worldGround` (dokłada `solidIn`, `wallBy`).
- Widok z niższej wysokości `packages/sim/src/world/vehicle/car-ground.ts:41 seenLower` (G-1266): `heightAt` i `highestIn` z `from` obniżonym o `drop`; dach auta na kołach widzi grunt jak podłoga pod nim, więc pokład nad autem (taras nad P-1, wiadukt) nie jest jego gruntem. Obok `outAlong`: jak daleko wzdłuż kierunku punkt wychodzi z gruntu (dla `alongFace`).
- Nakładka `packages/sim/src/world/vehicle/run-over.ts:132 bumpyGround`: leżące ciała jako garby, reszta metod przez `...g`.
- Grunty sond: `tools/car-probes/src/family.ts:85 FLAT`, `tools/car-probes/src/families/dips.ts:42 dipGround`, `tools/car-probes/src/families/field.ts:51 fieldGround`, `tools/car-probes/src/families/save.ts:30 ledgeGround`; testy `packages/sim/test` mają swoje.
- Test właściwości `packages/sim/test/car-ground-bound.test.ts`: granica nie niższa od próbek `heightAt` co 5 cm dla każdego f ≤ from, `heightAt` nie maleje z `from` (jawny wyjątek: P-1, „pod obydwoma wyższe”).

## Connected to
- Czytają: koła (`packages/sim/src/world/vehicle/suspension.ts:11 groundNormal`, `packages/sim/src/world/vehicle/suspension.ts:19 groundHit`), nadwozie (`meeting`, `wayOut`, `contactNormal`, karta [meeting](meeting.md)), obrót na koła (`packages/sim/src/world/vehicle/righting-spots.ts:36 planeAt`, karta [obrót na koła](obrot-na-kola.md)).
- Wygląda podobnie, ale to nie to: `packages/sim/src/world/ground.ts:53 GroundField`, grunt mapy całej symulacji (rozstawianie, nawigacja, strzały). `CarGround` to widok auta na niego, z podniesieniem nawierzchni.

## If you change this
- **Hits:** nowa metoda obowiązkowa łamie każdy grunt testowy i sondy (`tools/car-probes` bierze typ z bieżącego drzewa, `tools/car-probes/src/sim-modules.ts:14 CarGround`). Zmiana znaczenia `from` rusza koła, nadwozie i obrót naraz. `highestIn` w `driveGround` bez nadpisania w `bumpyGround` daje granicę bez garbów, za niską (D1). Nakładka na granicę przekazuje `need` dalej i tylko dodaje nieujemne (jak garb w `bumpyGround`); skrót, który oddałby część niższą od `need`, zmienia zbiór punktów `meeting` (test `need` w `car-ground-bound.test.ts`).
- **Does not hit:** `core/ports` ani zapisu (grunt nie jest zapisywany); złotych hashy `determinism`, `map-ground-golden`, `ground-cut` (ADR-0120 „Złote hashe”: piramida to dane pochodne). Metoda opcjonalna nie rusza gruntów, które jej nie mają.

## Surfaces
Czyta i pisze tylko `sim` (`vehicle-system.ts` składa grunt raz na krok) oraz `tools/car-probes`. UI, engine i app go nie znają.

## See
ADR-0120 D1 i E1 (G-1254). G-1016 (piętra).
