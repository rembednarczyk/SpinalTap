## Co
Usunięty wyjątek `tools/test-time` dla testu `raid_east: she stops on P3's landing ... still 15 s` (G-1191). Test ten rozbił #1722; nowe przypadki trwają na CI 2,8-6,1 s (do 31% limitu 20 s), więc wyjątek niczego nie dopasowuje. Zmiana zaostrza bramkę czasu.

## Sprawdzone
- `pnpm exec vitest run tools/test-time`: 52/52.
- Grep: żaden test nie nosi już tej nazwy.

## Niesprawdzone
- Pełne CI (uruchomi się w PR).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
