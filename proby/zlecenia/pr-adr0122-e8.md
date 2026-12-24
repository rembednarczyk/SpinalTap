ADR-0122 E8 (P11 + P12): jednolita pomoc narzędzi i ściąga.

## Zmiany
- `--help` w formacie P11 w każdym narzędziu z `package.json` (46 narzędzi, w tym nowe z E7, E9–E14); `Składnia:` liczy się jak `Użycie:`, limit 5–15 niepustych linii.
- `pnpm narzedzia [nazwa] [--zapisz]`: ściąga `docs/agenci-kroki/narzedzia.md`; test pomocy w `tools/code-health` (pada, gdy pomoc i ściąga się rozjadą).
- `python3 -I tools/rejestry/rej.py show ID [--pola]` i `pnpm adr <numer> [<etap|nagłówek>]`.
- `pnpm changelog --help` daje pomoc z kodem 0 i nadal nic nie zmienia (bez `--zwin` pliki zostają, test).
- Uaktualniona pomoc: gates `--pelne`, mutate (testy powiązane, przerwanie kodem 2), `--bez-pamieci` w hashes:check, lublin:pomiary, reach:equal, car:probe.

## Dowód (autor)
`pnpm gates --pkgs tools --skip test:rerun`: wszystkie bramki 0 (test:related: 8 plików, 51 testów). Mutacje rundy 1: 7/7. Pełne testy pakietów w CI.

Uwaga: każda nowa albo zmieniona pomoc wymaga `pnpm narzedzia --zapisz`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
