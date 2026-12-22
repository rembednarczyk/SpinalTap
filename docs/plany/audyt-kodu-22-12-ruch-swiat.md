# Audyt ruchu i świata w sim (część R), 22.12

Main 021e05fd, ruch uliczny z gałęzi feat/adr0133-p2b2 (976e85b6). Repozytorium tylko do odczytu, sondy we własnym worktree (usunięty).

## Podsumowanie
Nowych znalezisk: 8 (S1: 0, S2: 1, S3: 2, S4: 5). Sondą potwierdzone są R1, R2, R3 i R4, reszta ma ślad w kodzie.
Dwa pierwsze błędy mają jedną przyczynę: wsiadanie do auta nie kasuje stanu ruchu pieszego (podciągania i drabiny). Po wysiadce podciąganie przenosi Seki w miejsce sprzed jazdy, a drabina odbiera jej ruch.
Jedna linijka w `boarded()` zamyka oba; wzorzec jest już w `metro-ride.ts:28`.
Trzeci widoczny błąd to wyrzucony kierowca, który ucieka na stałej wysokości i na pochyłej jezdni biegnie w powietrzu albo pod nią.
Fizyka kół, zawieszenia, prostowania i zderzeń, streaming, metro, sabotaż, windy, drzwi, przechodnie i tłum: w czytaniu bez nowych błędów.
Zakazy (Math.random, Date.now, performance.now, any) w przeczytanych plikach są zachowane.

## Tabela
| ID | Waga | Pewność | Gdzie | Co |
|---|---|---|---|---|
| R1 | S2 | sonda (2 z 2 prób) | sim/src/systems/vehicle-system.ts:281 `boarded`, movement-system.ts:534 | wsiadanie w trakcie podciągania: po wysiadce teleport na miejsce sprzed jazdy |
| R2 | S3 (skutek jak S2, zasięg: jedna drabina) | sonda, układ aut ustawiony ręcznie | vehicle-system.ts:281, ladder-system.ts:194 (`all.length === 0`) | wsiadanie z drabiny: po wysiadce Seki nie może chodzić ani skoczyć |
| R3 | S3 | sonda (40 miejsc) | sim/src/world/vehicle/ejected-driver.ts:156 | wyrzucony kierowca biegnie na stałej wysokości |
| R4 | S4 | sonda | vehicle-system.ts:475 `retireOldest` | znika auto o najniższym id, a nie najdawniej zostawione |
| R5 | S4 | ślad | vehicle-system.ts:139 `breakIn`, stowage.ts:77 | włamanie do auta z ciałem w bagażniku: bagażnik znów pusty |
| R6 | S4 | ślad (gałąź p2b2) | traffic-system.ts:725 | spłoszony kierowca bierze zawrotkę 1,7 razy szybciej niż jego zwykła prędkość |
| R7 | S4 | ślad | vehicle-system.ts:405, vehicle/step.ts `driveCar(grip = 1)` | parametr przyczepności nieużywany |
| R8 | S4 | ślad | vehicle-system.ts:96-99 | komentarz mówi o przejęciu prędkości, kod jej nie przenosi |

## Szczegóły
**R1.** Scenariusz: Seki skacze na zaparkowane auto, zaczyna się podciąganie (0,5 s) i w tym czasie gracz wciska klawisz akcji; podpowiedź „włam się” jest wtedy aktywna. `breakIn` i `getIn` nie patrzą na `player.mantle`, `placeSeat` (linia 225) zeruje tylko `fall`, a `movementSystem` pomija kierującą, więc podciąganie czeka zamrożone. Po wysiadce `stepMantle` kończy je od `from` do `to` sprzed jazdy. Sonda, 1 s po wysiadce: van po 20,1 m jazdy, Seki stoi 0,5 m od miejsca wsiadania i 20,0 m od auta; hatchback po 3,4 m jazdy, odpowiednio 0,4 m i 3,4 m. Zasięg skoku rośnie z długością jazdy: po dojechaniu na drugi koniec miasta wraca tam, skąd ruszyła, z pominięciem ścian. Okno 0,5 s na klawisz jest wąskie, ale naturalne przy mieszaniu skoku i akcji przy aucie. Próba obalenia: podciąganie nie jest kasowane nigdzie po drodze (`toTheDoor`, `endAct`, `stepOut`). Metro kasuje fall, climb i mantle, przejęcie i noszenie ciała ich zabraniają. Poprawka: `boarded()` usuwa `climb`, `mantle` i `fall` (z LadderClimb off), albo wsiadanie jest wtedy odrzucane; test na oba stany. Pakiet: Simulation.

