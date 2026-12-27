Naprawia: G-1805, G-1802. G-1803 zostaje otwarty, pomiar niżej.

## Co się zmienia
- **G-1805:** radiowóz na wezwaniu staje 2,5 m przed stojącym autem (`STOP_GAP`), także gdy stoi ono na skos albo w poprzek pasa. Zmierzone na Grafa: przedtem 3,7 m, teraz 2,5 m. `gapAhead` czytał odstęp o 2,6 m za mały, a teraz liczy go do bliższego końca auta wzdłuż drogi. (Commit 9032cc41b podaje „przed: 5,1 m”: to odstęp, w który kierowca celował, nie ten, w którym stanął.) Za innym radiowozem zostaje 6 m (`SEPARATION`), jak było zapisane.
- Zapas, który znikł, ukrywał opóźnienie hamulca kierowcy: stawał 1,2–1,4 m za celem. `BRAKE_LAG` je liczy, a w rzędzie zaparkowanych radiowóz celuje 0,5 m przed swoje miejsce.
- **G-1802:** wrak ruchu i stojące auto, którego nikt nie prowadzi, radiowóz objeżdża tą samą regułą co zaparkowany radiowóz (G-1799): po 2,5 s postoju, z lewej, gdy jest miejsce na jezdni i nikt nie nadjeżdża.
- Czeka na swoim pasie, gdy auto tylko stoi w ruchu, siedzi w nim Seki, stoi w poprzek pasa, za wrakiem stoi korek (mniej niż 30 m wolnego pasa) albo na ostrym zakręcie nie ma jak go minąć.
- W pościgu Tessena za Seki jej porzucone auto zatrzymuje radiowozy jak dotąd, na każdym poziomie.
- Omijanie przeniesione z `police-driver.ts` do `police-round.ts`.

## Pomiar (Grafa z ruchem, graczka patrzy, do 150 s)
| Scena | Przejazdy | Dojechało przed → po | Średni czas dojazdu | Najdłuższy postój | Zderzenia | Energia razem |
|---|---|---|---|---|---|---|
| bez przeszkody | 36 | 34 → 34 | 35,3 → 35,4 s | 135,8 → 135,8 s | 12 → 11 | 12,0 → 11,8 kJ |
| porzucony sedan na prostej (S 290) | 8 | 0 → 8 | – → 45,9 s | 130,9 → 10,5 s | 5 → 5 | 6,7 → 6,7 kJ |
| wrak ruchu (S 290) | 18 | 15 → 15 | 36,3 → 36,3 s | 136,5 → 136,5 s | 3 → 3 | 0,8 → 0,8 kJ |

Średni czas liczony z przejazdów, które dojechały w obu wersjach (przy sedanie: tylko po zmianie). Przejazdów duchem nie było w żadnej wersji, bo graczka patrzy na radiowóz. W scenie z wrakiem ziarno 11 dojeżdża dopiero po zmianie, a ziarno 4 dojeżdżało tylko przed nią: po zmianie auto skręcające z bocznej ulicy staje radiowozowi przed maską i oba czekają na siebie (G-1803).

Porzucony sedan na skrzyżowaniu z rondem (S 230) nadal zatrzymuje radiowóz: na zakręcie o 83° nie ma miejsca na objazd, a wokół stoi korek.

## G-1803 zostaje otwarty
Wszystkie zderzenia z tabeli są w jednym miejscu, na zakręcie Grafa w rondo Cybulskiego (S 227–235). Radiowóz wjeżdża w niego 4–7 m/s i ścina go, zahaczając auto czekające na rondzie (0,1–0,4 kJ) albo auto, które zjechało mu na prawo (do 5,6 kJ). Próba wcześniejszego hamowania przed zakrętem wydłużyła dojazd o 9% (limit 3%) i zderzeń nie usunęła, więc jej tu nie ma. Osobno zostaje wzajemne czekanie z autem wyjeżdżającym z bocznej ulicy.

## Złote pliki
`police-unit-golden`, dwa osobne commity z opisem. Etapy PIT i blokady drogi są w tych samych krokach, różnią się tylko pozycje. W „hunt on foot” (ziarno 1) dochodzi zderzenie patrolu ruchu z zaparkowanym radiowozem: radiowóz stoi tam gdzie przedtem, tylko teraz ma jeszcze ciało.

## Dowód
- `pnpm dowod` na `police-gap`, `police-stop-short` i `police-round-wreck`: padają bez zmiany, przechodzą z nią.
- Mutacje `docs/mutacje/radiowoz-przeszkody.json` z progami automatycznymi: 56/56, dwie z nich to gęstość szukania, której testy nie mają widzieć.
- Wszystkie testy `police-*`, `traffic-*` i `determinism`: 724/724. `determinism` i `traffic-golden` bez zmian.
- `pnpm gates`: 7/7.
- Znany ślad: gdy wrak stoi tuż za tym zakrętem (S 239–240), radiowóz mija go, ale lekko go ociera (0,8 kJ), bo ścina ten sam zakręt.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
