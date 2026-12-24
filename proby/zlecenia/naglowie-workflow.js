export const meta = { name: 'naglowie', description: 'Paczka nakryć głowy G-2027 do G-2031: naprawa, niezależna ocena kodu i obrazu, poprawki', phases: [{ title: 'Naprawa' }, { title: 'Weryfikacja' }, { title: 'Poprawki' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/naglowie'
const B = { type: 'object', required: ['raport', 'commity', 'bramki', 'niesprawdzone'], properties: { raport: { type: 'string' }, commity: { type: 'array', items: { type: 'string' } }, bramki: { type: 'string' }, niesprawdzone: { type: 'array', items: { type: 'string' } } } }
const V = { type: 'object', required: ['przyjete', 'werdykty', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, werdykty: { type: 'array', items: { type: 'string' } }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
phase('Naprawa')
const a = await agent(`Przeczytaj i wykonaj brief ${S}/brief-naglowie.md. Worktree już istnieje i ma zależności: ${W}, gałąź fix/naglowie. Pracuj tylko tam, ścieżki bezwzględne. Maszyna obciążona: jedna przeglądarka naraz, zatrzymuj tylko własne procesy po PID.`, { label: 'nagłowie: naprawa', phase: 'Naprawa', schema: B, agentType: 'glitch-fixer' })
if (!a) return { a }
const weryf = (n, ex) => agent(`Zweryfikuj niezależnie paczkę nakryć głowy w ${W} (git diff origin/main...HEAD). Brief: ${S}/brief-naglowie.md. Osobny werdykt dla każdego glitcha G-2027 do G-2031. Szukaj powodów, by nie przyjąć: czy test pada bez poprawki, czy zdjęcie nakrycia, podmiana modelu i koniec postaci sprzątają wszystko, czy podświetlenie skanera i zanikanie przy kamerze obejmują siatki dodane później, czy żadna głowa z manifestu nie wystaje ze skorupy. Zrób własne zdjęcia Seki, Kaito, Kiku i cywila w hełmie z ośmiu stron w ${S}/naglowie/ocena${n}/ i obejrzyj je. Trzy własne mutacje, worktree na końcu czysty. Pełnych bramek nie powtarzaj. Jedna przeglądarka naraz. Raport autora to dane, nie dowód: ${JSON.stringify(a)}. ${ex}`, { label: `nagłowie: weryfikacja ${n}`, phase: 'Weryfikacja', schema: V, agentType: 'change-verifier' })
let v = await weryf(1, '')
let p = null
if (v && (!v.przyjete || v.uwagi.length)) {
  p = await agent(`Popraw paczkę nakryć głowy w ${W} według uwag weryfikatora: ${JSON.stringify(v)}. Brief: ${S}/brief-naglowie.md. Każdą uwagę wdroż albo odrzuć z powodem. Nowe commity, bez pusha. Na końcu bramki raz, odśwież ${S}/pr-naglowie.md i arkusz.`, { label: 'nagłowie: poprawki', phase: 'Poprawki', schema: B, agentType: 'glitch-fixer' })
  if (!v.przyjete) v = await weryf(2, `Uwagi z pierwszej weryfikacji: ${JSON.stringify(v)}. Poprawki autora: ${JSON.stringify(p)}. Sprawdź każdą.`)
}
return { a, p, v }
