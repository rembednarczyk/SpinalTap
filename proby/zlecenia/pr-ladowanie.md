fix: przewrót po twardym lądowaniu toczy się po ziemi (G-2303)

**Dla gracza:** po skoku z wysokości w biegu postać toczy się po ziemi, zamiast wchodzić głową w chodnik i wisieć nad nim. Puszczenie ruchu, kucnięcie, unik, zwrot, cios pięścią, kopnięcie i trafienie w trakcie przewrotu nie rzucają już ciałem. Ramiona są jak na filmie przyjętym 1.01.

**Przyczyna skoku:** reszta poprzedniej pozy trwała, gdy klip miał już ciało do góry nogami. Teraz strona obrotu idzie za ciałem, a przejście ma limit szybkości (`clips/cut-blow.ts`). Unik zajmuje miejsce przewrotu, a nie kładzie się na nim, i w połowie jest o 0,11 s późniejszy (`clips/air-clips.ts`).

**Dowód** (największy ruch głowy albo bioder w klatce po lądowaniu, Seki w symulacji, main | zmiana):
- puszczenie ruchu w biegu, z 3 m: 60 kl./s 0,48 | 0,14 m; 30 kl./s 0,51 | 0,25 m (z innych wysokości i w sprincie do 0,16 i 0,32 m)
- puszczenie i kucnięcie: 1,71 | 0,12 m; 1,82 | 0,25 m
- unik 0,40-0,88 s po lądowaniu: 0,91 | 0,13 m; 0,76 | 0,27 m (S/ladowanie-unik-{main,po}.txt)
- cios: 0,29 | 0,12 m; trafienie i puszczenie: 1,02 | 0,12 m

`roll-landing.test.ts` sprawdza to samo; na main pada. Zmienia się też zwykły unik: skok prędkości nie zaczyna w nim przejścia od nowa. Cios pięścią w pierwszych 0,15 s takiego uniku ma przy 60 kl./s 0,18-0,24 m na klatkę (main zwykle 0,12-0,14, w pojedynczych chwilach 0,9).

**Granice:** przy 30 kl./s unik 0,67-0,68 s po lądowaniu ma 0,27 m, ganger i policjant do 0,29 m także w zwykłym lądowaniu (main do 0,49). W dawnym ruchu (`?ruch=dawny`) policjant trafiony 0,4 s po lądowaniu ma 0,17 m (main 0,14).

**Nie sprawdzono:** obrazu w przeglądarce i pełnego e2e (liczy CI).

**Kopnięcie i mocny cios** kończą przewrót tak jak unik: z przejściem o ograniczonej szybkości (`clips/air-clips.ts`), a biodra nie schodzą za stopą, która kopie (`clips/full-pose.ts`). 304 pomiary kopnięcia tuż przed przewrotem i w nim, main | zmiana, największy skok głowy albo bioder na klatkę: 60 kl./s 1,95 | 0,30 m, 30 kl./s 1,80 | 0,40 m; w żadnym nie jest gorzej niż na main o więcej niż 0,2 cm. Trafienie w trakcie takiego kopnięcia (128 pomiarów) nie przerzuca już ciała (poprzednia wersja tego PR-a: ponad 2 m). Przy mocnym ciosie stopa w pojedynczych chwilach wchodzi w ziemię do 15 cm (main do 10 cm), wpis G-2367.
