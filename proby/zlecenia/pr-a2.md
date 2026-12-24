## Co
ADR-0115, krok A2. `WORLD_SCENERY_CATALOG.itemsOf(chunk)` liczy widoki chunka (z chunkami przed nim w jego kaflu), a nie bierze ich z listy całego miasta. `WORLD_SCENERY` składa się z części per chunk w dawnej kolejności. Id i treść widoków są takie same jak na main, a przebieg symulacji się nie zmienia.

Przy okazji (osobny commit) trzy uwagi weryfikatora #1376 w engine:
- komentarz `START_REACH` z rogami kadru 500, 537 i 593 m;
- test `letGoOfNames` w `CellQueue.within`;
- test 2 w `start-city` sprawdza też grunt i wodę.

## Pomiar
- Pierwsza synchronizacja na starcie, na zimno: 446–536 → 406–445 ms, pamięć 14,7 → 12,6 MB, te same 7619 widoków.
- Sesja aplikacji: −3,7% w parach (w rozrzucie). Heap po nowej grze: 232,5 → 230,2 MB.
- W przeglądarce zysku jeszcze nie ma, dopóki engine czyta całą listę. To krok C, dług opisany w ADR.

## Testy
- Z plikami z main pada 9 z 9 nowych testów. Sondy mutacyjne: 10 z 10 czerwonych.
- Skróty dwunastu struktur (`skala-e2t-digest`) są identyczne z main, przebieg Lublina też.
- sim, engine i app: 5706 testów zielonych. `hashes:check` zgodny, skan 4801 → 4801.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
