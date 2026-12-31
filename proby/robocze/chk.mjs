async function x(){
const meta = {
  name: "kontrola-dalekich-drzew",
  description: "Kontrola: końce żywopłotów, gładkie drzewa zamienione na drzewa z generatora i nowe korony z daleka",
  phases: [{ title: "Kontrola" }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
phase('Kontrola')
const k = await agent(`Zweryfikuj niezależnie zmianę w repozytorium rembednarczyk/SpinalTap (ADR-0143 P3g-2, punkt trzeci: gładkie i dalekie drzewa). S = ${S}.
Zasady: przeczytaj S/brief-rules.md i docs/agenci-kroki/bramki.md. Worktree zmiany: /home/user/SpinalTap/.claude/worktrees/gladkie (gałąź feat/adr0143-gladkie-drzewa; tylko czytaj). Jeśli musisz mutować kod, zrób własny worktree w S i po sobie go usuń (pełna ścieżka). Baza porównania: origin/feat/adr0143-drzewa albo, po scaleniu PR #2238, origin/main.
Opis: S/pr-gladkie.md. Zmiana działa tylko w pełnym wyglądzie (?look=full) i nie na jakości low. Pliki: packages/engine/src/renderer/mapcity/{tree-grown,tree-plan,prop-green,prop-batch,prop-block,detail-tiles}.ts.
Sprawdź:
1. Zakresy indeksów trzech poziomów kafla (TileLayout.tiles, TileLod): czy każdy element kafla jest na każdym poziomie narysowany dokładnie raz, także w kaflu bez drzew, z samymi drzewami i z trzema drzewami przy klinice; próg 110 i 170 m z zapasem; pierwszy obraz po upieczeniu bloku.
2. Bez pełnego wyglądu i na low: te same modele i zakresy co na bazie.
3. farGrownTree: rozmiar gatunku (G-422), trójkąty odwrócone na zewnątrz, brak wiszących kawałków, limit trójkątów; dalekie bloki (buildFar) rysują to samo drzewo; pamięć i czas pieczenia bloku wobec bazy.
4. Czy testy pilnują tego, co obiecują: kilka własnych mutacji (najwyżej 8).
5. Zdjęcia: S/drzewa-gen/zdj8/{przed,po} (log S/drzewa-gen/zdj8.log). Czy drzewa z daleka wyglądają lepiej niż przed zmianą, czy coś się rozpadło w dzień i w nocy.
6. Teksty: ADR-0143, wpis w changelog.d, opis PR.
7. Osobno, na początku i najkrócej: poprawka PR #2238 w commicie 7e3dbd829 (gałąź feat/adr0143-drzewa, jest też w tej gałęzi). Poprzednia kontrola odrzuciła PR, bo wolny koniec żywopłotu był gołym rdzeniem (S/v3-flora-koniec.png). Sprawdź geometrię końca, nowe testy końców i pędów (mutacje autora: S/mut-flora4.py, wszystkie padają) i złącza odcinków: czy większe liście końca nie wystają przez sąsiedni odcinek na bokach i na górze. Zdjęcia końca: S/drzewa-gen/zdj9/{przed,po} (log S/drzewa-gen/zdj9.log, gotowe ok. 18:35). Werdykt dla #2238 podaj w polu flora_przyjeta, dla reszty w polu przyjete.
Najwyżej jeden proces testów naraz. Niczego nie wypychaj, nie edytuj rejestru. Odrzuć tylko za błąd widoczny w grze albo za test, który nie pilnuje tego, co obiecuje.
Oddaj: przyjete, flora_przyjeta, uwagi (najważniejsze pierwsze, z miejscem w kodzie i liczbą), poprawki_tekstu, sprawdzone, niesprawdzone.`, {
  label: 'kontrola dalekich drzew', phase: 'Kontrola', agentType: 'change-verifier',
  schema: { type: 'object', properties: {
    przyjete: { type: 'boolean' }, flora_przyjeta: { type: 'boolean' },
    uwagi: { type: 'array', items: { type: 'string' } },
    poprawki_tekstu: { type: 'array', items: { type: 'object', properties: { plik: { type: 'string' }, jest: { type: 'string' }, ma_byc: { type: 'string' } }, required: ['plik', 'jest', 'ma_byc'] } },
    sprawdzone: { type: 'string' }, niesprawdzone: { type: 'string' },
  }, required: ['przyjete', 'flora_przyjeta', 'uwagi', 'sprawdzone', 'niesprawdzone'] },
})
return k
}
