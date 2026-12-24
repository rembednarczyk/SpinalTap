ADR-0122 E1 (P1): `pnpm lublin:pomiary --ref <ref> --out <katalog>`, pomiary kroku Lublina jedną komendą.

- `tools/review-probes/src/lublin-pomiary.ts`: po kolei `reach:equal`, `ring:edge`, `tiles:measure`, sterta (droga start → wschód nabrzeża, z `release` i bez, mediana z `--runs`), skan; `pomiary.json` i `pomiary.txt`. Kod 1 przy fladze, 2 gdy miara nie ruszyła; `--only` wybiera miary. Ref ustalany raz na starcie.
- `heap-probe.ts`, `pomiary-report.ts`, test `tools/review-probes/test/lublin-pomiary.test.ts`, README, krok `docs/agenci-kroki/lublin-pomiary.md`.

Sprawdzone (autor): przebieg wobec origin/main 482 s (równe, 0 braków, skan 0 nowych, sterta −0,7/−0,8 MB jako tło), 6 mutacji pada, `pnpm gates` 8/8.
Nie sprawdzone: sonda sterty bez testu z grą (tylko przebieg rzeczywisty); ref instalowany trzy razy (osobne worktree miar).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
