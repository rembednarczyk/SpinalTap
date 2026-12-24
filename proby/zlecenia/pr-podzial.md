Na CI #1322 „Unit test time” padł na teście z #1320 („a street car's driver, whichever file of the drivers' pool…”): 11,5 s, ponad połowę limitu 20 s dla nowego testu. Test robił dwa pełne przebiegi z wierzchołkami po skinningu: jazdę i wyciąganie.

## Zmiana
- Rozdzielony na dwa testy: jazda (lokalnie 3,7 s) i wyciąganie (5,5 s).
- Asercje bez zmian, limity bez zmian.

## Sprawdzone
- `car-seat-model.test.ts`: 8 z 8 testów.
- eslint: czysty.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
