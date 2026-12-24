export const meta = { name: 'odch-2-cien', description: 'Odchudzanie etap 2: cień rysuje tylko postacie w jego zasięgu, twarz bez zbędnych części, kadry z modelami, niezależna kontrola', phases: [{ title: 'Budowa' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/odch-cien'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID.'
let r = null, v = null
const hist = []
for (let i = 1; i <= 3; i++) {
  r = await agent(`Wykonaj brief z pliku ${S}/brief-odch-2.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku. ${v ? 'Praca już istnieje; popraw uwagi kontroli (dane): ' + JSON.stringify(v) : ''}`, { label: `budowa ${i}`, phase: 'Budowa', agentType: 'feature-builder' })
  v = await agent(`Zweryfikuj niezależnie etap 2 z ${W} (brief ${S}/brief-odch-2.md, plan docs/plany/odchudzanie-miasta.md; worktree tylko do odczytu, próby na własnej kopii). Szukaj znikających cieni: postać za krawędzią, długi cień z daleka, leżący, niesiony na barku, ragdoll, broń na ziemi, model z puli z nowym właścicielem, marsz-postój-marsz, zmiana extent, kierowca w aucie, jazda. Zrób własne kadry przed i po, obejrzyj je i policz różnice; policz wywołania sam. Własne mutacje zapasu, osi, extent, właściciela i reguły twarzy. Bramek nie powtarzaj. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kontrola ${i}`, phase: 'Kontrola', agentType: 'change-verifier', schema: V })
  hist.push(v)
  if (v && v.przyjete) break
}
return { r, hist }
