## ADR-0119 E2: usuwanie zwłok

- Stałe w `core/src/world/corpses.ts`: 45 m, 60 m, 10 w promieniu 25 m, pula 32 (24 przy gęstości tłumu `low`), 60 s.
- Nowy `corpseSystem` w `createSystems()` zaraz po `deathSystem`: `clearCorpses` co 15 kroków i w kroku śmierci (zastępuje `capCorpses` z E1). Najstarsze zwłoki znikają tylko poza kadrem; w kadrze dopiero po 60 s ponad limit (czas z `death.tick`, bez nowego pola zapisu).
- `unloadChunks` usuwa zwłoki bez migawki (G-239 zostaje dla ogłuszonych).
- Silnik: widok zwłok usuniętych przez sim zapada się 1,2 s (`CharacterDeaths.sink`); kontrakt portu bez zmian.

**Testy.** `sim/test/corpse-cleanup.test.ts` (6, ok. 2 s) zamiast `corpse-cap.test.ts`; zapadanie w `engine/test/corpse-hold.test.ts`. Dowód: 7 nowych testów pada na bazie, przechodzi ze zmianą. Oczekiwania starych testów dostosowane do reguł E2 (strażnik alejki 67 m od startu znika od razu; zabici napastnicy i posiłki nie wracają).

**Zapis i hashe.** Schemat zapisu bez zmian; złoty hash i `hashes:check` bez zmian.

**Bramki u autora.** `pnpm gates --pkgs core,sim,engine,app --skip test:rerun`: 0 z 7 padło. Smoke e2e lokalnie pada na timeoucie `beforeAll` tak samo na main (środowisko).

Zostaje: pomiar `body-watch` przy 32 zwłokach; torba po zniknięciu nieprzeszukanych zwłok (E3).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
