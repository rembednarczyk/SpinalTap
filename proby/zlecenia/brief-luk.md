# Zlecenie: wąski przejazd na ciasnym łuku, koniec najechań na Chmielnej (G-2375)
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Worktree /home/user/SpinalTap/.claude/worktrees/luk, gałąź fix/luk-chmielnej od origin/main. Praca LEKKA (na maszynie biegną dwie ciężkie): dłuższe przebiegi przez /home/user/bin/seki-heavy, skrypt pomiaru ok. 1 min.

**Błąd (jest na main).** Na łuku Chmielnej (-93; 325) dwa pojazdy z naprzeciwka nie mieszczą się obok siebie. Ustępujący za późno poznaje miejsce styku i staje w torze drugiego. Scena Cichej z `packages/sim/test/traffic-junction-meets.test.ts`, ziarna 1-24: main ma najechanie w 5, 6 i 22.
**Co już sprawdzono, nie powtarzaj:** 11 wariantów ustępowania w samym traffic-yield.ts (S/rondo/yield-warianty.ts) daje na łuku 3-6 najechań. Sondy i wyniki: S/rondo/{m,k}-cicha*.txt.
**Kierunek.** Reguła wąskiego przejazdu (znaki B-31 i D-5, docs/prawo-drogowe.md): odcinki, na których obrysy dwóch pojazdów z naprzeciwka się nie mieszczą, liczone z geometrii tras przy budowie danych, nie wpisane ręcznie. Kto jest na odcinku, ma pierwszeństwo; drugi czeka przed całym odcinkiem, a gdy dojeżdżają razem, rozstrzyga stała reguła bez losowania. Najpierw policz, ile takich odcinków ma mapa i jak długich, i sprawdź, czy istniejące reguły wąskich miejsc tego nie obejmują. Jeśli pomiar wskaże prostszą przyczynę (np. tor dłuższego auta na łuku), wybierz ją i opisz dlaczego.
**Bez zmian:** radiowóz na sygnale, omijanie wraków i Seki, tory jazdy i mapa.

**Cel:** ziarna 1-24 Cichej i 12 ziaren samego łuku bez najechania; na całej mapie najechań nie więcej niż dziś; przejazdy co najmniej 98% dzisiejszych; żaden nowy postój ponad 40 s i żaden zator dwóch czekających na siebie. Pomiar main i gałąź na tych samych ziarnach.
**Kolizje:** gałąź fix/rondo-pierwszenstwo (worktree rondo, czeka na Ciebie) zmienia traffic-yield.ts, traffic-drive.ts, traffic-bodies.ts, traffic-body-stretches.ts, traffic-spawn.ts. Trzymaj nową regułę w osobnym pliku, podpięcia małe. Na koniec sprawdź w kopii roboczej, czy po scaleniu tej gałęzi z rondem ziarno 8 Cichej jest czyste (kopię usuń).
Złote ślady: lista scen i przyczyna w S/luk/slady.txt, nie wpisujesz ich. Nowy test najwyżej 10 s w CI.
**Oddaj:** commity bez pusha, test padający bez zmiany, mutacje, S/pr-luk.md, changelog.d, raport do 1500 znaków.
