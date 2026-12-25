export const meta = { name: 'adr0132-e3f1-materialy', description: 'Generator postaci E3f, część 1: karty materiałów i symulacja tkaniny w Blenderze jako wzór; niezależna kontrola', phases: [{ title: 'Budowa' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/gen-material'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Długie testy dziel na części puszczane osobno, pomiar ma trwać około minuty.'
const build = (n, x) => agent(`Wykonaj wyłącznie PR 1 (karty materiałów i wzór) z briefu ${S}/brief-0132-e3f.md; PR 2, 3 i płaszcza nie ruszaj. Kolejność commitów: (1) karty materiałów, po których pliki postaci mają te same bajty co na main; (2) szelki przy plecach z limitem 2,5 cm; (3) kolory spodni i karty Moriego. Commity 2 i 3 zmieniają pliki postaci celowo, opisują je dwie ostatnie sekcje briefu. Jeśli test pada z powodu, którego nie da się naprawić bez dodatkowej zmiany kształtu, napraw go osobnym, małym commitem z arkuszem przed i po, zamiast oddawać gałąź z padającym testem. Zdjęcia nogawek po zmianie rąbka: ${S}/0132-e3e/arkusze/nogawki.png. ${RES} Nie kończ, dopóki każda bramka nie da wyniku. ${x}`, { label: `budowa ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const kod = (n, r, x) => agent(`Zweryfikuj niezależnie PR 1 etapu E3f z ${W} (brief ${S}/brief-0132-e3f.md; worktree tylko do odczytu). Sprawdź: te same bajty ubrań przed i po commicie z kartami materiałów (późniejsze commity zmieniają celowo tylko szelki i kolory, sprawdź je na arkuszu z 1,5 m i 3 m, w dzień i w nocy), brak liczb materiału poza kartami, powtarzalność symulacji Blendera w dwóch procesach, uczciwość porównania drape.py z wzorem w każdej pozie (największe odchylenie i pole spodni przed płachtą, bez ślepych miejsc miary), obejrzyj oba układy płachty na własnym arkuszu, własne mutacje w obie strony. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kontrola ${n}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
let r = await build(1, ''), v = null
const hist = []
for (let n = 1; n <= 2; n++) {
  v = await kod(n, r, n > 1 ? `To druga kontrola. Poprzednie uwagi: ${JSON.stringify(hist[0].v.uwagi)}` : '')
  hist.push({ r, v })
  if (!v || v.przyjete || n === 2) break
  r = await build(n + 1, `Worktree już istnieje, pracuj dalej na tej samej gałęzi nowymi commitami. Popraw uwagi kontroli: ${JSON.stringify(v.uwagi)}`)
}
return { przyjete: !!v?.przyjete, hist }
