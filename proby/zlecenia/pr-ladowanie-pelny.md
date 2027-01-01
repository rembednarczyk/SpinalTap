fix: przewrót po twardym lądowaniu toczy się po ziemi (G-2303)

**Dla gracza:** po skoku z wysokości w biegu postać toczy się po ziemi, zamiast wchodzić głową w chodnik i wisieć nad nim. Puszczenie ruchu, kucnięcie, unik, cios, kopnięcie i trafienie w przewrocie nie rzucają już ciałem.

**Przyczyna:** reszta poprzedniej pozy trwała, gdy klip miał już ciało do góry nogami. Teraz przejście ma limit szybkości (`clips/cut-blow.ts`), a unik, kopnięcie i mocny cios zajmują miejsce przewrotu (`clips/air-clips.ts`).

**Dowód** (największy ruch głowy albo bioder na klatkę, main | zmiana, 60 kl./s; 30 kl./s):
- puszczenie ruchu w biegu, z 3 m: 0,48 | 0,14 m; 0,51 | 0,25 m
- puszczenie i kucnięcie: 1,71 | 0,12 m; 1,82 | 0,25 m
- unik: 0,91 | 0,13 m; 0,76 | 0,27 m
- kopnięcie (304 pomiary): 1,95 | 0,30 m; 1,80 | 0,40 m
- mocny cios zaczęty w locie przed lądowaniem: 0,49 | 0,17 m; 0,48 | 0,13 m (w drugiej sondzie, 0,01-0,5 s przed ziemią, po zmianie do 0,19 m przy 60 kl./s)
- kopnięcie zaczęte w locie przed lądowaniem: 1,94 | 0,28 m; 1,83 | 0,33 m

`roll-landing.test.ts` na main pada. Pilnuje też, że kopnięcie i mocny cios w chwili trafienia nie mają już resztek przewrotu.

**Granice:**
- cios pięścią w pierwszych 0,15 s zwykłego uniku: 0,18-0,24 m przy 60 kl./s (main zwykle 0,12-0,14)
- policjant w dawnym ruchu (`?ruch=dawny`), trafiony 0,4 s po lądowaniu: 0,17 m (main 0,14)
- przy mocnym ciosie stopa chwilami wchodzi w ziemię do 19 cm (main do 14), G-2367
- mocny cios w pierwszych 0,07 s po lądowaniu: do 0,19 m przy 60 kl./s, w pojedynczych chwilach do 10 cm gorzej niż main, G-2367
- unik w trakcie kopnięcia albo mocnego ciosu po lądowaniu, tylko w sondzie klipów (gra nie zaczyna uniku przed końcem ciosu): do 2,04 m przy 60 kl./s i 2,11 m przy 30 (main 2,34 i 2,16), a przy mocnym ciosie w pojedynczych chwilach do 1,1 m gorzej niż main, G-2371

**Nie sprawdzono:** obrazu w przeglądarce; pełne e2e liczy CI.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
