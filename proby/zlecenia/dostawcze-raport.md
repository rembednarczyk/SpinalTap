G-2224 gotowe do PR. Czerwony jest tylko złoty ślad, do wpisania przez orkiestratora.
Gałąź fix/dostawcze-bryly, HEAD 3963c669e, worktree /home/user/SpinalTap/.claude/worktrees/dostawcze (czysty, bez pusha). S = /tmp/claude-0/s/999399459739/scratchpad.

**Zrobione**
- Linie dostaw zapisuje `osm:props` w `van-lines.generated.ts`. Czytają ją testy i narzędzia, gra nie.
- `trafficLanes()`: 1,8–2,0 s procesora, na main 1,7–1,9. `traffic-order`: 6,8 s, pod obciążeniem 18,0 s (limit 20), na main podobnie.
- `van-table.test.ts` porównuje tabelę z kodem co do bitu.
- `van-lines.test.ts` padał pod obciążeniem na limicie 10 s, teraz czyta tylko kafle przy trasach dostaw.

**Dowód**
- `pnpm dowod`: 41 trafień bez zmiany, 0 z nią (S/dostawcze-dowod3).
- Mutacje tabeli i podłączenia: 18 z oczekiwanym wynikiem, w tym 2 bez skutku, opisane. Starszych nie powtarzałem.

**Bramki**
- Zielone: typecheck, lint, code-health na HEAD; depcheck, build i hashes:check na 2e57b4a80 (potem testy, lista mutacji i komentarz).
- `map:przelicz` od `osm:props`: same 0, pliki bez zmian.
- `test:related` na 2e57b4a80: 5 czerwonych plików. Po poprawkach 4 przechodzą (`furniture-overlap` i `select` padły na limicie czasu), zostaje złoty ślad. Całości nie powtarzałem; ostatni bieg testów ruchu i tabeli: 465 przechodzi, 1 pada.

**Złoty ślad** (`traffic-golden`, „she on Alchemia's ramp, then the end of the deptak's ring”): 336 → 328 came/went, `12c9b8f9cf6c db0973b402cc` → `d7948a7ad49b c86cbbc03116`. Różnią się tylko dostawy.

**Nie sprawdzono:** e2e, rozstawienia zależne od godziny.
**Dla kuratora:** Archidiakońska ma ok. 0,27 m zapasu na stronę. Czy dostawa tam wjeżdża?
**Main** ma nowe commity, scala się bez konfliktu. Opis PR: S/pr-dostawcze.md (1486 znaków).