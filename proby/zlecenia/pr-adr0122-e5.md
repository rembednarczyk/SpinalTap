ADR-0122 E5 (P7): `pnpm bench:memo --ref <ref> --out <katalog>`, 11 gorących pamięci treści HEAD wobec refu.

- `tools/bench-ab/src/memo.ts` (ref w osobnym worktree, usuwanym na końcu), `memo-cases.ts` (11 przypadków), `memo-stats.ts` (ns na wywołanie, mediana z 5 przebiegów po 2 mln wywołań, tabela z flagą), `memo-probe.ts` (plik Vitesta kopiowany do mierzonego drzewa i usuwany).
- Rundy HEAD, ref, ref, HEAD; flaga powyżej max(próg, szum); domyślny próg 30% (kalibracja: ten sam kod daje do 25,8% różnicy na tej maszynie).
- Test `tools/bench-ab/test/memo.test.ts` (10 przypadków), krok `docs/agenci-kroki/bench-memo.md`.

Sprawdzone (autor): 9 mutacji miary pada, dwa przebiegi kalibracji, `pnpm gates` 8/8.
Nie sprawdzone: ścieżka `brak` na starym refie (tylko testy); czułość poniżej 25% na tej maszynie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
