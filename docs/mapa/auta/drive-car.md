---
title: Podkrok driveCar
kind: process
description: krok 60 Hz auta na kołach - kolejność wywołań od vehicle-system do groundContacts i dane między nimi
status: verified
date: 2026-12-13
commit: 565f67ad
---
# Podkrok driveCar

Krok 60 Hz auta: `vehicle-system` woła `driveCar` dla każdego auta, a `driveCar` dzieli krok na 4 podkroki (h = 1/240 s). W każdym idą zawieszenie z odbojem, napęd i opony, aerodynamika, całkowanie bryły i na końcu nadwozie przeciw gruntowi.

## Input → Movement → Output
- **Input:** stan auta (`pos`, `q`, `vel`, `ang`, `wheels[]`, `controls`), wejście gracza albo kierowcy policji (albo `null`), grunt [CarGround](car-ground.md), `dt`.
- **Output:** nowy stan bryły i kół (`w.load`, `w.contact`, `w.normal`, `w.compression`), `shifted` dla dźwięku zmiany biegu. Kontakty nadwozia nie są nigdzie zapisywane: zostaje tylko ich skutek w stanie bryły.

## Steps
1. `packages/sim/src/systems/vehicle-system.ts worldGround` raz na krok, potem po autach według id: `packages/sim/src/systems/vehicle-system.ts driveCar` z gruntem `bumpyGround(ground, lying)` (leżące ciała jako garby).
2. `packages/sim/src/world/vehicle/step.ts driveCar`: śpiące auto bez wejścia wraca od razu; `packages/sim/src/world/vehicle/step.ts easeControls` raz na krok; obrót na koła w toku (`packages/sim/src/world/vehicle/righting.ts stepRighting`) zastępuje cały krok ([obrót na koła](obrot-na-kola.md)).
3. Tryb: `packages/sim/src/world/vehicle/drive-mode.ts driveModeOf`; w każdym podkroku po sprężynach `packages/sim/src/world/vehicle/righting.ts crawls` (auto osadzone podwoziem bez miejsca do obrotu pełznie na pedale kierowcy, G-1267; po sprężynach, bo obciążeń kół nie ma w zapisie), kierunek napędu idzie do kontaktów jako `along`; koła to `packages/sim/src/world/vehicle/drive-mode.ts WHEELS`, które woła `packages/sim/src/world/vehicle/step.ts SUBSTEPS` razy `substep`. Repulsory idą `packages/sim/src/world/vehicle/hover.ts stepHover` i tej karty nie dotyczą.
4. `packages/sim/src/world/vehicle/step.ts substep`, w tej kolejności:
   1. biegi `packages/sim/src/world/vehicle/drivetrain.ts automatic`;
   2. `packages/sim/src/world/vehicle/suspension.ts suspensionForces`: promienie kół, [bottomOut](bottom-out.md) (sama pozycja, przed siłami), promienie od nowa, siły sprężyn wzdłuż `groundNormal`; zapisuje `w.load`, `w.contact`, `w.normal`;
   3. `packages/sim/src/world/vehicle/drivetrain.ts wheelTorques` i `packages/sim/src/world/vehicle/tyre.ts tyreForces` (czytają obciążenia z kroku 2);
   4. `packages/sim/src/world/vehicle/step.ts aeroForces`;
   5. suma sił i momentów, `packages/sim/src/world/vehicle/body.ts integrateBody` (półjawny Euler);
   6. [groundContacts](ground-contacts.md): grupy z [meeting](meeting.md), [pushOut](push-out.md), tarcie przez [solve i block](solve-block.md) (bez tarcia na kierunku `along`, w poprzek i pod prąd tarcie zostaje).
5. Po podkrokach: `packages/sim/src/world/vehicle/step.ts holdStill` (hamowane auto trzymane w miejscu), `packages/sim/src/world/vehicle/righting.ts watchOverturn` (czyta `w.load` z ostatniego podkroku), sen po sekundzie bezruchu (`packages/sim/src/world/vehicle/step.ts STILL`).
6. Po `driveCar` w `vehicle-system`: `packages/sim/src/world/vehicle/world-car.ts catchFallen`, `packages/sim/src/world/vehicle/world-car.ts collideSolids`, `packages/sim/src/world/vehicle/world-car.ts collideTraffic`, `packages/sim/src/world/vehicle/world-car.ts collideBodies`, `packages/sim/src/world/vehicle/run-over.ts runOverLying`.
7. Po wszystkich autach `packages/sim/src/world/vehicle/push-player.ts partPlayer`: Seki pieszo i auta z fizyką rozdzielone względem miejsca sprzed kroku (`stood`). Z przodu i z tyłu auto cofa swój krok i traci prędkość w jej stronę, z boku ustępuje ona, a gdy nie ma miejsca, auto staje, a ona może wyjść z klina wzdłuż boku (`packages/sim/src/world/vehicle/beside-car.ts wedged`, wspólne z `packages/sim/src/systems/traffic-push.ts`). Radiowóz z załogą od `THROUGH_SPEED` przez nią przechodzi (ADR-0136 §2, G-1088).

## If you change this
- **Hits:** kolejność w `substep` zmienia bity każdego auta (`pnpm car:probe` wszędzie). Sonda lustra odtwarza krok po swojemu (`easeControls` i `SUBSTEPS` razy `substep`, `tools/car-probes/src/families/mirror.ts firstSubstep`), więc nowy krok w `driveCar` między podkrokami trzeba tam dopisać. Zmiana `SUBSTEPS` zmienia h, a z nim progi zależne od kroku (miękkość `pushOut` z `soft(h)`).
- **Does not hit:** repulsorów (`stepHover`); kolizji z bryłami, ruchem i Seki (kroki 6 i 7, po `driveCar`); `determinism` (podłoga testowa bez aut, ADR-0120 „Złote hashe”).

## Surfaces
`vehicle-system` (gra), testy `packages/sim/test/vehicle-*.test.ts`, wszystkie rodziny [car:probe](car-probe.md) (wołają `driveCar` wprost).

## See
ADR-0120 „Podkrok auta dziś” (ten sam przebieg prozą, z liczbami punktów sedana), ADR-0097 §2.6 (podkroki 240 Hz).
