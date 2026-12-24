## Co
ADR-0119 E5: zwłoki postaci fabularnych zostają w świecie i śpią z chunkiem. Decyzja użytkownika 17.12: każda postać z imieniem w treści dostaje `corpse: "keep"`, bez osobnej listy.

- `ActorDef.corpse?: "keep"` nadany całej nazwanej obsadzie; `UNNAMED_CAST` w `content/cast.ts` dla postaci bez imienia.
- Komponent `keepCorpse` z treści (poza zapisem), przenoszony przez `corpseOf`. Mika z eskorty i sceny uliczne z imieniem dostają go w swoim kodzie.
- `clearCorpses`: zwłoki z `keep`, w świecie i uśpione, są poza pulą, poza limitem 10 zwłok walki i poza regułą 45 m. `unloadChunks` usypia je z chunkiem.
- Zwłok wystroju nie ma jeszcze w treści ani kartach (ADR §7).
- Decyzje użytkownika: zwłoki Kurosawy i Rena mogą zniknąć, gdy przestaje działać ich warunek obecności (G-1457).

## Dowód
- `pnpm dowod`: testy padają bez zmiany, przechodzą z nią.
- Weryfikator: r1 NIE PRZYJĘTE (brak testu strażnika uśpionych zwłok przy pełnej puli). Poprawka bdd09ff0: 2 nowe testy, plik mutacji `docs/mutacje/adr0119-e5.json`, 9/9 mutacji pada.
- Hash i schemat zapisu bez zmian; `pnpm gates --pkgs sim` 7/7.
