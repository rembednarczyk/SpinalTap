## Test G-1158 (brzeg W-3) rozbity na 9 przypadków

Test „on wheels, driven out of W-3's basin into its north bank” w `packages/sim/test/hover-lublin.test.ts` liczył 9 przebiegów (3 starty × 3 wartości gazu, po 300 kroków `driveCar`) w jednym `it`. W CI trwał 12,6 s na #1708 i przekroczył limit 20 s na #1706 (v1706c: ta zmiana go nie spowalnia, lokalnie 2,8-3,2 s na main i na gałęzi).

- Teraz `it.each`: każdy start i gaz to osobny test z własnym limitem. Progi, kroki i scenariusze bez zmian.
- Lokalnie 0,26-0,46 s na przypadek (9/9 zielone). ESLint czysty.

Po scaleniu przeniosę zmianę do #1706.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
