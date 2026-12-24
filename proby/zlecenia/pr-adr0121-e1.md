ADR-0121, etap E1: kontrakty wejść agentów.

- Rdzeń `docs/agenci-zasady.md` zmniejszony z 14,7 do 4,9 KB. Kroki czytane tylko wtedy, gdy są potrzebne, przeniesione do `docs/agenci-kroki/` (bramki, pomiary, zrzuty, rejestry, kontekst).
- Każda definicja agenta w `.claude/agents/` ma sekcję „Wejścia” (co czytać, czego nie ładować), budżet startu (20/30/40 tys. tokenów) i limit raportu do 2,5 tys. znaków.
- Szablon briefu orkiestratora ma pole „Wejścia”.
- Usunięte trzy starsze sprzeczności:
  - agenci nie pushują;
  - rejestry zmieniają tylko przez `rej.py`;
  - poprawiona ścieżka `--work` w zrzutach.

Wzorzec: ICM (Interpretable Context Methodology), kontrakt etapu z dokładnymi wejściami i listą „Do NOT load”. Różnica: nasze etapy to role agentów, a kontrakt jest w definicji agenta, nie w osobnym pliku etapu.

Zmiana tylko w dokumentacji, CI nie uruchamia testów.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
