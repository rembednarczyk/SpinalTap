## Schody miasta: jaśniejsze stopnie i zakryte boki (G-850, G-847)

**Dla gracza**
- Schody w całym mieście są z tego samego jasnego granitu co plac. Krawędzie stopni zostają czytelne w dzień, nocą i w `?look=full`.
- Z boku biegu nie widać już przerwy między stopniem a ziemią. To sam rysunek, bez nowych kolizji. Tam, gdzie szeroki bieg składa się z pasów o lekko przesuniętych stopniach, na styku widać teraz małe ciemne ścianki zamiast szczelin.

**Dowód**
- `pnpm dowod` dla obu glitchy: test pada bez zmiany, przechodzi z nią. Nowa kontrola skanu `steps-albedo-drift` ma bazę 0.
- Mutacje: zostają dwie równoważne (dzielenie przez 1 oraz punkt odniesienia, który nie zmienia strony ścianki).
- Kontrast stopnicy i podstopnia na zdjęciach: dzień 0,40 → 0,32, noc 0,38 → 0,33, noc z `full` 0,20 → 0,18.
- Jasność biegu wobec placu nocą, widok z dołu: 0,37 → 0,56, z `full` 1,37 → 1,48. Z `full` bieg był jaśniejszy od placu już przed zmianą.
- Boki to 7112 trójkątów w całym mieście, razem z biegami zawieszonymi na wiaduktach; liczba siatek w teście złotym się nie zmienia (5).

**Złoty skrót**
`map-ground-golden`: vertices 4381 → 4485, cut 6428 → 6636, hash 31374391 → 56e1fec4. Kontrola potwierdziła, że liczby zmieniają tylko boki, a resztę skrótu barwa stopni.

**Poza tym PR**
Poziome podesty schodów zamkowych (G-849) są na gałęzi `fix/schody-podesty`. Zmieniają złote ślady ruchu i policji, więc czekają na decyzję.

**e2e**
Lokalnie `npr-perf.spec.ts`: 13 z 14, wszystkie migawki pasują bez zmian. Test parkingu P-2 Alchemii przerwała awaria karty przeglądarki (`Target crashed`); puszczony osobno przeszedł. Koszt klatki przed i po oraz reszta e2e niesprawdzone.
