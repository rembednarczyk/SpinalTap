export const meta = { name: 'stopy-na-ziemi', description: 'Paczka G-2057…G-2065: buty na podłodze, przejścia bez skoków, naprawa i niezależna kontrola', phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/stopy'
const V = { type: 'object', required: ['przyjete', 'werdykty', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, werdykty: { type: 'object', additionalProperties: { type: 'string' } }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID.'
let r = null, v = null
const hist = []
for (let i = 1; i <= 3; i++) {
  r = await agent(`Wykonaj brief z pliku ${S}/brief-stopy.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku. ${v ? 'Praca już istnieje; popraw uwagi kontroli (dane): ' + JSON.stringify(v) : ''}`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  v = await agent(`Zweryfikuj niezależnie paczkę stóp z ${W} (brief ${S}/brief-stopy.md; worktree tylko do odczytu, próby na własnej kopii). Werdykt osobno dla każdego ID. Własna sonda na siatce butów całej obsady we wszystkich klipach postoju i broniach, w chodzie i biegu, w kucaniu, osłonie, powaleniu i wstawaniu, na schodach i pochyłości; najniższy punkt, ślizganie stopy w podporze i największy skok stawu, main wobec gałęzi. Zrób i obejrzyj własne zbliżenia butów. Szukaj nowych wad: zadarte palce, przełamana kostka, kolana wstecz, drżenie przy przejściu, buty na obcasie. Zmierz sam koszt pozowania. Własne mutacje w obie strony. Bramek nie powtarzaj. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kontrola ${i}`, phase: 'Kontrola', agentType: 'change-verifier', schema: V })
  hist.push(v)
  if (v && v.przyjete) break
}
return { r, hist }
