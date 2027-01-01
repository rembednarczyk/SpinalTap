fix: przewrót po twardym lądowaniu toczy się po ziemi (G-2303)

**Dla gracza:** po skoku z wysokości w biegu postać toczy się po ziemi, zamiast wchodzić głową w chodnik i wisieć nad nim. Puszczenie ruchu, kucnięcie, zwrot, cios i trafienie w trakcie przewrotu nie rzucają już ciałem. Ramiona ustawiają się jak na filmie, na który zgodził się użytkownik 1.01.

**Przyczyna skoku:** reszta poprzedniej pozy trwała, gdy klip miał już ciało do góry nogami, a najkrótszy obrót do niej zmieniał wtedy stronę. Teraz strona obrotu idzie za ciałem, a przejście z zatrzymania, ciosu i trafienia ma limit szybkości (`clips/cut-blow.ts`).

**Dowód** (największy ruch głowy albo bioder w klatce po lądowaniu, Seki w symulacji, main | zmiana, S/ladowanie-stop-{main,final}.txt):
- puszczenie ruchu: 60 kl./s 0,48 | 0,14 m; 30 kl./s 0,51 | 0,25 m
- puszczenie i kucnięcie: 1,71 | 0,12 m; 1,82 | 0,25 m
- cios: 0,29 | 0,12 m; trafienie i puszczenie: 1,02 | 0,12 m
- 152 przypadki, żaden gorszy niż na main o ponad 5 mm

`roll-landing.test.ts` sprawdza to samo dla Seki, gangera i policjanta; na main pada. Zwykłe lądowanie ma te same pozy co wersja z filmu (różnica 0,0 mm).

**Granice:** ganger i policjant przy 30 kl./s mają do 0,29 m na klatkę, także w zwykłym lądowaniu (main do 0,49 m). W dawnym ruchu (`?ruch=dawny`) policjant trafiony 0,4 s po lądowaniu ma 0,17 m (main 0,14).

**Nie sprawdzono:** obrazu w przeglądarce i pełnego e2e (liczy CI).
