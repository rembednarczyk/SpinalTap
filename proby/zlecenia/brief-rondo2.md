# Ronda, runda 2: domknięcie na bazie naprawionego łuku (G-2327, G-2341, G-2342)
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Pierwsze zlecenie S/brief-rondo.md, opis PR S/pr-rondo.md, pomiary i skrypty S/rondo. Worktree rondo, gałąź fix/rondo-pierwszenstwo: wlany przyjęty łuk Chmielnej (#2267, traffic-narrows.ts). Praca LEKKA, bez przeglądarki.
1. **Ciasny łuk:** `traffic-junction-meets` (Cicha 1-24, ziarno 8) ma być teraz zielony bez zmiany testu. Kontrola łuku widziała 0 najechań w ziarnach 5, 6, 8, 22, 41, 43 po tym scaleniu: potwierdź.
2. **Rondo Cybulskiego:** łączny postój wzrósł 1634 → 2829 s przy tych samych przejazdach. Ustal, kto stoi i dlaczego (zapas sekundy na wjeździe, brak miejsca za rondem, 8 s czekania, ustępowanie pojazdowi, który i tak zjeżdża wcześniej). Kto zjeżdża z ronda przed wjazdem czekającego, ten nie jest powodem do czekania, jeśli widać to po jego trasie i kierunkowskazie. Cel: najwyżej +25 % wobec main, bez pogorszenia Dmowskiego (0 ziaren z postojem ponad 40 s) i bez nowych najechań. Gdy to cena samej zasady pierwszeństwa, pokaż rozkład postojów (ile poniżej 3, 8 i 20 s) i zostaw.
3. **Al. Tysiąclecia i Lubartowska:** najechania 1 → 2. Sprawdź drugie: czy robi je ta zmiana. Jeśli tak, napraw; jeśli to znany błąd przy (580; 382) albo (742; 343), pokaż ślad na main.
4. Policz wszystko od nowa na tej bazie (main = origin/main z wlanym fix/luk-chmielnej, żeby różnica była tylko z ronda): Dmowskiego, Mohyły, Cybulskiego, Tysiąclecia, 17 wąskich miejsc z S/luk2, radiowóz na sygnale.
5. Złote ślady: nowa lista i przyczyny w S/rondo/slady2.txt, nie wpisujesz. Sprawdź, czy dwa nowe pola stanu muszą być w zapisie i w hashu: jeśli dają się policzyć z reszty, lepiej bez nich.
6. Opis PR i changelog z nowymi liczbami, mutacje zmienionych linii.
**Kolizje:** #2269 (round-cars.ts, police-*.ts) i #2267 wchodzą równolegle, nie dotykaj ich plików poza koniecznymi podłączeniami. Dysku ok. 4 GB.
**Oddaj:** commity bez pusha i raport do 1500 znaków.

## CI na 822c569a2 (02.01, czytaj przed rundą 3; weryfikator: to znane)
- 6 scen `traffic-golden` czerwone zgodnie z listą, wpisze orkiestrator po przyjęciu.
- `packages/sim/test/traffic-round-drive.test.ts` „nobody drives into another on it, nor stands 40 s, in the first 60 s” przekroczył 20 s na CI (Unit tests (1)). Limitu nie podnoś: podziel przebieg (`it.each` po ziarnie albo rondzie), skróć rozgrzewkę albo zmniejsz obszar symulacji, tak by test trwał do 10 s na CI i nadal padał bez zmiany. Sprawdź czasy pozostałych nowych testów ronda.
