## Co
Naprawa czerwonego main po #1442: `police-car-session.test.ts` (z #1440) przekraczał 20 s w pełnym przebiegu shardu 4 (21,6 s, potem ponad 20 s w jedynym ponowieniu). To samo drzewo przeszło w PR #1442 w 7,5 s i w #1440 w 9,6 s, więc przyczyną jest koszt testu pod obciążeniem pełnego shardu, nie zmiana kodu.

## Przyczyna (pomiar lokalny pierwszego testu, 5,5 s)
- pierwsza budowa miasta w `newGame`: 2,2 s;
- kroki symulacji: 1,9 s;
- klatki fałszywego renderera na każdym z ok. 1900 kroków: 1,7 s.

## Poprawka (ADR-0046: szybsza konstrukcja, limit bez zmian)
- miasto buduje się raz w `beforeAll` (oprawa trzech testów pliku), każdy test dalej zaczyna własną grę;
- długa jazda rysuje co 10. krok i raz przed sprawdzeniami HUD (prędkość na desce bez wygładzania).

Pierwszy test 2,6–2,8 s w trzech przebiegach (load 3,3–3,9), cały plik zielony. Lint i typecheck zielone.

## Nie sprawdzono
Pełnego shardu 4 lokalnie (zrobi to main po merge).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
