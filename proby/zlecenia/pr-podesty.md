## Poziome podesty schodów zamkowych i postać na wierzchu stopni (G-849, G-2276)

**Dla gracza**
- Schody zamkowe mają poziome podesty, a wysokość jest na stopniach z OSM (12, 40 i 13). Górny podest jest poziomy od ostatniego stopnia i po 3 m łagodnie dochodzi do terenu.
- Na długich schodach, głównie na Starym Mieście i Podzamczu, między stopniami są podesty i Seki nie zapada się już w stopnie. Liczba stopni ta sama.

**Jak**
- Komórka gruntu może mieć drobniejsze wysokości (`TerrainGrid.fine`). Mają je 122 komórki pod schodami zamkowymi (0,625 m); reszta kafla bit w bit jak dotąd (test).
- Trawa, ścieżki i plac są tam cięte na tej samej siatce co teren.
- G-2276: gdy bieg stanąłby wyżej niż 0,45 m nad gruntem, wchodzą podesty.

**Dowód**
- `pnpm dowod` pada bez zmiany, przechodzi z nią. Ślady ruchu i policji oraz hash determinizmu bez zmian.
- Teren kafla ma 17 756 trójkątów zamiast 14 096.

**Do decyzji: jeden czerwony test**
`ground-cut.test.ts`, `podzamcze-1-0`: `12 06dee386` → `12 78c9e018`. Cięć tyle samo; trójkąty różnią się tylko w komórkach schodów, tuż obok same normalne.

**Nie sprawdzono**
Koszt klatki, noc i `?look=full,elewacje` po ostatniej zmianie (samo `?look=full` obejrzane).

**Znane**
Na zboczu poprzecznym wyższy bok biegu wchodzi w ziemię, tak jak na biegach, których ta zmiana nie rusza. Osobne zgłoszenie.
