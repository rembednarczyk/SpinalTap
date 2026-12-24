## Co
Otwarte (uniesione) drzwi sportowego auta mają wnętrze i obrzeże, więc od środka i z boku nie są już cienką kreską (uwagi użytkownika z 3.12).

## Jak
- Wzorzec: modyfikator Solidify z Blendera. `vehicle-door-shell.ts` przy budowie zbliżenia dokłada do zakresu drzwi:
  - kopię ścian przesuniętą o 6 cm do środka po uśrednionych normalnych, z odwróconym nawinięciem i normalnymi;
  - obrzeże z czworokątów wzdłuż otwartych krawędzi (krawędzie jednego trójkąta, dopasowane po położeniu).
- Różnice wobec Solidify: stała grubość bez korekty narożników, płaskie normalne obrzeża, wnętrze z UV i lakierem zewnętrza.
- Zakres drzwi rośnie o nowe wierzchołki (drzwi są ostatnim zakresem wypieku), więc `poseDoor` obraca je bez zmian. Ok. 1,5 tys. wierzchołków więcej w zbliżeniu, bez nowej siatki i wywołań rysowania.

## Dowód
- `vehicle-door.test.ts`: drzwi zbliżenia bez zmiany mają 165 otwartych krawędzi, z nią 0; testy powłoki na prostym panelu (wnętrze o grubość do środka, normalne odwrócone, nadwozie nietknięte, zakres nie ostatni zostaje bez zmian).
- `vehicle-wheels.test.ts`: kolejność kół sprawdzana wprost (po nadwoziu, przed drzwiami) zamiast heurystyki połowy wierzchołków.
- Rzut geometrii otwartych drzwi z odrzucaniem tylnych ścian: przed zmianą od środka widać dwa paski, po zmianie pełny panel.
- Lokalnie: typecheck engine, eslint zmienionych plików, `pnpm test:related` (359 testów).

## Nie sprawdzone
- Wygląd w przeglądarce z cieniowaniem NPR (migawka NPR w CI).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
