async function x(){
const meta = {
  name: "kontrola-dalekich-koron-2",
  description: "Druga kontrola dalekich drzew: korony w jednym kawałku na pniu i testy, które tego pilnują",
  phases: [{ title: "Kontrola" }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
phase('Kontrola')
const k = await agent(`Druga, wąska kontrola zmiany w rembednarczyk/SpinalTap (ADR-0143 P3g-2: gładkie i dalekie drzewa). S = ${S}.
Zasady: S/brief-rules.md. Worktree: /home/user/SpinalTap/.claude/worktrees/gladkie (gałąź feat/adr0143-gladkie-drzewa; tylko czytaj). Mutacje tylko we własnym worktree w S, usuń go po sobie pełną ścieżką.
Pierwsza kontrola przyjęła wszystko oprócz dwóch rzeczy: (1) korony farGrownTree rozpadały się na kawałki i nie dotykały pnia (jej rendery i skrypty: S/v4-gladkie), (2) test zakresów kafla nie pilnował, co jest rysowane. Do tego mniejsze: brak testu wartości FAR_REACH, światła kart i pnia. Poprawka: commit 7722b2007 (tylko ona jest do sprawdzenia).
Sprawdź: 1. te same rendery i pomiary co poprzednio dla 15 drzew z 12 kierunków: czy coś jeszcze wisi, czy rozmiar gatunku, liczba trójkątów i kierunek trójkątów są jak wcześniej, czy drzewo z daleka nadal przypomina to od 110 m. 2. Nowe testy: najwyżej 5 mutacji (autor ma swoje w S/mut-gladkie.py, wszystkie padają). 3. Teksty: ADR-0143, S/pr-gladkie.md.
Jeden proces testów naraz. Niczego nie wypychaj, nie edytuj rejestru. Odrzuć tylko za błąd widoczny w grze albo test, który nie pilnuje tego, co obiecuje. Limit ok. 15 minut.`, {
  label: 'kontrola dalekich koron', phase: 'Kontrola', agentType: 'change-verifier',
  schema: { type: 'object', properties: {
    przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } },
    poprawki_tekstu: { type: 'array', items: { type: 'object', properties: { plik: { type: 'string' }, jest: { type: 'string' }, ma_byc: { type: 'string' } }, required: ['plik', 'jest', 'ma_byc'] } },
    sprawdzone: { type: 'string' }, niesprawdzone: { type: 'string' },
  }, required: ['przyjete', 'uwagi', 'sprawdzone', 'niesprawdzone'] },
})
return k
}
