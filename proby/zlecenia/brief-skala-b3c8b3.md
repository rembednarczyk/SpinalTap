# Brief: ADR-0115 B3c8b3, katalog strumienia, śpiący, GroundField, warstwy ruchu

Rola: lublin-rozrost. Gałąź `feat/mapa-kafle-b3c8b3` od `origin/main` (90a41ed6 lub nowszy, z B3c8b2 #1669). Raport do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c8b3-raport.md`.

## Cel
Wiersz B3c8b3 planu ADR-0115: katalog strumienia zapomina szablony chunka, którego treść wyszła, i liczy go znowu z tymi samymi id; śpiący bez liczenia chunka; `GroundField` per chunk; warstwy ruchu (`TrafficLayers.leave`, pamięci trasy: plany, `bendsOf`, `samplesOf`, `stretchesOf`, `pointsBoxes`); test sesji `tiles-leave-session` łapie sondę `carParks: []` (warunek B3c8a). Mechanizm z b1/b2 (`TileMemo`, `madeOf`, `keptSince`). Gra dalej nie włącza `release`.

## Wejścia
- `docs/adr/0115-sceneria-i-id-per-kafel.md`: wiersze B3c8b1–b3, „Wykonanie (B3c8b1)” i „Wykonanie (B3c8b2)” z „Zostaje”.
- Mapa kodu toru: `docs/tory/lublin-kod.md`.
- Raport weryfikatora b2: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1669-raport.md` (zastrzeżenia 1-2 i znaleziska poboczne).
- Testy wzorcowe: `packages/sim/test/tile-memories.test.ts`, `packages/app/test/tiles-leave-session.test.ts`.

## Warunki
- warunek (B3c8a): `tiles-leave-session` czerwony przy sondzie `carParks: []` (kafel wracający z pustą listą) przed poprawką katalogu, zielony po niej.
- warunek (v1669, zastrzeżenie 1): testy pomostów (`DeckGround.pieces`) i ulic nie odróżniają `madeOf` rozszerzonego od `[c]`, bo wiersze `CONTENT_REACH` w scenach testu już obejmują kafel sąsiada. Dodaj scenę, w której potrzebny kafel nie należy do wiersza `CONTENT_REACH` (np. długa ulica przez kilka kafli albo rejestr z okrojonymi wierszami), tak żeby mutacje M2 (`decks.ts` madeOf `[c]`), M3 (`roads.ts` bez `STREET_CHAINS.reach`) i M4 (`roads.ts` `own` z `[c]`) dawały czerwień. Jeśli to niemożliwe przy dzisiejszych danych, udowodnij to w ADR.
- warunek (v1669, zastrzeżenie 2): `chainsNearReads` (`roads.ts` ok. 137) pomija chunki ulicy bez łańcuchów; dołóż je do `madeOf` albo opisz, czemu nie trzeba.
- drobne (v1669): `lazy.ts` ok. 256 ustawia `s.place = undefined` także na stanach bez `place` (trzeci kształt obiektu); ustaw tylko gdy było.
- przy ponad 25 plikach podziel dalej (b3a, b3b) w pierwszym commicie `docs:` i zrób tylko pierwszą część.
- zmiana w cudzym obszarze (systemy ECS, `systems/`) tylko gdy konieczna, z opisem w raporcie.

## Zasady
- Tylko nowe commity, bez amend i reset. Nie pushujesz. Bez npx (`pnpm exec`). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/b3c8b3-gates --pkgs <pakiety zmiany>`, czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Pomiary jak w b1/b2: sterta w node (start -> wschód nabrzeża, z `release` i bez), `tiles:measure`, `reach:equal origin/main`, `ring:edge`, skan.
- Złoty hash zgłaszasz, nie zmieniasz. Rejestry przez `rej.py` w ostatnim commicie `docs:`, potem `python3 -I tools/rejestry/rej.py index`.
