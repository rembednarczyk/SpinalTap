## Co
`pnpm test-time:refresh` po #1588 (ADR-0109): czasy plików testów jednostkowych jako mediana z 5 ostatnich przebiegów main z artefaktami `unit-times-*` (44526b4, 575dc4d, bdfde28, 4148a0d, ec08056).

- `tools/test-time/data/file-times.json`: 1161 → 1345 plików (184 nowe, żaden nie ubył).
- 184 pliki bez czasu (ok. 17 min) szły dotąd do shardów z haszu rendezvous; teraz wchodzą do LPT.

## Skutek (wypis narzędzia)
Największy shard: podział, który się wykonał → LPT z nowymi czasami:

| przebieg | przed | po |
|---|---|---|
| 44526b4 | 38,0 | 31,0 |
| 575dc4d | 38,4 | 30,2 |
| bdfde28 | 39,3 | 35,5 |
| 4148a0d | 37,6 | 32,6 |
| ec08056 | 37,2 | 32,2 |

## Sprawdzone
`vitest run tools/test-time`: 52/52.

## Nie sprawdzone
Rzeczywisty czas shardów w CI tego PR (zobaczę w przebiegu).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