**R2.** Scenariusz: Seki wisi nisko na drabinie, auto stoi do 2,4 m od niej (różnica wysokości do 2 m), klawisz akcji wsadza ją do auta z ustawionym `climb`. Dalej są dwa skutki. (a) Drabina nadal wczytana: po wysiadce `climb` trwa, `movementSystem` ją pomija, a W wspina ją w powietrzu obok auta (sonda R1b: 9 m od drabiny, `climb: true`). Gdy w czasie jazdy gaz dowiezie ją do szczytu, `mantle` na dach zadziała po wysiadce jak w R1. (b) Drabina odstreamowana i żadnej innej w świecie: `if (all.length === 0) return;` stoi przed obsługą `p.climb`, więc zejście opisane w komentarzu „The ladder streamed out under the climber: drop” się nie wykonuje. Sonda: 3 s chodzenia i skok po wysiadce dają przesunięcie 0,00 m. Wyjście tylko przez ponowne wsiadanie, powrót pod drabinę albo wczytanie. Zastrzeżenie: w sondzie auto przy drabinie i zmiana auta na dalekie były ustawione z kodu. Zasięg jest mały: w mieście jest jedna drabina na poziomie ulicy (pawilon Alchemii, x 424,1, z -1,3), pozostałe cztery są w podziemiach W-3. Najbliższe zaparkowane auto stoi 121,6 m od niej, najbliższy punkt pasa ruchu 13,0 m, więc gracz musi tam sam podjechać; nie sprawdziłem, czy dojazd jest wolny. Każda nowa drabina przy ulicy podniesie wagę. Poprawka: jak w R1, a dodatkowo wczesny powrót w ladder-system dopiero po obsłudze `climb`. Pakiet: Simulation.

**R3.** `run()` ustawia `position: { x, y: e.position.y, z }`, więc kierowca wyrzucony przy kradzieży biegnie 8 s po 5,5 m/s (do 44 m) na wysokości progu auta. `struck.ts` też trzyma dla niego wysokość miejsca. Sonda na 40 miejscach pasów w całym mieście: największa różnica między stopami a jezdnią ma medianę 0,51 m, ponad 0,3 m w 31 z 40, ponad 1 m w 9 z 40, co najmniej 2 m w 4, największa 5,3 m (część to krawędzie wiaduktów i skarp). Zdarza się przy każdej kradzieży auta z ruchu na pochyłości i widać to od razu. Poprawka: `y` z `roadHeightAt`/`groundAt` co krok, z opadaniem jak u innych pieszych. Pakiet: Simulation.

**R4.** Komentarz: „the one she left longest ago goes”. Kod sortuje po id, czyli po kolejności pierwszego wsiadania. Seki bierze auta A, B, C, wraca do A, przyjeżdża nim i kradnie kolejne: znika A, z którego właśnie wysiadła, na jej oczach, razem z ciałem w bagażniku i uszkodzeniami. Sonda: przy trzech własnych autach włamanie usuwa zawsze najniższe id. Poprawka: zapamiętać krok opuszczenia auta (także w zapisie) i sortować po nim, a auto w zasięgu wzroku pomijać. Simulation, zapis: Persistence.

**R5.** Reguła bagażników: jedno ciało na bagażnik, na stałe. Zaparkowane auto trzyma to we fladze `stowedTrunkFlag(place)`, własne w `car.trunk`. `breakIn` przenosi uszkodzenia, ale flagi bagażnika nie czyta, więc po włamaniu do auta z ukrytym ciałem `trunk` jest puste i mieści drugie. Poprawka: `e.car.trunk = hasFlag(flags, stowedTrunkFlag(place))` w `breakIn`. Simulation.

**R6.** `want = Math.min(want, TURN_SPEED)` na zawrotce (linia 718) jest nadpisywane przez `want = plan.speed * FLEE` (linia 725). Strzał obok auta na zawrotce: samochód bierze ją z prędkością ucieczki, mimo że tor jest liczony na TURN_SPEED. Poprawka: ograniczenie zawrotki po bloku paniki. Simulation, najlepiej jeszcze w p2b2.

