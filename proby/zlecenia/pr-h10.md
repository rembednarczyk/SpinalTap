## Co
Podział god objectów, krok H10. O tym, jak zachowuje się okno (dialog, sklep, metro, ekran końca i inne), decydowało dziewięć osobnych list w `compose.ts` i `session-screen.ts`. Teraz jest jeden rejestr `packages/app/src/panels.ts`: 10 paneli i 10 cech każdego z nich. Nowe okno bez kompletu cech się nie skompiluje.

Zachowanie gry bez zmian. Rejestr przygotowuje poprawki G-1877 i G-1952: każda z nich to odtąd zmiana jednej cechy.

## Sprawdzone
- Tabela panel × cecha powstała na starym kodzie i przechodzi bez zmian na nowym. Mutacje 15/15 padają.
- `pnpm gates` 7/7, złote hashe bez zmian, dodatkowo 135/135 testów w 22 plikach aplikacji.

## Niesprawdzone
- Gra w przeglądarce; e2e sprawdza CI.
- Czekanie zamyka się teraz przed menu postaci (wcześniej odwrotnie); stan końcowy jest ten sam.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
