ADR-0122 E2 (P2): `pnpm car:probe all --ref <ref>` z werdyktem.

- Każda rodzina ma `Family.headline(rows)` (liczby „niżej lepiej” z marginesem: 0 dla liczników, 1e-3 dla m i m/s); `tools/car-probes/src/verdict.ts` składa tabelę ref | HEAD na początku wyniku z flagą REGRESJA albo „lepiej”.
- `--out <katalog>`: `car-probe.json` (werdykt, regresje, wiersze) i `car-probe.txt`. Kod wyjścia 0 także przy REGRESJA (decyzja autora i weryfikatora).
- Test `tools/car-probes/test/verdict.test.ts`, krok `docs/agenci-kroki/car-probe.md`, karty mapy.

Sprawdzone (autor): 13 mutacji pada, `car:probe all --quick --ref bd4a5157^` 129 s (2 regresje w field, 9 poprawek, kierunek jak w ręcznej tabeli v1668b), `pnpm gates` 8/8, `tools/mapa` 4/4.
Nie sprawdzone: pełny (nie --quick) przebieg all.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
