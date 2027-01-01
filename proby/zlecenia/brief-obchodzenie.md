# Zlecenie: obchodzenie stojących aut tanio i do końca (G-2344, G-2343, G-2345)
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Worktree /home/user/SpinalTap/.claude/worktrees/obchodzenie, gałąź fix/obchodzenie-aut od origin/main (z #2253). Praca LEKKA. Wpisy: awk jak w brief-kafle.md.
Kontekst: #2253 dodał `systems/ai/round-cars.ts`, `near-ahead.ts`, nowe miejsca załogi w `world/police-crew.ts`. Raport kontroli z liczbami: S/v2-grzezna-out i pole `.result.k.uwagi` w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/tasks/w2kazkx2z.output. Nie zaczynaj od nowa, te pomiary są gotowym punktem wyjścia.
1. **G-2344 (S3, najpierw):** `roundCars` kosztuje 23 ms przy 4 autach i 44 ms przy 6, co krok dla każdego idącego. Cel: przy 6 stojących autach najwyżej 2 ms na strażnika średnio i 8 ms w najgorszym kroku, a pościg poziomu 3 na trasie 27 nie droższy niż na b66f8247f (suma czasu kroków, na przemian, 2 pomiary). Determinizm zostaje: pamiętana droga zależy tylko od stanu symulacji i przeżywa zapis i wczytanie (albo liczy się identycznie po wczytaniu).
2. **G-2343:** róg zastępuje cel tylko wtedy, gdy cel leży w bryle auta; wróg wręcz dochodzi do Seki w szparze 0,7 m.
3. **G-2345:** `crewOut` sprawdza, czy miejsce przy drzwiach jest wolne; gdy drzwi wypadają w płocie, strażnik wysiada po wolnej stronie.
Każdy punkt: osobny commit, test, który pada bez zmiany, pomiar. Testy kosztu licz w polach siatki albo liczbie wywołań, nie w milisekundach.
**Złote ślady:** nie wpisujesz; lista wartości i przyczyna w S/obchodzenie/slady.txt. Przed oddaniem puść `police-*`, `flight-chase`, `crowd-*`, `baked-terrain`, `police-abandoned` w partiach.
**Oddaj:** commity bez pusha, mutacje (S/mutacje-ci.md), S/pr-obchodzenie.md, changelog.d, raport do 1500 znaków.
