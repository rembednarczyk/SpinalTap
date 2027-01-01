# Zlecenie: skręty na końcach pasów (G-2288)

Zasady: `S/brief-rules.md` (S = /tmp/claude-0/s/999399459739/scratchpad). Zacznij DOPIERO po scaleniu graffiti (ADR-0143 P3i); baza: aktualny origin/main.
Zgoda użytkownika z 31.12: „dodaj skręty po graffiti”.

**Glitch:** na 53 końcach pasów w środku mapy auto staje i czeka, dopóki Seki patrzy. Opis i pomiar: `S/dostawy-piesi/g2288-opis.txt`, `r82b.txt`, `g2288.jsonl`.

**Zrób**
1. Test, który pada: trasa 82 (Słowikowskiego f+b, koniec (881,35; 631,87)) ma ciąg dalszy w Szkolną (trasa 74).
2. `ontoLanes` w `traffic-merges.ts`: drugi próg dla skrętu (dziś tylko cos >= 0,7). Łuk o promieniu od 4 m, cały na jezdni, zgodny z kierunkiem ruchu pasa docelowego. Objąć wszystkie 41 końców; pozostałe 12 wypisz z przyczyną.
3. Sprawdź znaki i zakazy skrętu z danych OSM, jeśli są, oraz pierwszeństwo: auto skręcające ustępuje jadącym pasem docelowym.
4. `pnpm map:przelicz --od osm:props` przez seki-heavy, `pnpm -s hashes:check`, złote ślady ruchu i policji: tylko lista wartości, wpisuje orkiestrator.

**Sondy:** kolizje na skręcie z autem na pasie docelowym, z przechodniem i z Seki; radiowóz w pościgu i na objeździe; długie auta; trzy ziarna; liczba aut stojących na oczach Seki przed i po.
**Kolizje:** kafle `packages/app/public/map/*.json`; nie razem z inną zmianą mapy. Przegląd kuratora topografii obowiązkowy.

## Dopisane 1.01, 00:25
- Worktree /home/user/SpinalTap/.claude/worktrees/skrety, gałąź fix/skrety-koncow-pasow od origin/main z #2246 (graffiti). Najpierw `pnpm install --offline --frozen-lockfile`. Praca LEKKA: bez przeglądarki; `map:przelicz` i `hashes:check` przez /home/user/bin/seki-heavy z timeout w środku.
- **Drugi, osobny commit, G-2320:** naklejka „MOKRO ALE MIŁO” (wzór vlepki w `tools/graffiti/*.py`) → „MOKRO ALE CIEPŁO”. Atlas i tabela z generatora (`tools/graffiti/README.md`), kafle przeliczone razem z punktem 4. Obejrzyj naklejkę na atlasie. Testy graffiti-map, graffiti-plan, decal-pieces, wall-graffiti i graffiti-uv mają przejść; na zabytkach, terenach kościelnych i za murami nadal 0 malunków.
- **Równolegle, nie ruszaj:** fix/dostawy-postoje (G-2305 do G-2307: `content/{van-line,van-room,van-way,traffic-net}.ts`, miejsca wrogów), #2244 (`world/police-*`, `systems/police-*`), seki-gra (modele postaci), cien2 (`npr/toon-*`). Jeśli `traffic-net.ts` trzeba zmienić, ogranicz się do podłączenia i wypisz linie.
- Test z listą plików albo nowy `*.generated.ts` wymaga wpisu w `tools/test-related/data/readers.json` i `tools/map-przelicz/test/tables.test.ts`.
- Złotych śladów nie wpisujesz: lista, wartości i przyczyna w S/skrety/slady.txt. Mutacje docs/mutacje/skrety-koncow.json z `--auto-linie --base origin/main` (S/mutacje-ci.md).
- **Oddaj:** opis PR S/pr-skrety.md (ok. 1500 znaków, linia „Naprawia: G-2288, G-2320”), changelog.d, raport do 1500 znaków, dla kuratora lista 41 skrętów: skąd, dokąd, promień, źródło w OSM.
