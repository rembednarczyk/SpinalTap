## Porsche 930 z akcentami Lublina 2077

Realizuje decyzję użytkownika z 4.12 („porsche dostaje cyberpunkowe akcenty”, `docs/decyzje.md`). Sylwetka 930 Turbo się nie zmienia, jak w restomodzie. Dochodzą akcenty:
- LED-y w progach;
- krawędź LED na spojlerze;
- świecąca tablica „LU 2077”;
- pas frakcji w zieleni Hebi;
- ekran nawigacji w desce.

Wzorce, opisane w dopisku do ADR-0058:
- atlas tekstur z komórkami samoświecącymi i komórką z maską (jedna skóra, bez nowych siatek);
- LOD z budżetem na poziom (Luebke 2002); w wersji dalekiej akcenty są tylko łatami koloru;
- restomod.

### Liczby
| | przed | po | limit |
|---|---|---|---|
| -hi trójkąty | 11 689 | 11 867 | 12 000 |
| -hi plik | 2 475 496 B | 2 495 772 B | 2600 KiB |
| blisko | 2114 | 2461 | |
| telefon | 350 | 349 | 350 |
| daleko | 100 | 122 | |

- dc/am wszystkich scen npr-perf bez zmian.
- Pamięć skóry bez zmian.
- Migawka NPR bez zmian, złoty hash bez zmian.
- Dwa pełne wypieki dały te same bajty, a Datsun jest bajt w bajt jak na main.
- Nowy test akcentów: na plikach z main pada 5 z 6, po zmianie przechodzi 6 z 6.

### Przy okazji
- Komentarze w `vehicle-closeup-pools.ts` i `vehicle-views.ts`: zbliżenia i wersja `-lite` zależą od jakości, nie od urządzenia (uwaga weryfikatora #1361).
- Spec zrzutów pojazdów przyjmuje teraz zmienną `VEHICLE_QUALITY`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
