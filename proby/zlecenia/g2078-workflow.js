export const meta = { name: 'g2078-wzrok', description: 'G-2078 i G-2079: wróg na tropie trzyma wzrok na Seki, po szukaniu wraca do swojego kierunku; naprawa i niezależna kontrola', phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/wzrok'
const V = { type: 'object', required: ['przyjete', 'werdykty', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, werdykty: { type: 'object', additionalProperties: { type: 'string' } }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID.'
let r = null, v = null
const hist = []
for (let i = 1; i <= 3; i++) {
  r = await agent(`Wykonaj brief z pliku ${S}/brief-g2078.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku. ${v ? 'Praca już istnieje; popraw uwagi kontroli (dane): ' + JSON.stringify(v) : ''}`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  v = await agent(`Zweryfikuj niezależnie paczkę z ${W} (brief ${S}/brief-g2078.md; worktree tylko do odczytu, próby na własnej kopii). Werdykt osobno dla G-2078 i G-2079. Własna sonda: cztery frakcje, wróg w drodze do tropu i w trakcie rozglądania, Seki stoi, kuca, idzie i przecina drogę z 6, 10 i 14 m, dzień i noc; o ile skraca się czas do alarmu i czy skradanie nadal jest możliwe; powrót do przerwanego tropu; zachowanie z #2063 i #2068 bez zmian; przyjazny wróg i giveLead w połowie wahania. Własne mutacje w obie strony, determinism.test.ts. Bramek nie powtarzaj. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kontrola ${i}`, phase: 'Kontrola', agentType: 'change-verifier', schema: V })
  hist.push(v)
  if (v && v.przyjete) break
}
return { r, hist }
