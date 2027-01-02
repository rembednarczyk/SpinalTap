**Dla gracza.** Auta i trolejbusy wjeżdżające na rondo ustępują jadącym po nim i czekają na miejsce za rondem. Kto stoi przed rondem 4 s, tego wpuszcza jadący, który zwolni łagodnie (reguła gry). Trolejbus po skręcie w Lubartowską staje na przystanku. Auto poza wzrokiem wraca na rozkład tylko tam, gdzie to z tyłu wyhamuje.

**Pomiar, main z #2267 → gałąź** (8:00, 60 s; `S/rondo/r2/m0-*.txt`, `k2-*.txt`)
- Cybulskiego, 14 ziaren: postój 1634 → 2009 s (+23%), przejazdy 1121 → 1112, postoje ponad 8 s 1 → 7, najechania 0.
- Dmowskiego, 14 ziaren: ziarna z postojem ponad 40 s 5 → 0, postój 3798 → 1615 s, przejazdy 685 → 679, najechania 0.
- Mohyły: 1 → 1 ziarno, przejazdy 679 → 681.
- Tysiąclecia i Lubartowska, 6 zestawów: najechania 1 → 2, postój 2913 → 3169 s, przejazdy 4932 → 4927. Nowe przy (742; 343): ta sama para postawiona na main też się zderza (`para58b-main.txt`).
- 17 wąskich miejsc: najechania 2 → 2. Cicha: 0.
- Radiowóz na sygnale przez Cybulskiego, 76 ziaren: wezwanie do zjazdu 25,0 → 25,1 s (błąd 0,6 s), nie przejechał w 45 s: 2 → 0 (`syrena-76.txt`).

**Dowód.** `pnpm dowod` wobec main: cztery testy (traffic-round-drive, traffic-rounds, traffic-landing-behind, trolley-stop-after-turn) padają bez zmiany i przechodzą z nią (`S/v-rondo2-dowod-*.log`); `S/rondo/dowod2` porównuje tylko z rundą 1. Typy, lint i 10 plików testów zielone lokalnie.

**Złote ślady**: 6 z 23 scen `traffic-golden` zmienione po niezależnej kontroli (`S/rondo/slady2.txt`), 5 przez G-2327, 1 przez G-2341. Test ronda Dmowskiego podzielony na części po 5 s.

**Nie sprawdzono:** pełnych testów i e2e lokalnie (liczy je CI). Zostaje znane z main zakleszczenie auta i trolejbusu wjeżdżających obok siebie na rondo Cybulskiego od Mełgiewskiej (w rejestrze).


**Koszt:** krok symulacji przy rondach ok. 5-20 % dłuższy (pomiar orientacyjny na obciążonej maszynie).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