**R7.** `driveCar` ma `grip = 1`, którego vehicle-system nie podaje, więc deszcz nie zmienia prowadzenia. W ADR-ach i decyzjach nie znalazłem ustalenia, że tak ma być. Do decyzji: podłączyć do pogody albo usunąć parametr.

**R8.** Komentarz `takeCar`: auto zajmuje miejsce pojazdu z ruchu z „its speed and heading”. Prędkość nie jest przenoszona (auto i tak stoi, bo zatrzymało się dla niej). Poprawić komentarz.

## Obalone po sprawdzeniu
- Znikanie ruchu ulicznego po śmierci: system usuwa pojazdy przy `gameOver`, ale app przestaje krokować symulację na ekranie śmierci (session-screen.ts:32), więc gracz tego nie widzi.
- Winda samochodowa w Alchemii wypychająca w ścianę: sonda z trzech miejsc platformy, Seki za każdym razem ląduje na pasie przed otworem na P-2.

## Znane, nie liczone
- G-1088 (Seki przechodzi przez własne auto): ten sam brak powoduje, że `roomFor` nie widzi encji `car` i wysiada w środku drugiego własnego auta (sonda: 0,69 m od jego osi). Dopisać do G-1088.
- G-954: ruch nie patrzy na wysokość w `lookAhead`, `clearOfBodies` i `pushOut`; w gałęzi p2b2 bez zmian.
- G-1880 (nasłuch Disturbance), G-1887 (zapis w aucie i w trakcie wsiadania), G-481 (śmierć na drabinie).

## Poza zakresem
Brak.

## Przejrzane
- sim/src/systems: vehicle, movement, player-control, interaction, bank, step, ladder, elevator, door, streaming, shuttle, sabotage, sabotage-loud, carry, interior, activity, crowd, passerby, perk, index; traffic-aside, -signal, -siren, -bodies, -body-stretches; w gałęzi p2b2: traffic-system, traffic-player-cars, traffic-wrecks, traffic-headway oraz world/driver-profile.
- sim/src/world/vehicle: step, state, world-car, tyre, drivetrain, car-ground, frame, suspension, contact, body-ground, righting, righting-spots, hover, hover-state, body, drive-mode, car-pair, pair-struck, parked-crash, crash-deeds, police-ram, damage, saved-cars, spawn, strike*, struck, run-over, ejected-driver, drive-by, door-approach, car-act, break-in, police-car, foot-zones, wheel-spin, rear-gap, telemetry.
- sim/src/world: solids, collision, solid-index, reckless, drive-surface, walk, crawl, roll, sidestep, ladder-top, ladder-off, metro-ride, session-resume, dormant-restore, chunk-unload, chunk-index, streaming, plan-swap, actor-spawner, stream-catalog (większość), stream-keys, tile-entity-ids (większość), traffic, deck, ground, vault, step-weather, schedule, crowd, crowd-lanes, passersby, placement, cinema-seat, bodies, body-loot, corpses, gang-return, crew-arrival, stowage, stray-bodies, ordering, domain-ops, item-commands, trade-commands, sabotage-templates.
- sim/src/content: traffic, traffic-lane, traffic-ramp, traffic-junctions (początek), lazy, doors, metro (większość), parked-taken.

## Nie przejrzane
- world: ground-plan, ground-bound, ground-max, ground-ray, gentle-ground, prism, convex-clip, nav, factory, metro-pieces, knockback, neutralize, disguise, contract-commands, story-commands, quiet-way-templates, activity*, micro-*, street*, crime-*, reinforcements, difficulty, enemy-*, hitscan, hitboxes, hook-tracker, player-weapon, deflect, threat-save, stance-snapshot, presence*, progression-ops, tessen-squad, query-world, components/*; takedown i sabotage-witness tylko początek.
- systems: interpolation, ability, schedule.
- content: traffic-net, lane-graph*, parked-* poza parked-taken, crowd*, interior-areas, world-barriers, tabele map.
- Nie sprawdzono: gry w przeglądarce, wydajności, zapisu i wczytania w środku zdarzeń z R1 i R2 (stan `mantle` nie jest zapisywany, więc wczytanie powinno go kasować).

Sondy i wyniki: katalog sondy/ obok (zz-audyt-r1..r3.test.ts, wynik-r1..r3.log).
