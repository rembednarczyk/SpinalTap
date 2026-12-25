export const meta = { name: 'adr0132-e3f3-fartuch', description: 'Fartuch Moriego na łańcuszkach we wszystkich ruchach: kucanie, siad, gładki rąbek; film i niezależna kontrola', phases: [{ title: 'Budowa' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/gen-fartuch'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'Przeczytaj /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md, zwłaszcza koniec (kolejka, nowy kontener, wspólne zdjęcia): obowiązuje każdego, także oceniających; przebieg przeglądarki najwyżej 6 kadrów, w ocenie najwyżej 12 własnych kadrów na wersję. VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Jedna przeglądarka naraz. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Pomiary i zdjęcia dziel na części po ok. minucie.'
const build = (n, x) => agent(`Wykonaj brief ${S}/brief-0132-e3f3.md w worktree ${W}. ${RES} Przed oddaniem przejdź mutacjami każde miejsce, w którym zmiana jest podpięta, progi z obu stron. Nie kończ, dopóki każda bramka nie da wyniku. ${x}`, { label: `budowa ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const kod = (n, r, x) => agent(`Zweryfikuj niezależnie zmianę z ${W} według ${S}/brief-0132-e3f3.md (worktree tylko do odczytu). Najpierw obejrzyj ruch klatka po klatce na własnym arkuszu, każda wersja pod tym samym kątem: kucanie (płachta szeroka na udzie, bez rozdarcia i szpica), siad, rąbek w chodzie i biegu, przebicia ud i kolan. Potem: liczby z części 2 nie gorsze, teleport, pauza, zwolniony czas, 30 i 60 klatek, przejście na stałą wersję, uczciwość filmu, żadna dzisiejsza postać gry bez zmian w pliku, własne mutacje w obie strony. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kontrola ${n}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
let r = await build(1, 'Załóż worktree i gałąź z briefu ze świeżego origin/main, najpierw pnpm install --offline --frozen-lockfile.'), v = null
const hist = []
for (let n = 1; n <= 2; n++) {
  v = await kod(n, r, n > 1 ? `To druga kontrola. Poprzednie uwagi: ${JSON.stringify(hist[0].v.uwagi)}` : '')
  hist.push({ r, v })
  if (!v || v.przyjete || n === 2) break
  r = await build(n + 1, `Pracuj dalej na tej samej gałęzi nowymi commitami. Popraw uwagi kontroli: ${JSON.stringify(v.uwagi)}`)
}
return { przyjete: !!v?.przyjete, hist }
