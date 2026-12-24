## Co
Etap 2 ADR-0113, wariant C według decyzji użytkownika z 1.12 („biegnie wzdłuż ściany”): osaczony przechodzień ucieka wzdłuż ściany i stoi dopiero na końcu drogi. Do tego tania mapa bezpieczeństwa przy zagrożeniu w ruchu. Wszystko nadal za flagą `fleeDescent`, domyślnie wyłączoną: złoty hash i wszystkie testy przy wyłączonej fladze bez zmian. Przełączenie domyślne idzie osobnym PR-em po decyzji o jednym teście (niżej).

## Jak (wzorce)
- Wariant C: gdy na mapie nie ma kroku po stronie biegacza z dala od zagrożenia, biegacz schodzi wzdłuż ściany po samej odległości od zagrożenia. Stoi dopiero na końcu drogi.
- Podążanie za ścieżką: pure pursuit (Coulter 1992) w `flee-pursuit.ts`. Ścieżka jest przedłużana od końca, a stojący ludzie są omijani.
- Koszt: mapa Brogue z odcięciem (Dijkstra do zasięgu biegacza + 12 m), pole rosnące leniwie, osobne okno `FLEE_MAP_WINDOW` (48 m), ścieżka zachowana przy zmianie komórki zagrożenia (jak korytarz ścieżki w Detour).
- Ścieżka przepada po każdym kroku bez ucieczki, więc zapis i odczyt w połowie ucieczki dają ten sam przebieg (G-883 z flagą).

## Pomiar, 59 scen (pełna tabela w ADR, „Pomiar etapu 2 (2.12)”)
| | wył. | C |
|---|---|---|
| skoki kierunku | 714 | 8 |
| kroki ku zagrożeniu | 828 | 62 (wszystkie w scenie k5) |
| mediana jednostek na krok | 958 | 125 |
| pościgi w zaułku | 658–958 | 611–766 (etap 1: 2900–4662) |
| korytarz W-3 | 953 | 303 |

- Na każdej scenie skoki i kroki ku zagrożeniu są nie gorsze niż przy wyłączonej fladze.
- Bez pamięci miasta (`SEKI_CITY_CACHE=off`) tabela wychodzi taka sama.

## Co blokuje przełączenie domyślne
1. `flee-far-way` „by the west wall of W-3's hall they do not stand” (k6, k7, k0) z flagą pada: biegacz przebiega 4,5–6,5 m wzdłuż ściany i stoi 3,1–3,6 s (próg 2 s) na końcu drogi, której jedyne wyjście prowadzi obok zagrożenia. To zachowanie z decyzji użytkownika, a test powstał przed nią. Asercji nie osłabiono, zmiana czeka na decyzję.
2. Scena W-3 k5 kosztuje 2924 jednostki na krok (wyłączona flaga: 2769), bo biegacz stoi w ścianie poza zasięgiem mapy i biegnie na starych sondach.

## Bramki
- Typecheck, lint i depcheck czyste.
- `test:related` 423/423, sim 2627/2627.
- Determinism i save-load-crowd-panic z flagą zielone (poza złotym hashem, który z flagą zmienia się zgodnie z oczekiwaniem).
- Nowe testy w `flee-descent.test.ts` padają bez zmiany: 3,16 m przy progu 4 i 4662 jednostek na krok przy progu 1150.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
