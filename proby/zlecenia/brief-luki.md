# Luki w testach po ostatnich zmianach: miasto pełnej mocy, Alchemia, torby z łupem, plan dnia
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/luki, gałąź test/luki-po-pelnej-mocy z origin/main. Praca LEKKA, tylko testy: kodu gry nie zmieniasz. Jeśli test odkryje prawdziwy błąd, opisz go w raporcie i zostaw kod.

## Zakres (pełne wpisy: `awk "/^### G-NNN /{f=1;print;next} /^### /{f=0} f" docs/glitches.md`)
G-2270 (Alchemia, 3 miejsca), G-2266 (skok po osi x), G-2264 (blask torby i szyldu), G-2258 (ściany dzielnic, 5 miejsc), G-2159 (13 mutacji: plan dnia, ruch, schody do P-2), G-2259 (jeden kadr `?look=full,elewacje` w testach w przeglądarce).
- Do każdego wpisu osobny commit. Dopisuj przypadki do istniejących plików testów, wspólne sceny zamiast nowych.
- Najpierw potwierdź, że mutacja z wpisu nadal przeżywa na dzisiejszym main; jeśli już pada albo niczego nie zmienia w grze, zapisz to w raporcie i pomiń.
- Nowy test do ok. 5 s lokalnie. Łączny przyrost czasu podaj.
- G-2259: kadr dodaj do istniejącego pliku e2e i sceny, która już się ładuje, bez osobnego startu gry, jeśli się da. Ma wykryć zepsuty shader pełnej mocy (dowód: jedna mutacja GLSL). Shard e2e ma limit 25 min; jeśli przyrost przekroczy 60 s na GitHubie, zatrzymaj ten punkt i podaj pomiar.

## Kolizje
`ruch` zmienia testy rąk i leżenia (`arm-*`, `lying-*`), `zdobienia` testy `facade2077*`: nie ruszaj ich. Rejestru glitchy nie edytujesz.

## Koniec
Bramki zielone, mutacje z wpisów jako lista w `docs/mutacje/` z wynikiem „pada”, opis PR w S/pr-luki.md (do 1500 znaków). Bez wpisu w `changelog.d/`.
