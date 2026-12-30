## Schody miasta: jasne stopnie i zakryte boki (G-850, G-847)

**Dla gracza**
- Schody w całym mieście są z jasnego granitu, jak plac obok. Krawędzie stopni zostają czytelne w dzień, nocą i w `?look=full`, a nocą schody nie świecą mocniej niż plac.
- Z boku biegu nie widać już przerwy między stopniem a ziemią. To sam rysunek, bez nowych kolizji.

**Dowód**
- Nowa kontrola skanu `steps-albedo-drift` (baza 0) i testy boków w `steps-norm.test.ts`.
- Kontrast stopnicy i podstopnia na zdjęciach: w dzień 0,40 → 0,32, nocą 0,38 → 0,33.
- Boki to 6918 trójkątów w całym mieście.

**Do decyzji: złoty skrót**
`map-ground-golden` zmienia się przez barwę i boki schodów. Wartości nie wpisałem; proponowane są w raporcie.

**Poza tym PR**
Poziome podesty schodów zamkowych (G-849) są gotowe na gałęzi `fix/schody-podesty`, ale zmieniają złote ślady ruchu i policji, więc czekają na decyzję.

Koszt klatki i pełne e2e niesprawdzone.
