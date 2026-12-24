export const meta = { name: 'odchudzanie-etapy-3-4', description: 'Odchudzanie miasta: drony, auta, meble i strumień kafli bez zmiany wyglądu, niezależna kontrola każdego etapu', phases: [{ title: 'Etap 4' }, { title: 'Etap 3' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Usuń swój dist po zdjęciach.'
const out = {}
for (const [n, w] of [[4, 'odch-drony'], [3, 'odch-kafle']]) {
  let k = null, r = null
  const hist = []
  for (let i = 1; i <= 3 && !(k && k.przyjete); i++) {
    r = await agent(`Wykonaj tylko etap ${n} z briefu ${S}/brief-odch-34.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku.${k ? ` Praca już istnieje; popraw ją według kontroli: ${JSON.stringify(k)}` : ''}`, { label: `etap ${n}, praca ${i}`, phase: `Etap ${n}`, agentType: 'feature-builder' })
    k = await agent(`Zweryfikuj niezależnie etap ${n} z /home/user/SpinalTap/.claude/worktrees/${w} (tylko odczyt; brief ${S}/brief-odch-34.md, plan docs/plany/odchudzanie-miasta.md). Szukaj powodów, by nie przyjąć: nieaktualna lista kafli, zatrzymane wczytywanie, dron albo auto w starym miejscu, brak rysowania przy krawędzi kadru. Własne mutacje w obie strony i własny pomiar zysku. Bramek nie powtarzaj. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `etap ${n}, kontrola ${i}`, phase: `Etap ${n}`, schema: V, agentType: 'change-verifier' })
    hist.push(k)
  }
  out[n] = { r, hist }
}
return out
