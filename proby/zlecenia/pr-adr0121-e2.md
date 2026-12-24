ADR-0121, etap E2: sonda kontekstu `tools/kontekst`.

- `pnpm kontekst <agentId>` czyta transkrypt agenta i drukuje:
  - tury;
  - tokeny przetworzone i po wagach;
  - czytane na starcie;
  - 5 największych źródeł kosztu skumulowanego;
  - tury czekania i wyniki ponad 10 tys. tokenów;
  - linię „Kontekst: …” z flagami czterech progów z ADR-u.
- `pnpm kontekst --ostatnie N` liczy mediany na typ agenta.
- Python ze standardowej biblioteki, trzy pliki poniżej 270 linii. Budżet roli sonda czyta z sekcji „Wejścia” w `.claude/agents/<typ>.md`.
- Test vitest (9 przypadków) na syntetycznym pliku wzorcowym i na transkryptach generowanych w teście. Każda flaga zapala się tuż nad progiem, a dokładnie na progu nie. 10 mutacji progów i strażników daje czerwone testy.
- Zgodność z pomiarem z ADR-u na trzech agentach, różnica zero w turach i tokenach.
- Odstępstwo: pełny odczyt pliku liczy się od 500 tokenów wyniku. Bez tego progu pętle sprawdzające małe pliki stanu (`*.exit`) zapalały flagę powtórnych odczytów.
- Instrukcja dla orkiestratora w `docs/agenci-kroki/kontekst.md`, a w ADR-0121 akapit „Zrobione” pod E2.

Wzorzec: sonda telemetryczna nad logiem, jak `pnpm car:probe` i `pnpm tiles:measure`. Format transkryptu nie jest publicznym kontraktem, dlatego test działa na pliku wzorcowym.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
