## Co
Bramka „Unit test time” zatrzymała #1269 na `god-objects` (15,8 s, 79% limitu 20 s na shardzie w tempie 1,44), teście niezwiązanym z tym PR-em.

## Przyczyna i zmiana
`godObjects` parsował kompilatorem TS każdy plik `packages/*/src` i `tools/*/src` (1543 pliki), choć klasę mogą zawierać tylko te ze słowem `class`. Teraz tani test tekstu odsiewa resztę przed parsowaniem.

## Sprawdzone
- Lokalnie 2,3 s → 0,7 s.
- Te same 269 klas co przy parsowaniu wszystkich plików.
- `tools/code-health` zielone, eslint zielony.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
