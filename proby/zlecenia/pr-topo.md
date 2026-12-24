Uwaga kuratora z przeglądu #1345: `tools/topo-review.sh` nie wymieniał kafli `packages/app/public/map/*.json` (ścieżka z ADR-0114 E1a), więc pakiet przeglądu pokazywał 4 z 7 zmienionych plików mapy. Dopisuję tę ścieżkę do `map_re`.

Sprawdzone: `bash -n`, dopasowanie ścieżki `packages/app/public/map/1_0.props.json`. Nie puszczałem pełnego `topo:review`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
