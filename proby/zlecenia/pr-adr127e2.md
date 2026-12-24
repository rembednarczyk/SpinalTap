## Co

ADR-0127 etap 2: zeskok z drabiny jako obraz dotychczasowego puszczenia przyciskiem skoku powyżej 1,5 m (decyzja użytkownika 17.12: bez nowej mechaniki ani wejścia).
- `world/ladder-off.ts`: próg `LADDER_DROP_MIN` 1,5 m od podłogi, `LADDER_OFF_TIME` 0,5 s; `Entity.ladderOff` poza zapisem; render-sync wysyła `ladderOut` `kind: "off"` w powietrzu.
- Klip „Jumping Down” przycięty do lotu (1,45–1,75 s), pochylenie odwrócone od ściany; `ladderTopFrame` → `ladderOutFrame` (wyjście górą bez zmian).
- ADR-0127 p.1 i p.3 zgodne z decyzją.

Hash i zapis (v65) bez zmian.

## Sprawdzone

- `pnpm gates` zielone, dowody sim i engine, mutacje 8/8.
- Weryfikator: PRZYJĘTE po poprawkach (spec e2e usunięty, bo nic nowego nie sprawdzał i dokładał 100 s do najdłuższej grupy E2E; poza bez skoku w ścianę).
- Zrzuty z modelami postaci (0,10 / 0,25 / 0,40 s) wysłane użytkownikowi.

## Nie sprawdzone

- Telefon.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
