async function x(){
const meta = {
  name: "kontrola-flory-2",
  description: "Druga kontrola PR 2238: pnie bez szczelin, krzewy i żywopłoty lżejsze z daleka",
  phases: [{ title: "Kontrola" }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
phase('Kontrola')
const k = await agent(`Zweryfikuj niezależnie PR #2238 repozytorium rembednarczyk/SpinalTap (ADR-0143 P3g, część pierwsza: generator flory). S = ${S}.
Zasady: przeczytaj S/brief-rules.md i docs/agenci-kroki/bramki.md. Worktree zmiany: /home/user/SpinalTap/.claude/worktrees/drzewa (gałąź feat/adr0143-drzewa, HEAD e6ec86df4; tylko czytaj, niczego w nim nie zmieniaj). Jeśli musisz mutować kod, zrób własny worktree w S i po sobie go usuń (pełna ścieżka). Baza: origin/main.
Opis PR: S/pr-flora.md. Decyzja w ADR-0143, sekcja „P3g, część pierwsza”. Zmiana działa tylko w pełnym wyglądzie (?look=full) i nie na jakości low, poza trzema drzewami przy klinice.
To druga kontrola. Pierwsza (na bbec797c1) nie przyjęła zmiany; jej sondy i wyniki leżą w S/v-flora-*.txt. Resztę uznała za dobrą, nie powtarzaj jej. Poprawki to commity c4be27dbc i e6ec86df4 (git diff bbec797c1..HEAD). Sprawdź:
1. Pnie i konary (tree-grown.ts wood): jedna siatka na gałąź, bez prześwitów na zgięciach na wysokości 0,4-2,1 m we wszystkich 15 drzewach i w krzewach, bez skręceń i przewężeń, trójkąty na zewnątrz. Miejsca, gdzie konar wyrasta z pnia.
2. Poziomy szczegółów (detail-tiles.ts, prop-block.ts): krzewy i żywopłoty z generatora w kaflach, z daleka coarseShrub i coarseHedge, opadłe liście tylko w kaflach w pełni. Czy sumy z opisu PR się zgadzają (sonda S/licz-flora.test.ts), czy bez look=full i na low siatki są takie same jak na main, czy obiekt nie znika ani nie rysuje się podwójnie, czy skok wyglądu na 110 m jest mały (wysokość, szerokość, kolor), jaka jest pamięć i czas pieczenia bloku po dodaniu drugiego poziomu.
3. Nowy krzew (domeOf, grownShrub): stoi na ziemi, nie wystaje poza rozmiar dawnego, nie widać przez niego.
4. Testy: tree-grown, plants-grown, litter-wiring. Własne mutacje tam, gdzie autor ich nie zrobił (autor sprawdził: drawnGround w map-city.ts i w prop-block.ts, OFF_GROUND, LIFT, rdzeń żywopłotu, trójkąt pnia). Czy test pnia dopuszcza tylko jedną zagiętą gałązkę klonu.
Zdjęcia z gry po poprawkach pojawią się w S/drzewa-gen/zdj6/{przed,po} (log S/drzewa-gen/zdj6.log, ok. 20 min); obejrzyj je, jeśli będą gotowe, inaczej wpisz do niesprawdzonych. Nie uruchamiaj własnej gry w przeglądarce. Wynik CI czytaj z GitHuba, bramek nie powtarzaj. Najwyżej jeden proces testów naraz, bo na maszynie trwają dwie ciężkie prace. Niczego nie wypychaj, nie edytuj rejestru.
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
