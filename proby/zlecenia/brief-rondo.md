# Zlecenie: pierwszeństwo na rondzie i najechania przy al. Tysiąclecia (G-2327, G-2341, G-2342)
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Worktree /home/user/SpinalTap/.claude/worktrees/rondo, gałąź fix/rondo-pierwszenstwo od origin/main (z #2255). Praca LEKKA.
Kontekst: S/trolejbusy/g2327.txt (przyczyna zatoru: krąg trzech pojazdów), sondy S/trolejbusy i S/skrety, raport kontroli `.result.k` w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/tasks/wfzyy2bu1.output.
1. **G-2327:** wjeżdżający na rondo ustępuje jadącemu po rondzie (znaki C-12 i A-7) i staje przed pasem ronda, dopóki nie ma miejsca za nim. Wszystkie ronda mapy, auta, trolejbusy, dostawy. Radiowóz na sygnale jak dziś. Cel: 14 ziaren przy rondzie Dmowskiego bez postoju ponad 40 s (dziś 5 z 14), najechania 0, przejazdów nie mniej niż dziś; to samo na pozostałych rondach.
2. **G-2341:** pojazd wskakuje na swój rozkład (`mayLand`, `freeFor` w systems/traffic-spawn.ts) tylko wtedy, gdy auto z tyłu zdąży wyhamować. Sprawdź też trzy najechania z raportu: (588; 372) i (580; 382).
3. **G-2342:** trolejbus po skręcie w Lubartowską staje na jej przystanku, jeśli to da się zrobić bez nowej reguły rozkładu; inaczej opisz i zostaw.
Każdy glitch: osobny commit, test, który pada bez zmiany, pomiar main i gałąź na tych samych ziarnach. Złote ślady: lista i przyczyna w S/rondo/slady.txt, nie wpisujesz. Nowy test najwyżej 10 s w CI: dłuższy przebieg dziel jak w trolley-ends.test.ts.
**Oddaj:** commity bez pusha, mutacje, S/pr-rondo.md, changelog.d, raport do 1500 znaków.
