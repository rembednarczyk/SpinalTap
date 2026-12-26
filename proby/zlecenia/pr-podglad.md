Drugi z trzech kroków szybkiego podglądu (decyzja użytkownika 26.12). `pnpm podglad mega prog` trzyma pełną grę otwartą i czyta pliki z dysku, także przed commitem.

- Zmiana w tekście shadera wchodzi do działającej gry, także do materiałów, które gra zrobi później. Teksty liczy Vite z plików `packages/engine/src`, razem z kawałkami i liczbami, które do nich wchodzą.
- Każda inna zmiana sama buduje grę i startuje ją od nowa, z powodem w wyniku. `--sam-shader` pomija to sprawdzenie.
- Shader, który się nie kompiluje: jedna linia błędu, kod 1, gra zostaje na poprzednim.
- Między zleceniami gra śpi, po 30 minutach bez zleceń zamyka się sama. Nowa nie startuje, gdy wolnej pamięci jest mniej niż 7 GB.
- Kod gry się nie zmienia.

**Pomiar na tej maszynie przy innych pracach w tle** (1280×720, `look=full,elewacje`, bez kolejki):

| krok | czas |
|---|---|
| pierwszy start i jeden kadr | 81,5 s |
| dwa kadry bez zmian | 27,9 s |
| zmiana shadera i dwa kadry | 35,9 s i 39,0 s, z tego sama podmiana 2,3–2,4 s |
| zmiana liczby w TS i jeden kadr (build, nowy start) | 96,7 s |
| inna godzina i jeden kadr | 29,3 s |
| procesor: gra w ruchu / uśpiona | 112 % / 1,2 % rdzenia |

Po cofnięciu zmiany kadr `mega` różni się od pierwszego o 1,3 % pikseli (>8), tyle co dwa kadry bez zmian (0,9–1,4 %). `prog` różni się o 4,1 %: pary z samym szumem dla niego nie mierzono.

Testy: `tools/zdjecia/test/podglad.test.ts` (21). Podmianę i usypianie w przeglądarce sprawdza tylko próba powyżej, w CI jej nie ma.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
