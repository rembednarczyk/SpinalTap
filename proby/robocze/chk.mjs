async function x(){
const meta = {
  name: "kontrola-flory",
  description: "Kontrola PR 2238: drzewa, krzewy, żywopłoty i opadłe liście z generatora flory",
  phases: [{ title: "Kontrola" }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
phase('Kontrola')
const k = await agent(`Zweryfikuj niezależnie PR #2238 repozytorium rembednarczyk/SpinalTap (ADR-0143 P3g, część pierwsza: generator flory). S = ${S}.
Zasady: przeczytaj S/brief-rules.md i docs/agenci-kroki/bramki.md. Worktree zmiany: /home/user/SpinalTap/.claude/worktrees/drzewa (gałąź feat/adr0143-drzewa, HEAD bbec797c1; tylko czytaj, niczego w nim nie zmieniaj). Jeśli musisz mutować kod, zrób własny worktree w S i po sobie go usuń (pełna ścieżka). Baza: origin/main.
Opis PR: S/pr-flora.md. Decyzja w ADR-0143, sekcja „P3g, część pierwsza”. Zmiana działa tylko w pełnym wyglądzie (?look=full) i nie na jakości low, poza trzema drzewami przy klinice.
Sprawdź szczególnie:
1. Koszt: trójkąty i wierzchołki drzew blisko i od 110 m wobec main, w najgęstszym miejscu (968,5; 637,5) i przy klinice; krzewy, żywopłoty, opadłe liście; budżety w tools/perf-budgets.json; czas budowy siatek (pierwszy raz) i pamięć.
2. Czy bez look=full obraz i siatki są identyczne z main, a na low zmieniają się tylko trzy drzewa przy klinice.
3. Zgodność z symulacją: korony i pnie nie wychodzą poza wymiary, według których importer i sim sadzą drzewa (TREE_TOP, TREE_CROWN, TREE_GIRTH); opadłe liście leżą na gruncie, nie wiszą na skarpach, schodach i nie leżą pod dachem ani na jezdni w dziwny sposób; żywopłot trzyma grubość bryły.
4. Światło i tusz: normalne liści, dwustronność (liść widziany od spodu), cienie, migotanie nakładających się liści na ziemi (z-fighting) i na rdzeniu krzewu.
5. Zmienione testy (clinic-trees, tree-grown, plants-grown, leaf-forms): czy nie osłabiają sprawdzeń, które były na main. Kilka własnych mutacji.
6. Licencja i ślady: do repozytorium nie trafiły modele, kod ani tekstury strony freetreegenerator.com, tylko liczby z własnych eksportów; wpis w credits.
Zdjęcia z gry: S/drzewa-gen/zdj4/{przed,po} (przed poprawką środka krzewu), nowsze krzewy będą w S/drzewa-gen/zdj5. Nie uruchamiaj własnej gry w przeglądarce, jeśli zdjęcia wystarczą. Wynik CI czytaj z GitHuba, bramek nie powtarzaj. Najwyżej dwa procesy testów naraz. Nie wypychaj niczego, nie edytuj rejestru.
Oddaj: przyjete, uwagi (najważniejsze pierwsze, z miejscem w kodzie i liczbą), poprawki_tekstu, sprawdzone, niesprawdzone.`, {
  label: 'kontrola flory', phase: 'Kontrola', agentType: 'change-verifier',
  schema: { type: 'object', properties: {
    przyjete: { type: 'boolean' },
    uwagi: { type: 'array', items: { type: 'string' } },
    poprawki_tekstu: { type: 'array', items: { type: 'object', properties: { plik: { type: 'string' }, jest: { type: 'string' }, ma_byc: { type: 'string' } }, required: ['plik', 'jest', 'ma_byc'] } },
    sprawdzone: { type: 'string' }, niesprawdzone: { type: 'string' },
  }, required: ['przyjete', 'uwagi', 'sprawdzone', 'niesprawdzone'] },
})
return k
}
