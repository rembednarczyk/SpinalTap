# Trzecia wąska kontrola #2260: kopnięcie i mocny cios w przewrocie po twardym lądowaniu (G-2303)

Zasady: `$S/brief-rules.md` (S=/tmp/claude-0/s/999399459739/scratchpad). Worktree: /home/user/SpinalTap/.claude/worktrees/ladowanie, HEAD c11963c74. Nie edytuj go, sondy rób we własnym worktree i usuń go po pracy.

Zakres: tylko commit c11963c74 (`air-clips.ts` strikeOutOfLanding, `full-pose.ts` liftFoot, `move-clips.ts`, `roll-at.ts` outOfLanding, `roll-landing.test.ts`). Reszta PR-a była przyjęta wcześniej.

Granica zgody użytkownika: najwyżej 3-5 cm na klatkę gorzej niż main przy 60 kl./s i 4-15 cm przy 30, tuż po lądowaniu. Wszystko ponad to blokuje.

Sprawdź nowymi ziarnami i chwilami, nie powtarzaj siatki autora:
1. kopnięcie i mocny cios w przewrocie: skok głowy i bioder na klatkę, najniższy staw i stopa, wobec main i 54de6dc8b;
2. trafienie, śmierć, unik, skok i drugi cios po takim kopnięciu albo ciosie;
3. czy zwolnienie stopy nie dotyka zwykłego kopnięcia w biegu, w miejscu i w locie (ma być identycznie jak na 54de6dc8b);
4. czy stan nie przechodzi na następny przewrót ani na następny cios;
5. ganger i policjant; przebieg przez symulację, nie tylko przez sondę klipów;
6. czy nowe testy padają bez każdej z dwóch części poprawki (koniec przewrotu, zwolnienie stopy).

Sondy do wglądu: `$S/kop/v-kop3-a.test.ts.txt`, `$S/kop/v-kop4-{a,h}.test.ts.txt`, poprzedni werdykt `$S/v-kop4-wynik.txt`. Liczby w opisie PR-a (`$S/pr-ladowanie.md`) sprawdź z pomiarem. Wynik CI czytaj z PR-a, nie licz go od nowa.
Werdykt PRZYJĘTE albo NIE PRZYJĘTE, do 1500 znaków, osobno: co blokuje, co do rejestru, poprawki tekstu.
