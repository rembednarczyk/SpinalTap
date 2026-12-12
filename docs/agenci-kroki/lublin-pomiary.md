# Krok: `pnpm lublin:pomiary`, pomiary kroku Lublina jedną komendą (ADR-0122 P1)

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). Czytasz ją, gdy zmiana dotyka mapy Lublina, kafli, strumienia albo treści chunków (kroki ADR-0115 i podobne).

## Kiedy wołać
- Autor: raz, po ostatnim commicie zmiany, przed raportem: `/home/user/bin/seki-heavy pnpm lublin:pomiary --ref origin/main --out <scratchpad>/<zadanie>-pomiary`. W raporcie podajesz katalog i wklejasz tabelę z `pomiary.txt`, bez przepisywania liczb.
- Weryfikator: czyta `pomiary.txt` i `pomiary.json` autora. Puszcza narzędzie sam tylko wtedy, gdy wątpi w wynik (inny HEAD, podejrzana liczba). Pojedyncza miara: `--only heap`, `--only reach,ring` itd.
- Nie piszesz własnej sondy sterty, równości, pierścienia ani skanu. Własna sonda tylko dla hipotezy, której narzędzie nie obejmuje.

## Co robi
Po kolei: `reach:equal <ref>`, `ring:edge <ref>`, `tiles:measure --ref <ref>`, sterta w node (gra nad kaflami startu, 30 kroków na starcie i 30 na wschodzie nabrzeża (2800; 400), bez `release` i z nim, `--runs` przebiegów na drzewo, domyślnie 2, każdy w osobnym procesie, drzewa na przemian, mediana) i skan (test skanu na HEAD, potem `scan:diff <ref> report`). Miara, która padła, nie przerywa reszty. Ok. 8 min (482 s przy load 32 → 10), z trzema worktree refu.

## Co czytać z wyniku (`<out>/pomiary.txt`)
- `reach:equal`: „równe co do bitu” albo liczba różnic i pierwsza z nich; pełna lista w `reach-equal.json`.
- `ring:edge braki`: braki refu i HEAD (oczekiwane 0) oraz czy pierścień kafli się zmienia.
- `kafle <punkt>`, `duchy <punkt>`: kafle treści i ruchu z bajtami, dociągnięte, po krokach; wynik „równe” albo „różne”. Te liczby są dokładne.
- `sterta bez/z release MB`: mediana i przebiegi refu i HEAD, różnica w MB, kafle po drodze. Tło: przebiegi jednego drzewa różnią się o 0,1 MB, a dwa drzewa z tą samą grą o 0,7–0,8 MB (12.12, HEAD to main z samym narzędziem), więc różnica poniżej ok. 1 MB nic nie mówi.
- `skan (suma kluczy)`: sumy, nowe i ubyłe klucze.
- Czasy są pod ostrzeżeniem: jeden przebieg na dzielonej maszynie, szum. Do porównania czasu służy `pnpm bench:ab`.
- `flagi`: różnice gry, braki, duchy, sesja, która padła, nowe klucze skanu (kod 1). Zamierzoną różnicę wyjaśniasz w raporcie. `BŁĄD` w wierszu to miara, która nie ruszyła (kod 2, log w `<out>`).
