Naprawia: G-1805

Radiowóz na wezwaniu staje 2,5 m przed stojącym autem (`STOP_GAP`), także gdy stoi ono na skos albo w poprzek pasa. Zmierzone na Grafa: przedtem 3,7 m, teraz 2,5 m. (Commit z poprawką podaje „przed: 5,1 m”: to odstęp, w który kierowca celował, a nie ten, w którym stanął.)

## Zmiana
- `gapAhead` czytał odstęp o 2,6 m za mały, bo liczył go od miejsca, w którym pas auta dotyka przeszkody. Teraz liczy do bliższego końca stojącego auta wzdłuż drogi, przy każdym obrocie. Auta w ruchu i ciała bez zmian.
- Zapas, który znikł, ukrywał opóźnienie hamulca kierowcy: stawał 1,2–1,4 m za celem. `BRAKE_LAG` je liczy, a w rzędzie zaparkowanych radiowóz celuje 0,5 m przed swoje miejsce.
- Dotyczy to także pościgu.

## Złoty plik
`police-unit-golden`, osobny commit z opisem. Etapy PIT i blokady drogi są w tych samych krokach, różnią się tylko pozycje. W „hunt on foot” (ziarno 1) dochodzi zderzenie patrolu ruchu z zaparkowanym radiowozem: radiowóz stoi tam gdzie przedtem, tylko teraz ma jeszcze ciało. `determinism` i `traffic-golden` bez zmian.

## Czego tu nie ma
G-1802 (objazd wraku i porzuconego auta) powstawał razem z tą poprawką i dwa razy nie przeszedł niezależnej kontroli: na ulicy dwukierunkowej radiowóz staje nos w nos z autem z przeciwka, a wracając na pas, uderza w auto stojące na lewym pasie. Radiowóz nadal stoi za wrakiem. Decyzją użytkownika z 27.12 powstaje węższa próba. G-1803 zostaje otwarty.

## Dowód
- Niezależna kontrola przyjęła G-1805 osobno: odstęp mierzony do bliższego końca auta, test pada na starym kodzie, 16 przejazdów po Grafa bez przeszkody ma ten sam średni czas (34,8 s) co main.
- Wszystkie testy `police-*`, `traffic-*` i `determinism` przeszły u autora razem z objazdem (698/698); dla samej tej zmiany pełny przebieg robi CI.
- Mutacje `docs/mutacje/g1805.json`: 14 z 14 pada, 11 na GitHubie, 3 lokalnie po zaostrzeniu testu miejsca postoju.
- Nie sprawdzono: e2e lokalnie, innych ulic niż Grafa.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
