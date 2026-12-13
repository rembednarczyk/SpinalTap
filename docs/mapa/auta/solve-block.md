---
title: solve i block
kind: object
description: najmniejsze impulsy jednego punktu albo pary (LCP 2x2, blok Box2D) dla nadwozia, tarcia i odboju
status: verified
date: 2026-12-12
commit: 3b947624
---
# solve i block

`solve` zwraca najmniejsze impulsy `x >= 0` wzdłuż kierunków w jednym punkcie albo w parze punktów bryły tak, żeby prędkość (albo przesunięcie) każdego punktu wzdłuż kierunku wzrosła co najmniej o `b`; parę rozwiązuje `block`.

## Why this shape
- Dwa punkty krawędzi bryły rozwiązywane po kolei dają pierwszemu całość i kładą auto na bok na gruncie równym pod obiema stronami (G-1227). Para naraz to solver blokowy Box2D (`b2ContactSolver::SolveVelocityConstraints`): LCP dwóch niewiadomych, cztery przypadki po kolei.
- Jeden kod dla trzech miejsc: wypchnięcie pozycji, impuls prędkości i tarcie nadwozia oraz odbój osi (G-1255).
- Para źle uwarunkowana (oba punkty w jednym miejscu) ma próg Box2D (`k_maxConditionNumber` 1000). Przy progu 1e-6 para podłogi w przeciwległych licach bloków (6,5e-6) szła do bloku i pseudo-impulsy rzędu 1e4 razy głębokość rzucały auto o 1,4-24 m na dach (G-1256). Przypadki po kolei dawały całość pierwszemu punktowi i łamały lustro.

## Shape
- `packages/sim/src/world/vehicle/contact.ts:109 solve`: macierz `k(i, j)` z `couple` bryły; jeden punkt to `b/k`, dwa to `block`.
- `packages/sim/src/world/vehicle/contact.ts:84 block`: blok, gdy `det > CONDITION·k11·k22` (`packages/sim/src/world/vehicle/contact.ts:59 CONDITION` 1e-3), potem przypadki `[x1, 0]`, `[0, x2]`, `[0, 0]`.
- Para źle uwarunkowana: `packages/sim/src/world/vehicle/contact.ts:69 oneSpot`. Kierunki zgodne (k12 > 0): jeden kontakt w środku pary z większym `b`, impuls po równo. Przeciwne: sam punkt z większym `b`, przy remisie żaden (lustro zamienia punkty).
- Para przeciwna w kontakcie nadwozia: `packages/sim/src/world/vehicle/contact.ts:102 opposed` (n1·n2 < 0 i źle uwarunkowana). `groundContacts` wysyła ją wzdłuż twarzy poziomu, zanim dojdzie do `block`.
- Odpowiedź bryły: `packages/sim/src/world/vehicle/contact.ts:13 answer` (`give`, `couple`, `push` dla prędkości, `move` i `shift` dla samej pozycji; bezwładność z `packages/sim/src/world/vehicle/body.ts:25 inertia`).

## Connected to
- Wołają: [pushOut](push-out.md) (pozycja i prędkość), tarcie `scrape` w [groundContacts](ground-contacts.md), [bottomOut](bottom-out.md) (oś po osi).
- Wygląda podobnie, ale to nie to: iteracyjny Gauss-Seidel między grupami w `groundContacts` (grupy dalej po kolei, blok działa tylko wewnątrz pary).

## If you change this
- **Hits:** wszystkie trzy miejsca naraz: kontakt nadwozia, tarcie i odbój. Próg `CONDITION` rusza G-1256 (para w przeciwległych licach bloków; test `vehicle-block-pair`, mutacja 1e-6 pada) i lustro (`pnpm car:probe mirror`; para zgodna jako „pierwszy bierze całość” łamie symetrię, pada test symetrii pary w `vehicle-block-pair`). `answer` czytają tylko `body-ground.ts` i `suspension.ts`.
- **Does not hit:** wyboru punktów ([meeting](meeting.md)) ani dróg wyjścia (`wayOut`); sił zawieszenia i opon; `determinism`.

## Surfaces
Tylko `sim/world/vehicle`. Test `vehicle-axle-k12` sprawdza `k12 > 0` kół każdej osi dla `bottomOut` (7 modeli, pochylenie i przechył do 80°, G-1259).

## See
ADR-0120 D3 (próg `1e-3` jak Box2D, para przeciwna wzdłuż `up` bryły, para zgodna jako jeden kontakt w środku), E2 (G-1256). G-1227, G-1255.
