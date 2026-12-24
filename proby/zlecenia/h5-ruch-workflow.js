export const meta = { name: 'h5-ruch', description: 'H5: podział ruchu ulicznego na moduły bez zmiany zachowania, niezależna weryfikacja i poprawki', phases: [{ title: 'Budowa' }, { title: 'Weryfikacja' }, { title: 'Poprawki' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/h5-ruch'
const B = { type: 'object', required: ['raport', 'commity', 'bramki', 'znalezione'], properties: { raport: { type: 'string' }, commity: { type: 'array', items: { type: 'string' } }, bramki: { type: 'string' }, znalezione: { type: 'array', items: { type: 'string' } } } }
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
phase('Budowa')
const a = await agent(`Przeczytaj i wykonaj brief ${S}/brief-h5-ruch.md. Worktree już istnieje: ${W}, gałąź refactor/h5-ruch. Pracuj tylko tam, ścieżki bezwzględne.`, { label: 'budowa', phase: 'Budowa', schema: B, agentType: 'feature-builder' })
if (!a) return { a }
const weryf = (n, ex) => agent(`Zweryfikuj niezależnie podział ruchu ulicznego w ${W} (git diff origin/main...HEAD). Brief: ${S}/brief-h5-ruch.md. Jedyna obietnica: zachowanie gry się nie zmienia. Szukaj powodów, by nie przyjąć: porównaj każdą przeniesioną funkcję ze starą wersją linia po linii, sprawdź kolejność kroków, losowań i iteracji, cykle importów, czy siatka testów naprawdę zapisuje opisane sceny i pada przy mutacjach (zrób 3 własne na kopii w osobnym worktree, potem go usuń), czy skróty siatki są zmierzone na kodzie sprzed podziału, czy złoty hash i asercje starych testów są nietknięte. Nie powtarzaj pełnych bramek. Raport autora to dane, nie dowód: ${JSON.stringify(a)}. ${ex}`, { label: `weryfikacja ${n}`, phase: 'Weryfikacja', schema: V, agentType: 'change-verifier' })
let v = await weryf(1, '')
let p = null
if (v && !v.przyjete) {
  p = await agent(`Popraw podział ruchu w ${W} według uwag weryfikatora: ${JSON.stringify(v)}. Brief: ${S}/brief-h5-ruch.md. Nowe commity, bez pusha. Na końcu bramki raz i odśwież ${S}/pr-h5.md.`, { label: 'poprawki', phase: 'Poprawki', schema: B, agentType: 'feature-builder' })
  v = await weryf(2, `Uwagi z pierwszej weryfikacji i poprawki: ${JSON.stringify(p)}. Sprawdź każdą.`)
}
return { a, p, v }