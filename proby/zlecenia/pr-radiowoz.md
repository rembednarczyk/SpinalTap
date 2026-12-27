Naprawia: G-1805, G-1802. G-1803 zostaje otwarty, pomiar niżej.

## Co się zmienia
- **G-1805:** radiowóz na wezwaniu staje 2,5 m przed stojącym autem (`STOP_GAP`), także gdy stoi ono na skos albo w poprzek pasa. Zmierzone na Grafa: przedtem 3,7 m, teraz 2,5 m. `gapAhead` czytał odstęp o 2,6 m za mały, a teraz liczy go do bliższego końca auta wzdłuż drogi. (Commit 9032cc41b podaje „przed: 5,1 m”: to odstęp, w który kierowca celował, nie ten, w którym stanął.) Za innym radiowozem zostaje 6 m (`SEPARATION`), jak było zapisane.
- Zapas, który znikł, ukrywał opóźnienie hamulca kierowcy: stawał 1,2–1,4 m za celem. `BRAKE_LAG` je liczy, a w rzędzie zaparkowanych radiowóz celuje 0,5 m przed swoje miejsce.
- **G-1802:** wrak ruchu i stojące auto, którego nikt nie prowadzi, radiowóz objeżdża tą samą regułą co zaparkowany radiowóz (G-1799): po 2,5 s postoju, z lewej, gdy jest miejsce na jezdni i nikt nie nadjeżdża.
- Czeka na swoim pasie, gdy:
  - auto tylko stoi w ruchu, siedzi w nim Seki albo stoi ono w poprzek pasa;
  - do 30 m za przeszkodą stoi inne auto albo stanęłoby tam, hamując (kolejka, która dopiero dojeżdża);
  - do 30 m za przeszkodą droga ostro skręca (ponad 0,8 rad) albo jezdnia kończy się, zanim wróci na pas.
- Wracając na pas, jedzie 2 m/s, dopóki ma przed sobą ostry zakręt albo zwężenie, i przyspiesza dopiero ustawiony wzdłuż pasa.
- **Zmiana także dla G-1799:** zaparkowanego radiowozu tuż przed ostrym zakrętem też już nie objeżdża. Na main objeżdżał go i wyjeżdżał na chodnik.
- W pościgu Tessena porzucone auto Seki zatrzymuje radiowozy jak dotąd, na każdym poziomie. Wrak ruchu omijają także w pościgu.
- Omijanie przeniesione z `police-driver.ts` do `police-round.ts`.

## Pomiar (Grafa z ruchem, do 150 s, przed = main)
Przy wraku Seki patrzy tak, żeby widzieć i wrak, i radiowóz: wrak, na który nie patrzy, gra usuwa. We wszystkich 20 przejazdach z wrakiem po zmianie wrak stał do końca.

| Scena (ziarna od 101) | Przejazdy | Dojechało przed → po | Średni czas dojazdu po | Najdłuższy postój | Energia zderzeń, suma obu aut |
|---|---|---|---|---|---|
| bez przeszkody | 16 | 16 → 16 | 34,8 s (przed 34,8) | 3,4 → 3,3 s | 5,4 → 5,5 kJ |
| porzucony sedan na prostej (S 290) | 8 | 0 → 8 | 48,9 s | 130,8 → 22,7 s | 13,0 → 13,0 kJ |
| wrak ruchu na prostej (S 290) | 8 | 0 → 6 | 57,3 s | 137,1 → 137,1 s | 6,5 → 6,4 kJ |
| porzucony sedan 40 m przed zakrętem (S 192) | 6 | 2 (duchem) → 4 | 58,8 s | 141,2 → 140,6 s | 31,2 → 0 kJ |
| wrak ruchu 40 m przed zakrętem (S 192) | 6 | 0 → 3 | 50,9 s | 139,9 → 135,1 s | 0 → 0 kJ |
| wrak ruchu tuż przed zakrętem (S 215) | 6 | 0 → 0, czeka na swoim pasie | – | 138,4 → 137,9 s | 0 → 0 kJ |

Porzucony sedan w S 215 (4 przejazdy, tylko po zmianie): 4 razy czeka na swoim pasie. Kto nie dojechał, stał na swoim pasie; na lewym nie został nikt.

Bez ruchu, wrak i porzucony sedan co 3 m od S 103 do 295 (po 37 objazdów): środek auta ani razu nie schodzi z jezdni, zderzeń 0. Narożnik wystaje za krawędź najwyżej 0,35 m (bez przeszkody 0,25 m).

## Czego ta zmiana nie robi
Na odcinku ok. 35 m przed ostrym zakrętem i na nim radiowóz nadal stoi za przeszkodą, dopóki Seki patrzy, jak na main. Objazd w tym miejscu kończył się na chodniku albo na lewym pasie obok korka przed rondem.

## G-1803 zostaje otwarty
Zderzenia w S 290 zostają, bo powstają wcześniej, na zakręcie Grafa w rondo Cybulskiego: radiowóz ścina go i zahacza auto czekające na rondzie. Wcześniejsze hamowanie przed zakrętem wydłużyło dojazd o 9% (limit 3%) i zderzeń nie usunęło, więc go tu nie ma. Zostaje też wzajemne czekanie z autem wyjeżdżającym z bocznej ulicy.

## Złote pliki
`police-unit-golden`, dwa osobne commity z opisem. Etapy PIT i blokady drogi są w tych samych krokach, różnią się tylko pozycje. W „hunt on foot” (ziarno 1) dochodzi zderzenie patrolu ruchu z zaparkowanym radiowozem: radiowóz stoi tam gdzie przedtem, tylko teraz ma jeszcze ciało.

## Dowód
- `pnpm dowod` na `police-gap`, `police-stop-short`, `police-round-wreck` i `police-round-parked`: padają bez zmiany, przechodzą z nią.
- Mutacje `docs/mutacje/radiowoz-przeszkody.json` z progami automatycznymi: 78/78, dwie z nich to gęstość szukania, której testy nie mają widzieć. `docs/mutacje/g1799.json`: 30/30 (jedna dopiero po dopisaniu testów wraku do jej listy).
- Wszystkie testy `police-*`, `traffic-*` i `determinism`: 698/698. `determinism` i `traffic-golden` bez zmian.
- `pnpm gates`: 7/7.
- Nie sprawdzono: e2e, innych ulic niż Grafa.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
