ADR-0111, etap 2b2: bilet na kino plenerowe przed Centrum Kultury i leżak gracza (decyzje użytkownika 3.12: siadanie w 2b2, bilet sprzedaje kinooperator).

## Co się zmienia
- Wieczorem, gdy program sceny ma seans kina, pierwszy przechodzień placu staje przy projektorze jako kinooperator (−143,6; −181), za ostatnim rzędem i ponad 1 m od ścieżek. Widzów z przechodniów jest dwóch zamiast trzech; leżak `ck-cinema-4` jest zarezerwowany dla gracza.
- Interakcja `ticket` tą samą drogą co datek (#1261): `syncCinemaTicket` w passerby-system, `buyTicket` w interaction-system. Bilet za 10 kredytów, bez kredytów prompt się nie pojawia. Bilet ważny na seans (`cinemaShowKey`: dzień + kino): w tym samym seansie „Zajmij miejsce” bez opłaty.
- Siedzenie to stan sesji `street2.seated` (klucz seansu, miejsce), bez zapisu i bez zmiany schematu. `holdSeated` w player-control-system trzyma gracza w miejscu (rozglądanie działa), `player.activity = "sit"`. Wstanie: ruch, skok albo interakcja „Wstań” (jak „Wysiądź” z auta, więc działa przycisk na telefonie). Koniec seansu zwalnia miejsce. movement-system bez zmian.
- Teksty `prompt.ticket`, `prompt.ticket.seat`, `prompt.seat.stand` w i18n en i pl; wpis w `changelog.d/`; stan etapu w ADR-0111, backlogu i karcie lokacji.

## Wzorzec
Smart object (The Sims: obiekt mówi, jak go użyć) i siedzenie jako stan gracza (State, „Game Programming Patterns”). Różnica: stan to dane w sesji czytane przez systemy, jak fotel auta z ADR-0097, a nie obiekt stanu z metodami; nie jest zapisywany, wyjściem jest każdy ruch.

## Testy
- `packages/sim/test/ck-cinema.test.ts` (5 testów) i test sesji `packages/app/test/cinema-ticket-session.test.ts` (fałszywy RenderPort: prompt w HUD, `setActivity("sit")`, „Stand up”). Bez zmiany w player-control, interaction albo passerby-system padają 3 z 5 testów sim; bez warunku kredytów pada test „bez kredytów”; test sesji pada bez zmiany w interaction-system.
- Złoty hash determinism bez zmian. `pnpm test:related` (286 testów), typecheck, lint, depcheck, i18n-scan, code-health zielone lokalnie.

## Ryzyka i czego nie sprawdzono
- Zmiana dotyka sterowania gracza (osobny PR, jak każą zasady).
- Poza `sit` na modelu bohaterki, stołek czynności zamiast leżaka i widok FPP na leżaku nie oglądane: etap 3 (engine), zapisane w ADR i backlogu.
- Wróg w walce nie podnosi gracza z leżaka (wstaje ruchem). Po wczytaniu gracz stoi przy leżaku, bilet przepada (jak datek, G-1067).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
