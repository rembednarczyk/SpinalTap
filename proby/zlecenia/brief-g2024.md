# Paczka: cudzy strzał, dwa ładunki, skaner bez wszczepów (G-2024, G-2025, G-2026)
Worktree /home/user/SpinalTap/.claude/worktrees/cudzy-strzal, gałąź fix/g2024-cudzy-strzal (od main 2de9b8c3, zależności zainstalowane). Najpierw przeczytaj brief-rules.md w tym samym katalogu co ten plik i wpisy w /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs/glitches.md (tylko odczyt).

Zakres: packages/sim (i core, jeśli potrzebny typ). Na glitch osobny commit i test, który pada bez poprawki.
1. **G-2024** (decyzja użytkownika 23.12: „Rozglądają się”). `alertNearbyGangers` w systems/combat-system.ts: gangerzy słyszący strzał, który padł z ręki policji albo wroga innej frakcji (nie gracza i nie sojusznika gracza), wchodzą w ten sam stan szukania, co trafieni przez obcego (`world/look-around.ts`, G-1968). Walczą dopiero, gdy zobaczą wroga. Strzał Seki działa jak dziś. Sprawdź wszystkie wywołania i to, co dzieje się z gangerem, który już walczy albo jest w kryjówce: nie wolno go rozbroić z walki. Test obu stron zasięgu słuchu i wpływu osłabionego słuchu (deszcz).
2. **G-2025**. a) dwa ładunki wybuchające razem i jeden pracownik w obu zasięgach: jedna napaść, obrażenia według dzisiejszej reguły (sprawdź i zapisz jakiej); b) wybuch zużywa kamizelkę tak, jak kula: ta sama funkcja, bez drugiej kopii wzoru. Dotyczy każdej postaci z ubraniem, które osłabia wybuch.
3. **G-2026** (decyzja 23.12). Ume i Nao nie mają wszczepów, więc nie są celem quickhacków na ciało. Regułę opisz danymi (cecha osoby), nie porównaniem imion w systemie skanera. Sprawdź, co skaner pokazuje przy nich (nie pusta karta, nie klucz tekstu), oba języki, i czy zadania ani samouczek nie wymagają zhakowania ich. Inni mieszkańcy bez zmian.

Złoty hash packages/sim/test/determinism.test.ts: zgoda użytkownika jest, gdy zmiana wynika z tych decyzji. Nie zmieniaj go sam: opisz przyczynę i nową wartość w raporcie, zostaw test czerwony; hash wpisze orkiestrator po niezależnym PRZYJĘTE.
Schemat zapisu bez zmian. ADR, jeśli któryś opisuje dotychczasowe zachowanie, popraw zdaniem z odsyłaczem do glitcha. Wpis do changelog.d/ (gracz to zobaczy).

## Kolizje
Równolegle idą: #2057 (engine/renderer/clips, e2e w3-cover), p3a2-dachy (engine/mapcity), gen-cialo (tools). Nie dotykaj tych plików. G-1067 (zapis datku) poza paczką.

## Oddanie
`VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 3500 pnpm gates` przez /home/user/bin/seki-heavy; mutacje w docs/mutacje/; opis PR w pr-g2024.md obok briefu (linia „Naprawia: G-2024, G-2025, G-2026”, na końcu dwie linie stopki PR jak w pr-golem-prognoza.md). Raport do 1500 znaków. Rejestru nie edytujesz, nie pushujesz.
