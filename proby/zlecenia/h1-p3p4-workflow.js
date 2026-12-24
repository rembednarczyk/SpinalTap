export const meta = { name: 'h1-p3p4', description: 'Wczytywanie gry: poświata pościgu i spóźnione odczyty (4 glitche), niezależna weryfikacja i poprawki', phases: [{ title: 'Naprawa' }, { title: 'Weryfikacja' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/h1-p3p4'
const V = { type: 'object', required: ['przyjete', 'glitche', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, glitche: { type: 'array', items: { type: 'object', required: ['id', 'przyjety', 'powod'], properties: { id: { type: 'string' }, przyjety: { type: 'boolean' }, powod: { type: 'string' } } } }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy.'
const fix = (n, x) => agent(`Przeczytaj i wykonaj brief z pliku ${S}/brief-h1-p3p4.md. ${x} ${RES} Zwróć raport do 1500 znaków: commity, dowód na każdy glitch, wynik bramek, otwarte sprawy.`, { label: `naprawa ${n}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
const ver = (n, r, x) => agent(`Zweryfikuj niezależnie paczkę z ${W} (brief: ${S}/brief-h1-p3p4.md), osobny werdykt na każdy glitch. Szukaj powodów, by nie przyjąć: test pada bez poprawki i przechodzi z nią, własne mutacje, inne drogi do tego samego błędu (import zapisu, szybki zapis, śmierć, metro, podwójne kliknięcie), poświata, która nie gaśnie po końcu pościgu. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `weryfikacja ${n}`, phase: 'Weryfikacja', schema: V, agentType: 'change-verifier' })
let r = await fix(1, '')
let v = await ver(1, r, '')
if (v && !v.przyjete) { r = await fix(2, `Praca już istnieje w ${W}; popraw ją według weryfikacji: ${JSON.stringify(v)}.`); v = await ver(2, r, `Poprzednia weryfikacja: ${JSON.stringify(v)}.`) }
return { r, v }
