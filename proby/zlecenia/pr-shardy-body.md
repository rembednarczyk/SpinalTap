## Co
- Najdłuższy plik każdego sharda testów jednostkowych startuje pierwszy, reszta w dotychczasowej kolejności Vitest (`tools/test-time/src/sequencer.ts`).
- Odświeżone czasy plików (`pnpm test-time:refresh`, 5 przebiegów main); poprzednie były z 11.12.

## Dlaczego
Shard 2 został dziś dwa razy przerwany po 20 minutach (main 96e2a422 i #2028). `traffic-junction-drive.test.ts` trwa do 8,5 min i startował po około 10 minutach, więc kończył sam, gdy reszta była gotowa. Limitu nie podnoszę.

## Pomiar
- Podział według nowych czasów na przebiegu 96e2a422: największy shard z 42,2 na 35,4 min czasu plików (narzędzie `refresh`).
- Prawdziwy przebieg Vitest z jednym workerem: wskazany plik rusza pierwszy, kolejność pozostałych prawie bez zmian.

## Sprawdzone
Testy sequencera (8), lint i typy narzędzia. Skrócenie sharda na CI pokaże dopiero ten PR.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
