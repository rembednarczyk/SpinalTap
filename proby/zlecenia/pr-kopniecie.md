## Co się zmienia dla gracza
W sprincie Seki kopie tak samo jak w skoku: wybija się lekko z ziemi i wyrzuca prostą nogę na wysokość bioder (decyzja użytkownika z 1.01, G-2368). Dotąd podciągała oba kolana i wisiała w siadzie. Zmiana jest w widoku z boku i z oczu. Wybicie jest tylko w obrazie: trafienie, zasięg i ruch liczy symulacja jak dotąd.

## Jak
- `clips/move-clips.ts`: kopnięcie gracza gra zawsze „Flying Kick”; w sprincie dochodzi wybicie 16 cm, najwyżej w chwili ciosu, na ziemi 0,24 s po nim (`hopOf`). Klip kolana wypadł z manifestu i z tabel.
- `clips/full-pose.ts`, `full-feet.ts`: poza może prowadzić biodra sama (`freeHips`). Dotąd stopy z klipu biegu ściągały je w dół i zabierały wybicie.
- `clips/air-clips.ts`: przerwane w wybiciu (trafienie, unik) ciało schodzi płynnie.
- `camera/view-kick.ts`, `view-melee.ts`, `camera-rig.ts`: ta sama noga z oczu, oko idzie w górę o 16 cm; przy wyłączonym ruchu kamery nie.

Mocny cios z przytrzymania zaczęty w przewrocie uniku czeka w obrazie, aż Seki wstanie (G-2371); dotąd rzucał ciałem do 1,9 m w klatce, teraz ok. 0,2 m. Kopnięcia w przewrocie gra nie zaczyna (atak daje tam zwykły cios), ta sama reguła obejmuje je na zapas.

Naprawia: G-2368, G-2371

## Pomiar (92 sytuacje na modelu Seki)
W chwili ciosu stopa jest co najmniej 0,86 m przed biodrami (dziś zwykle 0,1-0,4). Największy skok głowy albo bioder na klatkę przy 60 kl./s, dziś | teraz (pomiar kontroli): bieg dalej 4 | 12 cm (w szybszym biegu, 6,6 m/s, 6 | 14 cm), zatrzymanie 11 | 12 cm, trafienie 12 | 16 cm, skok 28 | 28 cm. Przy 30 kl./s trafienie 25 | 30 cm. W kopnięciu w sprincie żaden staw nie wchodzi w ziemię.

## Dowód
`kick-sprint.test.ts` (model Seki), `move-clips.test.ts`, `fpp-kick.test.ts`, `melee-moves-picture.test.ts` (droga z symulacji). Mutacje: `docs/mutacje/g-2368.json`.

## Nie sprawdzono
Gry w przeglądarce, telefonu, dźwięku.

Po scaleniu z #2260: test bioder w `roll-landing.test.ts` liczy je teraz tylko, gdy but jest w powietrzu (0,2-0,48 s). Później Seki schodzi z wybicia i ugina kolana do 0,79-0,82 m, tak samo jak w zwykłym kopnięciu w sprincie (0,83 m). Bez `freeHips` test dalej pada (0,2 m).

Mutacje: wszystkie 15 z listy i 34 z 40 automatycznych wykryte; pozostałe 6 to miejsca bez wpływu na kopnięcie albo sprzed tej zmiany.
