export const meta = { name: 'adr0136-e23', description: 'Auta potrącają Seki, etapy 2 i 3: kontrakty i przeniesienia bez zmiany zachowania; jedna niezależna kontrola', phases: [{ title: 'Praca' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha, nowe commity, bez amend. Bez przeglądarki. Procesy zatrzymuj tylko po własnym PID.'
const praca = (x) => agent(`Wykonaj brief ${S}/brief-0136-e23.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku. Raport do 1500 znaków. ${x}`, { label: 'praca', phase: 'Praca', agentType: 'feature-builder' })
const kontrola = (r, x) => agent(`Zweryfikuj niezależnie etapy 2 i 3 ADR-0136 (brief ${S}/brief-0136-e23.md, worktree /home/user/SpinalTap/.claude/worktrees/potracenia tylko do odczytu). Szukaj zmiany zachowania ukrytej w przeniesieniu: kolejność wywołań, pamięć statystyk (jedna instancja, unieważnianie), importy w cyklu, stan modułu, zdarzenia i powody bez odbiorcy, zmienione testy lub hashe. Porównaj ciała funkcji własnym skryptem i zrób kilka własnych mutacji w przeniesionych miejscach. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: 'kontrola', phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
let r = await praca(''), v = await kontrola(r, '')
const hist = [v]
if (!v || !v.przyjete) { r = await praca(`Praca już istnieje. Kontrola: ${JSON.stringify(v)}. Popraw nowymi commitami.`); v = await kontrola(r, `Poprzednie uwagi: ${JSON.stringify(v)}.`); hist.push(v) }
return { r, hist }
