## Co
Usunięte zdublowane bryły donic Alchemii (dopisek G-1037, weryfikator #1248): `planterSolids` placu i `ROOF_PLANTER_SOLIDS` dachu dokładały drugą bryłę 1,2 × 1,2 × 0,6 m obok tej z `modelBoxes` (od #1248). `FRONT_PLANTER_SOLIDS` zostaje (donic zieleni frontu nie ma w `modelBoxes`).

## Skutek
Kolizje bez zmian (ten sam prostokąt), mniej brył.

## Dowód
alchemia-* (sim i app), contract-raid, crowd*, glitch-scan: 48 plików, 617 zielonych; typecheck sim, eslint zielone.

Porządek bez zmiany działania: scalenie po zielonym CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
