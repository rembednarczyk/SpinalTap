## Poziome podesty schodów zamkowych i postać na wierzchu stopni (G-849, G-2276)

**Dla gracza**
- Schody zamkowe mają poziome podesty, a cała wysokość jest na stopniach z OSM (12, 40 i 13).
- Na długich schodach Starego Miasta i Podzamcza Seki nie idzie już w środku stopni: między stopniami są podesty, liczba stopni ta sama.

**Jak**
- Komórka siatki gruntu może mieć drobniejsze wysokości (`TerrainGrid.fine`). Mają je tylko 122 komórki pod schodami zamkowymi; reszta kafla jest bit w bit jak dotąd (test).
- Trawa, ścieżki i plac są w tych komórkach cięte na tej samej drobnej siatce co teren, więc goła ziemia przez nie nie przebija (próbki całego kafla: 0 miejsc).
- G-2276: grunt z NMT był dobry, źle leżał bieg. Gdy stanąłby wyżej niż 0,45 m nad gruntem, wchodzą podesty.

**Dowód**
- `pnpm dowod` osobno dla obu glitchy: pada bez zmiany, przechodzi z nią.
- Złote ślady ruchu i policji bez zmian. Z bazy `steps-riser-norm` schodzi 7 wpisów.
- Nowa kontrola skanu `steps-over-ground`: w bazie 2 biegi bez liczby stopni w OSM (ok. 0,6 i 0,5 m).
- Zdjęcia przed i po: przebieg 52659573677.

**Do decyzji: jeden czerwony test**
`ground-cut.test.ts`, `podzamcze-1-0`: `12 06dee386` → `12 326cd7b0`. Cięć jest tyle samo. Trójkąty różnią się tylko w komórkach schodów, a tuż obok nich zmieniły się same normalne.

**Znane**
Na zboczu poprzecznym bieg stoi na osi pasa, więc jego wyższy bok wchodzi w ziemię (przy dwóch najgorszych z poprawionych ponad 1/3 powierzchni stopni). Tak samo leżą biegi, których ta zmiana nie rusza. Osobne zgłoszenie.
