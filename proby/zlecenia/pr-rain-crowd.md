## Co
ADR-0112 etap 3, „mniej ludzi w deszczu”:
- mieszkaniec tłumu dostaje z ziarna (osobny strumień `crowd-shelter:`) próg `shelter`; pod gołym niebem bez parasola schodzi z ulicy, gdy opad przekroczy próg; z parasolem (35%) albo w środku zostaje;
- zejście i powrót tą samą drogą co przy zmianie godziny: co 15 kroków, nigdy na oczach gracza; w ulewie zostaje ok. 45% tłumu (deptak, high, 22:00: 32 → 18–22);
- `world/step-weather.ts` (`stepWeather`): pogoda kroku czytana raz dla wzroku, słuchu i tłumu (czysty refaktor);
- `changelog.d/`, wpis w ADR-0112 i backlogu.

## Sprawdzone
- `pnpm gates` 7/7; hash i zapis bez zmian (tłum nie jest zapisywany, podłoga testowa bez tłumu).
- Weryfikator: PRZYJĘTE. Dowód 2/4 testów pada ze starym `crowd-system.ts`; losowania `look`/`umbrella`/`role` identyczne co do bajtu (1920 planów, 4 ziarna); 104 pliki pominięte przez `test:related` (872 testy) zielone.

## Niesprawdzone
- Wygląd ulic w deszczu w przeglądarce; e2e w CI.
