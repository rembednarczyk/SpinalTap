# Odchudzanie miasta, etap 2 z 0c: cień tylko tam, gdzie pada, i kadry z modelami
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Plan: docs/plany/odchudzanie-miasta.md, „Etap 2”, „0c, kadry z modelami” i „Uwagi krytyka” (1, 2, 3, 5): to wymagania, przeczytaj je w całości.
Gałąź perf/adr0079-cien, worktree /home/user/SpinalTap/.claude/worktrees/odch-cien od świeżego origin/main. Najpierw pnpm install --offline --frozen-lockfile.
## Kolejność
1. 0c: scena `rynek-modele` i kadry (twarz z bliska, postać przy brzegu cienia, marsz). Najpierw dwa przebiegi bez zmiany: 0 różnych pikseli. Zapisz liczbę wywołań przed zmianą.
2. Filtr na obu mapach cienia według osi światła, z właścicielem siatki (pula, upuszczona broń, ragdoll, ciało na barku).
3. Twarz bez cienia materiałów _FACE i _EYE, reguła sprawdzona na wszystkich plikach obsady.
4. Limit wywołań w perf-budgets.json dopiero po pomiarze: kilka procent nad wynikiem po zmianie. Spadek co najmniej 60 wywołań; gdy mniej, napisz dlaczego i nie luzuj warunku.
## Warunki
Obraz bez zmian dla gracza: do 0,05% pikseli ponad próg 0,2. Złoty hash, zapis i liczba ludzi oraz aut bez zmian. Żadnych poluzowanych progów ani limitów. Nowy test do 50% limitu czasu. Najwyżej jeden spec e2e naraz lokalnie; kolejne przebiegi e2e po kolei.
Test najpierw pada, potem przechodzi (pnpm dowod); mutacje w docs/mutacje/adr0079-cien.json z progami w obie strony; raz pnpm gates.
## Kolizje
W toku: ?koszt=miasto (odch-pomiar: app/src/city-cost-*, engine/src/perf), spring-bones.ts (gotowe w PR), facade2077 (p3a2-dachy), walka (osilek, cudzy-strzal), tools/blender. Nie ruszaj.
## Wynik
Kadry przed, po i mapa różnic w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/odch-2/, opis PR w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-odch-2.md (bez nagłówka z tytułem), z liczbą wywołań przed i po, osobno cień i bufor. Raport do 1500 znaków.
