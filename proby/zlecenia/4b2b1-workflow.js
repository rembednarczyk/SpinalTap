export const meta = { name: 'adr0125-4b2b1', description: 'Nowe animacje ciosów przeciwników i reakcje po ogłuszeniu, niezależna weryfikacja i poprawki', phases: [{ title: 'Budowa' }, { title: 'Weryfikacja' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/klipy-4b2b1'
const V = { type: 'object', required: ['przyjete', 'oceny', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, oceny: { type: 'object', additionalProperties: { type: 'number' } }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = `Worktree ${W} od świeżego origin/main, obie zmiany (4b2b1, potem 4b2c) jako osobne serie commitów na jednej gałęzi feat/adr0125-4b2b1-klipy i jeden PR z opisem ${S}/pr-0125-4b2b1.md. Wypieczone tabele klipów commituj od razu, bo źródła są tylko w tym kontenerze. VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy.`
const build = (n, x) => agent(`Przeczytaj i wykonaj brief z pliku ${S}/brief-0125-4b2b1.md. ${RES} ${x} Zwróć raport do 1500 znaków: commity, arkusze klatek (ścieżki), rozmiar tabel, wynik bramek, otwarte sprawy.`, { label: `budowa ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const check = (n, r, x) => agent(`Zweryfikuj niezależnie zmianę z ${W} (brief: ${S}/brief-0125-4b2b1.md, ADR-0125 „Test przyjęcia”). Zrób własny arkusz klatek ciosów z przodu i z boku (ganger, kaito, civilian; z bronią i bez) i obejrzyj go: czytelność ciosu, dłonie, stopy, przenikanie, powrót do postawy, zgodność chwili trafienia z obrażeniami; oceń każdy punkt 1-10, próg 7. Kod: testy padają bez zmiany, własne mutacje, zapis i złote hashe bez zmian. ${RES} Bramek nie powtarzaj. ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `weryfikacja ${n}`, phase: 'Weryfikacja', schema: V, agentType: 'change-verifier' })
let r = await build(1, '')
let v = await check(1, r, '')
if (v && !v.przyjete) { r = await build(2, `Praca już istnieje; popraw ją według weryfikacji: ${JSON.stringify(v)}.`); v = await check(2, r, `Poprzednia weryfikacja: ${JSON.stringify(v)}.`) }
return { r, v }
