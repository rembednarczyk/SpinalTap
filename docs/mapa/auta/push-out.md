---
title: pushOut
kind: object
description: wypchnięcie grupy punktów nadwozia z gruntu - pseudo-impulsy pozycji, potem impulsy prędkości z odbiciem
status: verified
date: 2026-12-12
commit: 3b947624
---
# pushOut

`pushOut` wyjmuje z gruntu grupę punktów nadwozia (jeden punkt albo punkt z lustrem) naraz: najpierw rusza i obraca bryłę jak pseudo-impulsami na pełną głębokość, potem zabiera prędkość w grunt impulsami i zwraca je dla tarcia.

## Why this shape
- Solver pozycji Catto (NGS, GDC 2005): bryła wychodzi z gruntu bez zysku prędkości, więc wypchnięcie nie wyrzuca auta w górę. Ruch dzielony między przesunięcie i obrót jak impuls.
- Odbicie Newtona tylko dla pary szybszej niż 1 m/s (`BOUNCE`, jak próg restitution Box2D). Pojedynczy punkt zatrzymany w miejscu: odbijany posyłał 13 grup aut przez garby sondy zamiast 5. e = 0,1 dało najmniej przewrotek (G-1230).
- Pełna głębokość w jednym podkroku, ale ruch skalowany wspólnie (pęd i moment, kierunek zachowany) do `MAX_CORRECTION` 0,2 m na narożnik, który rusza się najbardziej (D4 ADR-0120, `b2_maxLinearCorrection`). Reszta głębokości czeka na następny podkrok: para rozwiązana blokiem przy uwarunkowaniu 2,9e-3 przesunęła sedana o 0,83 m naraz (G-1256).

## Shape
- `packages/sim/src/world/vehicle/contact.ts:141 pushOut`: `solve` na głębokościach, `body.move` sumą pseudo-impulsów i ich momentów przyciętą do `packages/sim/src/world/vehicle/contact.ts:127 MAX_CORRECTION` (ruch narożnika w pierwszym rzędzie z `carried`), potem prędkość w grunt `into`, `solve` z odbiciem dla pary, `body.push`. Zwraca impulsy normalne (N·s).
- Odbicie: `packages/sim/src/world/vehicle/contact.ts:120 BOUNCE` (e 0,1 od 1 m/s).
- Bryła: `packages/sim/src/world/vehicle/contact.ts:13 answer` (`move` bez prędkości, `push` z prędkością). Pary rozwiązuje [solve i block](solve-block.md).

## Connected to
- Woła go tylko [groundContacts](ground-contacts.md), raz na grupę, a jego impulsy ograniczają tarcie `scrape` (`SCRAPE`·jn).
- Wygląda podobnie, ale to nie to: [bottomOut](bottom-out.md) też przesuwa samą pozycję, ale wzdłuż osi auta przy kołach i bez impulsu prędkości.

## If you change this
- **Hits:** wypchnięcia i skoki pozycji w kroku (`pnpm car:probe field`: skok, kroki z wypchnięciem > 5 cm), przewrotki w nieckach, rowach i garbach (`car:probe dips`; G-1235 to miękkość tego kroku), lądowania (`car:probe ledge`), test G-1209 r2 w `vehicle-high-centred`, testy G-1256 w `vehicle-block-pair` (`MAX_CORRECTION` 5 m pada). Zmiana stałych `BOUNCE` rusza `vehicle-bank`.
- **Does not hit:** wyboru punktów i dróg wyjścia ([meeting](meeting.md), `wayOut`); odboju kół (osobny kod w `suspension.ts`); `determinism`.

## Surfaces
Tylko `sim`.

## See
ADR-0120 D4 (limit korekcji `MAX_CORRECTION` 0,2 m, E2, G-1256), D5 i E4 (miękki kontakt `massScale`, `biasRate`, `PUSH`; G-1235). G-1158, G-1227, G-1230, G-1254.
