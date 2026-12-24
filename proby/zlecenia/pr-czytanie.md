Pomiar 16.12 na 38 agentach z 72 h: `sed -n`, `cat` i `grep` to ok. 2/3 kosztu odczytów kontekstu (tekst przeczytany na starcie wraca w każdej następnej turze), bramki i czekanie poniżej 1%.

- Nowe narzędzie `pnpm kod <plik.ts> [<nazwa|Klasa.metoda>]` (`tools/kod`): spis deklaracji z zakresami linii albo jedna deklaracja z numerami linii, z drzewa składni TypeScript. Test 4 przypadków.
- `docs/agenci-zasady.md`: reguła „Czytasz deklaracje, nie pliki” (pnpm kod, pnpm adr, `cat` do ok. 80 linii, Read z `limit`, `grep` najpierw `-l`).
- `tools/brief`: linia o czytaniu w każdym briefie (z testem).
- `.claude/agents/orchestrator.md`: brief podaje plik i nazwę deklaracji; poprawka po NIE PRZYJĘTE idzie do wznowionego autora.
- `docs/agenci-kroki/narzedzia.md` przepisane przez `pnpm narzedzia --zapisz`.

Bramki lokalnie: 7/7 OK (typecheck, lint, depcheck, code-health, test:related, hashes:check, build). Efekt zmierzę tym samym pomiarem po kilku przebiegach agentów.
