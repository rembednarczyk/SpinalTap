export const meta = { name: 'koszt-miasta', description: 'Pomiar na telefonie: ile kosztuje miasto i nowy wygląd, jeden adres, z niezależną weryfikacją', phases: [{ title: 'Budowa' }, { title: 'Weryfikacja' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/koszt-miasta'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy.'
const build = (n, x) => agent(`Przeczytaj i wykonaj brief z pliku ${S}/brief-koszt-miasta.md. ${x} ${RES} Zwróć raport do 1500 znaków: commity, adres do otwarcia na telefonie, ile trwa przebieg, przykładowy wiersz wyniku, wynik bramek, otwarte sprawy.`, { label: `budowa ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const check = (n, r, x) => agent(`Zweryfikuj niezależnie próbę z ${W} (brief: ${S}/brief-koszt-miasta.md). Szukaj powodów, by nie przyjąć: czy każdy wariant naprawdę wyłącza to, co mówi jego nazwa (wywołania, przebiegi, zrzut), i czy następny wraca do bazy; czy pomiar nie liczy klatek z przełączania; czy skok ekranu 60 albo 120 Hz nie ukrywa różnic i czy wiersz wyniku to ujawnia; gra bez parametru bez zmian; panel w poziomie na 806 × 271; kopiowanie bez schowka. ${RES} Bramek nie powtarzaj. ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `weryfikacja ${n}`, phase: 'Weryfikacja', schema: V, agentType: 'change-verifier' })
let r = await build(1, '')
let v = await check(1, r, '')
if (v && !v.przyjete) { r = await build(2, `Praca już istnieje w ${W}; popraw ją według weryfikacji: ${JSON.stringify(v)}.`); v = await check(2, r, `Poprzednia weryfikacja: ${JSON.stringify(v)}.`) }
return { r, v }
