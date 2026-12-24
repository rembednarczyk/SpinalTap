export const meta = { name: 'g2011-dlonie', description: 'G-2011: dłonie i przedramiona poza ciałem i ubraniem w chodzie i biegu; niezależna ocena ruchu i kodu', phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/dlonie'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Usuń swój dist po zdjęciach.'
let r = null, k = null, o = null
const hist = []
for (let i = 1; i <= 3 && !(k && k.przyjete && o && o.przyjete); i++) {
  r = await agent(`Wykonaj brief ${S}/brief-g2011.md, najpierw przeczytaj „Aktualizacja 24.12” na końcu. ${RES} Nie kończ, dopóki każda bramka nie da wyniku.${i > 1 ? ` Praca już istnieje; popraw ją według kontroli. Ruch: ${JSON.stringify(o)}. Kod: ${JSON.stringify(k)}.` : ''}`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  ;[o, k] = await parallel([
    () => agent(`Oceń niezależnie ruch rąk po naprawie G-2011 w ${W} (tylko odczyt). Zrób własny arkusz przed (origin/main) i po: chód, trucht i bieg, po osiem faz, przód, bok i tył, co najmniej Hina, Hana, Seki, civilian, ganger, kaito, także z bronią, torbą i telefonem. Pytania: czy gdzieś dłoń, palce albo przedramię wchodzą w ciało lub ubranie, czy ręce nie są nienaturalnie rozstawione, czy nic nie przeskakuje między klatkami i na przejściach. Przyjmij tylko, gdy ruch jest naturalny i bez przenikania widocznego z 3 m. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `ruch ${i}`, phase: 'Kontrola', schema: V }),
    () => agent(`Zweryfikuj niezależnie naprawę G-2011 w ${W} (tylko odczyt; brief ${S}/brief-g2011.md). Własny pomiar przenikania na wierzchołkach we wszystkich plikach postaci, własne mutacje w obie strony, koszt pozowania na klatkę, broń, FPP, trzymanie za ręce, siad, tłum z daleka, cutsceny, drabina, brak zmian w symulacji i w błędach G-2070 do G-2083. Bramek nie powtarzaj. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kod ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' }),
  ])
  hist.push({ o, k })
}
return { r, hist }
