# ADR-0148 R1: upadek przesuwa postać w grze (CZEKA: rusza po przyjęciu filmu 5b r4 przez użytkownika)

Zasady: `brief-rules.md` (pierwszeństwo), `docs/adr/0148-ruch-postaci-ma-swoje-miejsce.md` (punkty decyzji 1-4, przyjęcie), ADR-0119 §4-5, ADR-0125 3b. Gałąź: dalszy ciąg `feat/adr0145-5b-upadki` (obraz i gra wchodzą jednym PR-em, bo sam obraz zostawia ciało 1,1 m od miejsca łupu). Glitch: G-1153.

## Cel
Zabity leci tam, dokąd niesie klip, a jego byt w symulacji razem z nim: ciało leży tam, gdzie je widać, i stamtąd się je przeszukuje, podnosi i znajduje. Przed ścianą droga się skraca, ciało w nią nie wchodzi.

## Co już jest (sprawdzone 02.01 na main)
- Wzorzec: `packages/sim/src/world/roll.ts` (`ROLL_PATH`, `rollPathAt`, `rollVelocity`): prędkość na krok z udziału drogi, więc odległość nie zależy od kroku.
- `world/bodies.ts` `corpseOf`: ciało ma ten sam `id`, `velocity` równe zeru i `body`, więc `movementSystem` (`systems/movement-system.ts:523`, `world.with("velocity","body")`) już je prowadzi i wypycha ze ścian. Wystarczy dać mu prędkość na czas upadku.
- `systems/death-system.ts`: `corpseFor` → `corpseOf`, potem `dropEnemyLoot` (łup w ciele) i `dropHandWeapon` (broń 0,6 m obok `e.position`, w chwili śmierci).
- `world/body-loot.ts` `followBodyLoot`: łup idzie za ciałem, gdy odejdzie o 0,5 m (`FOLLOW_STEP`), więc działa; po upadku łup ma trafić dokładnie pod ciało.
- Zasięgi: podniesienie `CARRY_REACH 1,6`, łup `LOOT_REACH 1,6`.
- Stronę upadku wybiera dziś renderer: `clips/death-falls.ts` `fallFrom(rig, hit, crouched)` z miejsca trafienia względem przodu postaci (`STAND 0,92`, `FACE 0,09`, `LEANS 0,06`).
- Zapis: `BodySnapshot` bez zmian, `SAVE_SCHEMA_VERSION` 70.

## Zakres
1. **Strona upadku w `core`.** Czysta funkcja `fallWayOf(hit, yaw, crouched)` → `{ way, mirror }`, przeniesiona z `fallFrom` z tymi samymi progami; test zgodności z dzisiejszym wyborem na siatce kierunków i wysokości. Symulacja liczy ją raz w chwili śmierci (miejsce trafienia musi dojść do `deathSystem`; gdy brak trafienia: `front`). Wynik idzie do renderera w `Transform` ciała; renderer już nie wybiera sam.
2. **Tablica dróg w `core`.** Dla każdej z siedmiu stron: długość (m), kierunek względem przodu, udział drogi co 0,1 czasu, czas. Liczona w `tools/animations` z klipu, plik `*.generated.ts` (wpis `NOT_BAKED` w `tools/map-przelicz/test/tables.test.ts`), test: do 2 cm od tabeli klipu. Skala budowy: długość nóg postaci, ta sama po obu stronach.
3. **Ruch ciała w symulacji.** Pole stanu upadku na ciele (`t`, strona, kierunek), prędkość z tablicy na każdy krok przez zwykły ruch z kolizjami. Po końcu drogi prędkość zero i pole znika. Zabity w powietrzu (`fall`): droga dopiero od ziemi albo wcale, rozstrzygnij pomiarem i opisz. Wózek, jazda, schowek, ciało niesione i potrącony autem (`vehicle/{run-over,strike-run}.ts`, ma własny ruch): bez drugiego przesunięcia.
4. **Ściany i uskoki.** Nowa droga = droga po kolizji, renderer dostaje faktycznie przebyty udział i tak samo skraca niesienie. Miejsca mniej niż połowa: wybór strony, która się mieści (kolejność w `core`, bez losowania). Ciało nie przechodzi przez uskok wyższy niż krok: staje przed nim. Tego dziś nic nie pilnuje: `moveVertically` puszcza ciało w dół, gdy `feet - groundAt(...)` przekracza `SNAP_DOWN`, a `ledgeAhead` dotyczy tylko wspinania. Przed krokiem sprawdź `groundAt` w nowym punkcie (środek i bark w stronę upadku) i zeruj prędkość. Krótszy schodek przechodzi jak u idącego.
5. **Renderer.** Od bioder klipu odejmuje drogę przebytą przez byt; biodra najwyżej 15 cm od bytu w każdej klatce, stopa stojąca do 3 cm ponad klip. Interpolacja między krokami symulacji bez schodków. Po wczytaniu ciało leży z biodrami nad bytem.
6. **Reszta świata.** Broń obok ciała liczona od miejsca, gdzie ciało się zatrzyma. `disturb`, `offend` i świadkowie zostają przy miejscu śmierci (tam był czyn). Inni chodzą wokół ciała jak dziś.
7. **Zapis w środku upadku.** Zapisuje się bieżące miejsce; po wczytaniu ciało leży tam gotowe. Bez zmiany schematu; gdyby się nie dało, STOP i pytanie do orkiestratora.

## Poza zakresem
Powalenie i wstawanie (R2), trafienia (R3), ciosy (R4), ragdoll, śmierć gracza (ekran końca).

## Testy i dowody
- sim: osiem kierunków przy ścianie, róg pokoju, schody w górę i w dół, krawędź dachu, obok auta, dwa ciała w jednym miejscu; droga taka sama przy kroku 1/30 i 1/60 (do 1 cm); deterministyczne dwa przebiegi.
- łup, podniesienie, znalezienie przez strażnika: z miejsca, gdzie leży ciało; zapis i wczytanie w 0,3 s upadku.
- Złote ślady: `police-unit-golden`, `determinism*`, `traffic-golden`: zmiana wolna tylko z tego powodu, ręcznie, lista w raporcie.
- engine: biodra do 15 cm od bytu, stopy, ściana przed twarzą (głowa i dłonie nie w ścianie).
- Koszt: krok symulacji z 10 upadkami naraz, przed i po.
- Film `pm/upadki/film-r1.mp4`: cztery strony na placu, przy ścianie, na schodach, potem przeszukanie i podniesienie ciała. Opis PR `pr-0145-5b.md`, mutacje `adr0148-r1`.

## Kolizje
Gałąź `kucanie` (5a) i `dobycie` (E14j) dotykają `character-views.ts` i `clips/`; wlej main po ich scaleniu. `police-unit-golden` czuły na każdą zmianę AI gangerów.
