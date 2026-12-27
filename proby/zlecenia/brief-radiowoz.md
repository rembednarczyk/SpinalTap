# Paczka glitchy: radiowóz na wezwaniu a przeszkody na pasie (G-1805, G-1802, G-1803)
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/radiowoz, gałąź fix/radiowoz-przeszkody z origin/main 3dc2928d0. Pełne wpisy: docs/glitches.md (grep po numerze). Wcześniejsze raporty G-1799 przepadły z kontenerem: czytaj opis #…/commity (`git log --grep G-1799`), ADR-0116 i testy `police-round-parked`, `police-gap`, `police-side-room`. Praca LEKKA: tylko symulacja, bez przeglądarki, jeden proces vitest naraz.

Kod: `packages/sim/src/world/police-driver.ts` (`gapAhead`, `passedBy`, `wayRoundFree`, `roundCar`, `goRound`), przeszkody z `obstacles()` (pole `pass`), `systems/police-stages.ts`, `systems/police-call-system.ts`; wzorzec w grze: ruch uliczny omija wrak w `traffic-wrecks.ts`.

Kolejność (od przyczyny):
- **G-1805 (S4):** `gapAhead` dla auta odejmuje `o.w` zamiast połowy rozciągłości wzdłuż drogi, więc radiowóz staje do 14,75 m przed autem. Sprawdź w kodzie, czy `l` jest połową czy całością długości i czy `extentOn` nie jest już właściwą miarą (auto w poprzek pasa). Docelowo odstęp przed stojącym autem taki jak przed innymi przeszkodami (`STOP_GAP`), niezależnie od jego obrotu.
- **G-1802 (S3):** wrak ruchu i porzucone auto (bez kierowcy) na pasie to postój ok. 82 s, potem przejazd duchem. Radiowóz omija je tą samą regułą co zaparkowany radiowóz (G-1799): z lewej, tylko gdy droga wolna. Auto, które tylko czeka w ruchu (światła, korek), NIE jest do omijania. Auto w poprzek całej jezdni nadal zatrzymuje. Auto, którym jedzie albo z którego właśnie wysiadła Seki w pościgu: opisz, co się dzieje dziś (blokada, pit), i nie zmieniaj zachowania pościgu poziomu 3.
- **G-1803 (S3):** ok. 2 zderzenia na przejazd przez Grafa z ruchem, do 3,7 kJ, oraz wzajemne czekanie 64 s przy wyjeździe z Turystycznej. Najpierw sonda: przejazdy na wezwanie przez Grafa z ruchem, co najmniej 8 ziaren, liczba i energia zderzeń, najdłuższy postój, czas dojazdu; przed i po G-1805/G-1802. Dopiero z niej przyczyna. Jeśli po dwóch pierwszych poprawkach zderzeń nie ma albo przyczyna leży w dużej przebudowie, napisz to z liczbami i zostaw G-1803 otwarty; częściowa poprawka z dowodem jest w porządku.

## Dowód i warunki
1. Osobny commit na glitch, najpierw test, który pada. Testy z obu stron (omija, gdy wolno; nie omija, gdy nie wolno: nadjeżdżające auto, chodnik, budynek, korek na światłach). Mutacje w docs/mutacje/radiowoz-przeszkody.json, `--ci` (S/mutacje-ci.md).
2. Tabela przed/po z sondy: czas dojazdu, najdłuższy postój, zderzenia i ich energia, przejazdy duchem. Czas dojazdu nie może się wydłużyć średnio o więcej niż 3%.
3. Złote pliki: `police-unit-golden` może się zmienić, jeśli wynika to wprost z tej poprawki; aktualizujesz go ręcznie (`vitest -u` na końcu polecenia), w osobnym commicie z przyczyną i opisem, które sceny się zmieniły. `determinism` i `traffic-golden` mają zostać bez zmian; gdyby musiały się zmienić, opisz dlaczego i zmień w osobnym commicie.
4. Bramki: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, raz, na końcu. Do tego wszystkie `packages/sim/test/police-*.test.ts` i `traffic-*` (bramki biorą tylko 40 najbliższych plików), także przez seki-heavy.
5. Plik police-driver.ts ma 401 linii przy limicie 500: jeśli rośnie, wydziel omijanie do osobnego pliku.
6. Opis PR: S/pr-radiowoz.md, bez nagłówka z tytułem, pierwszy wiersz „Naprawia: …” (tylko to, co naprawione), stopka jak w S/pr-rece2.md; plik w changelog.d.

## Kolizje
Otwarte PR-y #2115 (car-boarding, takedown, melee) i #2116 (car-seat, render-sync) nie dotykają kierowcy policji. Rejestru nie edytujesz; znaleziska poboczne w raporcie. Maszyna ma mało wolnej pamięci: nie puszczaj równolegle typecheck i testów.
