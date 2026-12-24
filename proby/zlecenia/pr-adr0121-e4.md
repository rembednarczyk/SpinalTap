ADR-0121, etap E4: CLAUDE.md jako plik wejścia.

- `CLAUDE.md` zmalał z 9107 do 3635 B (ok. 5,5 → 2,2 tys. tokenów w każdej turze).
- Zostały: start sesji, własność pakietów, 9 reguł twardych w skrócie, tabela „Gdzie szukać” i DoD.
- Przeniesienia:
  - pełne reguły twarde do `docs/reguly-twarde.md`;
  - testy do ADR-0046;
  - glitche do ADR-0054;
  - topografia do nagłówka `docs/topografia.md`;
  - wzorce do `docs/agenci-kroki/wzorce.md`.
- Test rozmiaru w `tools/code-health`: limit 4096 B.
- W `orchestrator.md` limit pliku stanu 8 KB.

Wzorzec: ICM, mały plik wejścia, który tylko kieruje.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
