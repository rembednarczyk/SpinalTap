# fix(sim): cudze trafienie nie nasyła gangera na Seki (G-1968)

Na gałęzi `fix/h3-b-wybuch` (scalić po niej). Decyzja użytkownika 22.12: „Rozgląda się”.

Alarm trafienia ma trzy wartości: `"fight"` (jej trafienie), `"search"` (cudze auto, cudza kula i Short Circuit: 6 s rozglądania tam, gdzie stoi, bez położenia Seki) i `"none"`. `blow()` w `strike.ts` używa tej samej funkcji. Szukanie jest w `world/look-around.ts`, bez kopii w skanerze.

Skutki: potrącony cudzym autem wraca po szukaniu na posterunek, jej późniejszy cios jest znów napaścią, a gang z terytorium nie jest sprowokowany (uraza 5 -> 0).

Testy: `foreign-hit.test.ts` (nowy), `last-blow.test.ts` (prowokacja i uraza). Mutacje: `docs/mutacje/h3-c-cudze-trafienie.json`, 7/7.

Poza zakresem: hałas cudzego strzału (`alertNearbyGangers`, `combat-system.ts`) nadal alarmuje obcą frakcję w zasięgu.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
