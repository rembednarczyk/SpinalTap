## Co
Mgła i smog skracają wzrok strażników i gangerów: pierwszy wpływ pogody na rozgrywkę (ADR-0112 etap 3, decyzja użytkownika 2.12 „Mgła skraca wzrok”).

## Jak
- `packages/sim/src/systems/ai/weather-sight.ts`: `sightShareIn(fog, smog)` = 1 − 0,5 · mgła − 0,3 · smog, nie mniej niż 0,4. Pogoda jest czytana raz na krok z `weatherAt(seed, clock)` (`core`).
- Mnożnik działa na zasięg wzroku frakcji w `sightLine` (percepcja gangerów), w `scanner-system` i u świadków w `crime-system`. Bliski zasięg (`near`) bez zmian.
- Wzorzec: modyfikator widoczności w percepcji AI jak w grach skradankowych (Thief, Splinter Cell), czyli jeden mnożnik zasięgu wykrycia.

## Dowód
- `weather-sight.test.ts`: strażnik Tessena widzi gracza z 13 m w czystym powietrzu, a we mgle nie (ziarno 7, mgła 1 o 4:00 dnia 2). Z 6 m widzi także we mgle. Bez reguły test pada.
- Złoty hash podłogi zmieniony ręcznie: `acdbc903` → `ad166038`. Podłoga (ziarno 1234) startuje o 21:00 w smogu 0,36, więc wzrok strażników wynosi tam 89% zasięgu.
- Testy sim 340 plików (2633), app 139 plików (679), `test:related` 522, lint, typecheck i depcheck zielone.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
