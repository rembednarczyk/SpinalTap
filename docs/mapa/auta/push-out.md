---
title: pushOut
kind: object
description: miękkie wypchnięcie grupy punktów nadwozia z gruntu - pseudo-impulsy pozycji, potem impulsy prędkości z odbiciem
status: verified
date: 2026-12-12
commit: d7281fcc
---
# pushOut

`pushOut` wyjmuje z gruntu grupę punktów nadwozia (jeden punkt albo punkt z lustrem) naraz i miękko w podkroku `h` (ADR-0120 D5, G-1235): najpierw rusza i obraca bryłę jak pseudo-impulsami o część głębokości, potem zabiera część prędkości w grunt impulsami i zwraca je dla tarcia.

## Why this shape
- Solver pozycji Catto (NGS, GDC 2005): bryła wychodzi z gruntu bez zysku prędkości, więc wypchnięcie nie wyrzuca auta w górę. Ruch dzielony między przesunięcie i obrót jak impuls.
- Odbicie Newtona tylko dla pary szybszej niż 1 m/s (`BOUNCE`, jak próg restitution Box2D). Pojedynczy punkt zatrzymany w miejscu: odbijany posyłał 13 grup aut przez garby sondy zamiast 5. e = 0,1 dało najmniej przewrotek (G-1230).
- Miękki kontakt Box2D v3 (`b2MakeSoft`, Catto „Soft Constraints”): 12 Hz, ζ 0,5, przy h = 1/240 s `massScale` 0,292 i `biasRate` 57/s. Ruch pozycji min(`biasRate`·głębokość, `PUSH` 3 m/s)·h, impuls prędkości `massScale` prędkości w grunt. Sztywny samotny narożnik zderzaka zatrzymany w jednym podkroku przewracał auto na bok w niecce (26 przebiegów sondy, G-1235); miękki rozkłada impuls na kilka podkroków, a lustro zdąży dojść. Odstępstwo od D5: punkt wolniejszy niż `REST` 0,05 m/s zatrzymany w całości (zamiast relaksu Box2D), bo auto na dachu zachowywało 0,10 m/s w grunt i nie zasypiało. Drugie odstępstwo (runda 3, v1668): lico stopnia terenu (normalna bardziej płaska niż 60°) sztywne, bo przy czołowym uderzeniu koła pchały auto w lico, a dach wchodził w nie 12-60 cm; punkt pary już odchodzący nie jest zmiękczany (jak przycięcie impulsu do 0 w Box2D).
- Ruch skalowany wspólnie (pęd i moment, kierunek zachowany) do `MAX_CORRECTION` 0,2 m na narożnik, który rusza się najbardziej (D4 ADR-0120, `b2_maxLinearCorrection`). Reszta czeka na następny podkrok: para rozwiązana blokiem przy uwarunkowaniu 2,9e-3 przesunęła sedana o 0,83 m naraz (G-1256).

## Shape
- `packages/sim/src/world/vehicle/contact.ts:192 pushOut`: `solve` na min(`biasRate`·głębokość, `PUSH`)·h (lico: pełna głębokość), `body.move` sumą pseudo-impulsów i ich momentów przyciętą do `packages/sim/src/world/vehicle/contact.ts:132 MAX_CORRECTION` (ruch narożnika w pierwszym rzędzie z `carried`), potem prędkość w grunt `into` zmiękczona (`soften`: `massScale`, poniżej `REST` całość, odbicie dla pary), `solve`, `body.push`. Zwraca impulsy normalne (N·s).
- Odbicie: `packages/sim/src/world/vehicle/contact.ts:125 BOUNCE` (e 0,1 od 1 m/s).
- Miękkość: `packages/sim/src/world/vehicle/contact.ts:153 SOFT`, `packages/sim/src/world/vehicle/contact.ts:154 PUSH`, `packages/sim/src/world/vehicle/contact.ts:161 REST`, `packages/sim/src/world/vehicle/contact.ts:165 soft` (`b2MakeSoft`), lico sztywne `packages/sim/src/world/vehicle/contact.ts:170 FACE_UP`.
- Bryła: `packages/sim/src/world/vehicle/contact.ts:13 answer` (`move` bez prędkości, `push` z prędkością). Pary rozwiązuje [solve i block](solve-block.md).

## Connected to
- Woła go tylko [groundContacts](ground-contacts.md) z h podkroku, raz na grupę, a jego impulsy ograniczają tarcie `scrape` (`SCRAPE`·jn).
- Wygląda podobnie, ale to nie to: [bottomOut](bottom-out.md) też przesuwa samą pozycję, ale wzdłuż osi auta przy kołach i bez impulsu prędkości.

## If you change this
- **Hits:** wypchnięcia i skoki pozycji w kroku (`pnpm car:probe field`: skok, kroki z wypchnięciem > 5 cm), przewrotki w nieckach, rowach i garbach (`car:probe dips`; G-1235 to miękkość tego kroku), lądowania (`car:probe ledge`), test G-1209 r2 w `vehicle-high-centred`, testy G-1256 w `vehicle-block-pair` (`MAX_CORRECTION` 5 m pada). Zmiana stałych `BOUNCE` rusza `vehicle-bank`. Miękkość: `vehicle-bank` G-1235 (24 Hz pada), G-1198 grzbiet i uskok (3 Hz pada), `vehicle-soft-contact` (zanurzenie do 5 cm, `PUSH` 30 m/s pada), `vehicle-righting` „tipped off a ledge” (`REST` 0 pada), lico stopnia (`FACE_UP` 0 pada), para z punktem odchodzącym; podłoga w bloku głębiej (`car:probe field`, próg 2 cm E1).
- **Does not hit:** wyboru punktów i dróg wyjścia ([meeting](meeting.md), `wayOut`); odboju kół (osobny kod w `suspension.ts`); `determinism`.

## Surfaces
Tylko `sim`.

## See
ADR-0120 D4 (limit korekcji `MAX_CORRECTION` 0,2 m, E2, G-1256), D5 i E4 (miękki kontakt `massScale`, `biasRate`, `PUSH`; G-1235). G-1158, G-1227, G-1230, G-1254.
