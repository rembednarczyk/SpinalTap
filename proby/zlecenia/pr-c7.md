## ADR-0115 commit 7: id bytów ze slotów kafli

Wzorzec: Hi/Lo (Fowler, PoEAA). „Hi” wyliczamy ze współrzędnych kafla, a nie pobieramy z bazy. Różnice od wzorca opisuje ADR-0115, sekcja „Wykonanie (commit 7)”.

### Co zmienia
- **Schemat id:** byty chunków z kafla mają id `TILE_ENTITY_BASE + slot × 20 000 + lokalny`.
  - Lokalne 0–15 999 to treść. W każdym chunku idą po kolei bryły, postacie, ulica, pokoje, urządzenia i metro.
  - Od 16 000 jest tłum: blok 100 id na chunk.
  - Kafel jest wpisany w nowym polu `ChunkDef.tile`.
- **Chunki bez kafla** (podłoga, W-3, Trasa Podziemna) zostają przy dawnych schematach. Złoty hash podłogi się nie zmienia.
- **Przepełnienie kafla** odcina nadmiar deterministycznie i zgłasza jeden błąd w konsoli na kafel.
- **Sprawdzenia „id < `SCENERY_ID_BASE`”** zastępuje `isSceneryViewId`. Testy, które filtrowały byty po progach id, korzystają teraz z katalogu `fixtures/id-parts.ts`.
- **#1345:** figura spoza wszystkich chunków jest odrzucana przez `turn("off every chunk")` i nie przerywa już importu. Błąd `ownerOf` zostaje tylko dla słupków i drzwi.
- **God object:** `WorldStreamer.actorKeys` nazywa się teraz `entityIds` (z `residentId`), żeby nie przekroczyć limitu członów klasy.
- **Widoczne dla gracza:** imiona mieszkańców w skanerze zmieniają się jednorazowo, bo skaner wylicza je z id. Jest wpis w `changelog.d`.

### Dowody
- **Nowe testy:** 9, wszystkie padają bez zmiany.
  - `tile-entity-ids` (6): dodanie kafla nie zmienia id ani skrótów innych kafli; test pojemności.
  - `tile-ids-save` (2): zapisy z main wczytują się do tego samego `snapshot()`, a `SAVE_SCHEMA_VERSION` się nie zmienia.
  - `props-figures` (1).
- **Determinizm:** `hashes:check` czysty, złoty hash bez zmian. Skróty E1b bez zmian; `WORLD_CHUNKS` różni się tylko polem `tile`.
- **Przebieg Lublina:** w sześciu sondach `stateHash` jest identyczny przed i po.
- **Skan glitchy:** baza gałęzi 4802 → 4802. Migawka `npr-perf` bez zmian.
- **`bench:ab`, 8 par:**
  - import sim +0,3%;
  - import sesji z `setup` −0,3%;
  - heap +0,3 MB.
- **Zajętość kafli:** najbardziej zajęty kafel `3_1` ma 1871 z 16 000 id.

### Zostaje na commity 8–9
- `StreamCatalog` per chunk.
- `patrol-world` i `drone-world` per chunk.
- `PASSERBY_ID_BASE`.
- Auta per kafel.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
