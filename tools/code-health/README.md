# code-health

Strażnicy rozmiaru, puszczani w `pnpm gates` (bramka `code-health`) i w CI: `pnpm exec vitest run tools/code-health`.

- **God objecty (ADR-0031).** `test/god-objects.test.ts`: klasa ma najwyżej 20 członów (metody, akcesory, właściwości z funkcją). Klasy ponad limit trzyma `test/god-objects-baseline.json`, baza tylko spada (`GOD_BASELINE=update` w commicie podziału).
- **Zapisy fokusu i rozmowy (H9).** `test/focus-writers.test.ts`: `focusId`, `focusPrompt`, `dialogueActive` i `talkingTo` pisze w `packages/sim/src` tylko `world/focus.ts` i stan początkowy (`context.ts`). Gdy test pada, zamiast zapisu wywołaj `setFocus`, `clearFocus`, `openTalk` albo `closeTalk`. Wyjątki są w teście po nazwie i lista tylko się skraca.
- **Plik wejścia (ADR-0121 (c)).** `test/entry-size.test.ts`: `CLAUDE.md` ma najwyżej 4096 B (bajty UTF-8). Gdy test pada, przenieś sekcję do pliku z tabeli „Gdzie szukać” w `CLAUDE.md` i zostaw tam jedną linię odsyłacza. Limitu nie podnosimy.
