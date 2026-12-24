## Co
Ucieczka przechodniów po mapie bezpieczeństwa (wariant C, ADR-0113) jest domyślnie w grze, zgodnie z decyzją użytkownika z 2.12 („Tak, zmień test”). Flaga `fleeDescent` zostaje jako wyłącznik awaryjny. Stare reguły sond, które przejęła mapa, są usunięte.

## Commity
1. `fromSnapshot` przyjmuje `fleeDescent`, domyślnie jak nowa gra (wcześniej zawsze false).
2. Test G-883: doker z W-3 zapisany po 0,5 s ucieczki. Dwa wczytania tego samego zapisu idą 3 s identycznie.
3. perf, bez zmiany zachowania: relaksacja mapy kolejką kubełkową (algorytm Diala), najbliższy punkt ścieżki raz na krok. Każda mapa zgodna ze starą implementacją (0 różnic).
4. Przełączenie: `FLEE_DESCENT = true`, złoty hash podłogi `f9fc92ae` → `acdbc903` (zmieniła go reguła ucieczki wariantu C). `flee-far-way` k6/k7/k0 sprawdza bieg ≥ 4 m (6,5 / 6,5 / 4,5 m), 0 kroków ku zagrożeniu i postój tylko na końcu drogi (zysk ≤ 0,5 m). `nav-share` liczy oba okna.
5. Usunięte, każda reguła sprawdzona osobno: `safestTurn` (z `safetyOf`, `safetyFor`, `safetyFrom`, `inPocket`), `walkedWay`, `bendsBack`, `heldCourse`. Złoty hash się nie zmienił. Zostaje `FLEE_REVERSAL` (bez niej pada k5) i rdzeń sond poza mapą.
6. ADR-0113 przyjęty, sekcja „Przełączenie (2.12)”, k5 jako znany wyjątek kosztu. Wpisy w changelog.d i decyzje.md.

## Wyniki
- Sim i app: 478 plików, 3308 testów zielonych, w tym wszystkie `flee-*` i `crowd*`.
- Typecheck, lint, depcheck zielone. `test:related`: 297 testów.
- Pomiar 59 scen: 8 skoków i 62 kroki ku zagrożeniu (przed: 714 i 828).

## Ryzyka
- Testy podłogi rosną z ok. 1,7 do 2,5–2,8 s. To tylko ostrzeżenie bramki czasu, bo próg porażki to 75% z 20 s. Średni koszt 857 jednostek na krok mieści się w budżecie korytarza W-3 (1150).
- Wyłącznik awaryjny po usunięciu reguł działa gorzej niż stara ucieczka sprzed ADR-0113: 788 skoków i 963 kroki ku zagrożeniu zamiast 714 i 828. Jeśli potrzebny pełny stary stan, wystarczy rewert commitu 5.
- Próg „koniec drogi” 0,5 m: k6 i k7 dają dokładnie 0,5 m. Wartości idą co 0,25 m, więc to nie szum, ale zapasu nie ma.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
