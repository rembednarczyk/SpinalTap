Dla gracza: rano na ulicach pieszych przechodzień schodzi autu dostawczemu z drogi, przepuszcza je i wraca na trasę, a ludzie na ławkach go nie zatrzymują. Gdy Seki stoi na linii auta, omija ją tylko tam, gdzie nie ma słupków i donic; bez miejsca czeka.

- Przechodzień, który dotyka auta, odchodzi w bok (`systems/ai/van-way.ts`). Siedzących auto mija powoli, własnym łukiem.
- Cztery miejsca ludzi zeszły z linii dostaw: trzy pary przed ogródkami o 2,3 do 3,6 m, miejsce przy Olejnej o 1 m.
- Objazd Seki czyta bryły ulicy (`systems/traffic-solids.ts`).
- `BODY` i `SIDE_MARGIN` są w `traffic-bodies.ts`, żeby `test:related` dalej wybierał testy ruchu dla `traffic-yield.ts`.

Pomiar, 18 przejazdów: korki ponad 40 s 6 → 0, żaden ponad 20 s, uderzeń człowieka 0 (`S/dostawy-piesi/przed2.txt`, `po.txt`). Koszt: 6 µs na krok ok. 2750 µs (`koszt-funkcji.txt`).
Dowód: `van-people` i `van-round-player` padają bez zmiany. Mutacje: runda 1 75 z 79 (`S/dostawy-piesi-mut3`), runda 2 6 z 6 (`S/dostawy-r2-mut`).

Zostaje: przechodzień wciśnięty między róg auta a bryłę czasem nadal je zatrzymuje (Krakowskie s 48: 2 z 5 ustawień, na main 3 z 5).
Nie sprawdzono: wyglądu w grze w przeglądarce. E2e przeszło w CI.
Złoty ślad: jeden wpis traffic-golden (rampa Alchemii) zmieniony ręcznie, bo przesunęły się miejsca ludzi; determinism i ślady policji bez zmian.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
