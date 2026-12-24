Usprawnienia procesu z decyzji użytkownika z 30.11 („wykonaj te usprawnienia”). Punkty 1, 3, 4, 5 i 6. Pomiar importu w testach (punkt 2) idzie osobnym PR-em, z pomiarem przed i po.

**Zasady**
- **Weryfikator** (`change-verifier.md`): wyniki bramek bierze z CI i logu autora. Sam sprawdza dowód testu, skutki uboczne i zachowanie w grze. Limit ok. 15 min.
- **Orkiestrator** (Cykl, kroki 6 i 9):
  - lista kontrolna autora przed PR-em: typecheck pakietu, `test:related`, test pada bez poprawki, zrzut jednego kadru;
  - zmiany niskiego ryzyka scalane po zielonym CI i weryfikowane zbiorczo;
  - wpisy rejestru w tym samym PR co poprawka; powrót do osobnych PR-ów, gdy w tygodniu dwa PR-y złapią konflikt w `docs/glitches.md`.
- **`docs/agenci-zasady.md` i `CLAUDE.md`:** te same punkty dla agentów; test walki albo symulacji z progiem liczy medianę co najmniej trzech ziaren.
- **`docs/decyzje.md`:** wpis o decyzji.

**Narzędzie `pnpm test:related [pliki] [--list]`** (`tools/test-related`)
- Wybiera testy w promieniu 3 kroków odwróconego grafu importów.
- Nie przechodzi przez węzły, czyli pliki importowane przez ponad 20 innych (indeksy, fasada renderera).
- Dokłada znane dalekie zależności z `data/far.json` (pierwsze wpisy z dzisiejszych awarii: meble → tłum, Alchemia, W-3).
- Wzorzec: wybór testów po odwrotnych zależnościach (`jest --findRelatedTests`, `vitest related`, `rdeps` w Bazelu) z cięciem na węzłach.
- Pomiar:
  - `vitest related` dla `atmosphere.ts` brał 114 plików (9 min), `test:related` bierze 7;
  - dla `props-rows.ts` 2 pliki w 4 s;
  - dla `furniture.ts` 66 plików, z czego uruchamia 40 najbliższych.
- Testy narzędzia: `tools/test-related/test/graph.test.ts`.

**Bramki lokalnie:** typecheck, lint, depcheck OK.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
