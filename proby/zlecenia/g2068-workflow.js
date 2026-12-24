export const meta = { name: 'g2068-trop-seki', description: 'G-2068 i G-2069: wróg idzie dalej za tropem Seki mimo cudzego strzału, bez dryfu po rozglądaniu; naprawa i niezależna kontrola', phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/trop-seki'
const V = { type: 'object', required: ['przyjete', 'werdykty', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, werdykty: { type: 'object', additionalProperties: { type: 'string' } }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID.'
let r = null, v = null
const hist = []
for (let i = 1; i <= 3; i++) {
  r = await agent(`Wykonaj brief z pliku ${S}/brief-g2068.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku. ${v ? 'Praca już istnieje; popraw uwagi kontroli (dane): ' + JSON.stringify(v) : ''}`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  v = await agent(`Zweryfikuj niezależnie paczkę z ${W} (brief ${S}/brief-g2068.md; worktree tylko do odczytu, próby na własnej kopii). Werdykt osobno dla G-2068 i G-2069. Własna sonda: wróg w drodze do tropu z czterech stron, obcy strzał jeden i seria, trafienie od obcego, trzy frakcje, trop bez dojścia; czy zachowanie z #2063 (zwrócony do Seki alarmuje jak bez strzału, tyłem nie wykrywa) zostało. Własne mutacje w obie strony, determinism.test.ts. Bramek nie powtarzaj. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kontrola ${i}`, phase: 'Kontrola', agentType: 'change-verifier', schema: V })
  hist.push(v)
  if (v && v.przyjete) break
}
return { r, hist }
