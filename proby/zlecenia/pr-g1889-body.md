## Co się zmieniło
- **G-1889.** Fala Hebi po śmierci Oyajiego i zasadzka po śmierci Miki nie są już w walce bez końca. Odpuszczają graczkę jak każdy, a jej strzał przy nich znów jest przestępstwem. Żywa ofiara dalej trzyma falę.
- **G-1890.** Niezaalarmowany strażnik z tropem, do którego nie ma drogi, po 20 s bez postępu rozgląda się i wraca na posterunek. Marsz drogą, która istnieje, się nie liczy, więc długą drogą dochodzi.
- **G-1895.** Nieprzytomnego nikt nie budzi przez strop, a miejsce pod galerią nie liczy się jako dojście do tropu na niej. Znalazca bez drogi do ciała próbuje raz i zostawia je następnemu.

## Zapis i złoty hash
- Schemat bez zmian. Czas bez postępu to wartość ujemna w polu `search`, które zapis już miał.
- Zmienione wartości w `reinforcement-sidestep.test.ts`, za zgodą użytkownika z 22.12. Zmienia je tylko `search` strażnika security:1 (-2,717); po wyzerowaniu pola wszystkie dotychczasowe kolumny się zgadzają.

## Sprawdzone
- Dowód z rundy 1: na bazie pada 12 z 14 testów paczki, ze zmianą przechodzą wszystkie. Runda 2 dodała test progu wysokości dojścia (1,4 m, 1,6 m i 3 m).
- Mutacje: 20 z 20 w rundzie 1 i 2 z 2 dla progu wysokości w rundzie 2, wszystkie padają.
- Bramki po scaleniu main (27906645): typecheck, lint, depcheck, code-health, hashes:check i build zielone. `test:related` za pierwszym razem przekroczył limit czasu w `alchemia-market.test.ts` (21,5 s przy limicie 20 s, obciążona maszyna); powtórka całej bramki zielona.

## Niesprawdzone
- e2e i pełne testy pakietów (idą w CI).
- Ciało ze znalazcą przez prawdziwe wczytanie zapisu: test odtwarza stan po wczytaniu ręcznie.
- Fala, której ofiara jest nieprzytomna, a nie martwa: z kodu dalej trwa.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
