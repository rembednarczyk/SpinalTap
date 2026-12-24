G-1097. `standingNear` w `flee-pursuit.ts` uznawał stojących przechodniów tła (ADR-0040) za przeszkody. Przechodniów nie ma w zapisie, więc po wczytaniu stoją kilka centymetrów dalej i uciekający idzie inną drogą niż w grze, z której zapisano stan.

Błąd odsłoniła zmiana wysokości oczu Seki (gałąź `feat/oczy-seki`, osobny PR). Pojawił się w teście `save-load-crowd-panic`, ziarno 9: od kroku 412 obie gry się rozchodzą (hash 72cc8654 wobec 12bdae25).

## Zmiana
- Uciekający nie omija przechodnia tła. Ta sama zasada działa już w `movement-system.ts`: przechodnie ustępują i nie zmieniają stanu, który trafia do zapisu.
- Test `flee-standing-passerby`: zwykła postać stojąca obok jest przeszkodą, przechodzień tła nie.
- Nowy wpis w rejestrze: G-1097.

Wzorzec: rozdział stanu zapisywanego od odtwarzanego. Przechodnie są funkcją ziarna i zegara (ADR-0040), więc nic, co trafia do zapisu, nie może od nich zależeć.

## Sprawdzone
- Nowy test pada bez poprawki i przechodzi z nią.
- Testy sim `flee-*`, `save-load-*`, `determinism*` i `traffic-panic`: 24 pliki, 158 z 158 testów.
- Złoty hash bez zmian.
- Typecheck sim i eslint zmienionych plików: czyste.
- Według agenta z poprawką i oczami na 1,50 m żadne ziarno z 5, 9, 11 i 13 przy kątach −0,55, −0,6 i −0,65 się nie rozjeżdża.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
