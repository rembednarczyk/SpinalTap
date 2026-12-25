export const meta = { name: 'rece-w-ciele', description: 'Paczka rąk: torba w dłoni, ogłuszenie, skok, rany, siad, sprint, przebranie; niezależna ocena ruchu i kodu', phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/rece'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Usuń swój dist po zdjęciach.'
let r = null, k = null, o = null
const hist = []
for (let i = 1; i <= 3 && !(k && k.przyjete && o && o.przyjete); i++) {
  r = await agent(`Wykonaj brief ${S}/brief-rece2.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku.${i > 1 ? ` Praca już istnieje; popraw ją według kontroli. Ruch: ${JSON.stringify(o)}. Kod: ${JSON.stringify(k)}.` : ''}`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  ;[o, k] = await parallel([
    () => agent(`Oceń niezależnie ręce i niesione rzeczy po paczce z briefu ${S}/brief-rece2.md w ${W} (tylko odczyt). Zrób własny arkusz przed (origin/main po #2080 albo fix/g2011-dlonie) i po, z 3 m, przód, bok i tył: torba i skrzynia w staniu i chodzie, ogłuszenie, skok, ranny, kucanie, krok w bok, siad, palenie, telefon do chodu, sprint z przodu, Seki w kurtkach ze sklepu; osiem postaci obsady tam, gdzie poza ich dotyczy. Pytania: czy torba wisi z dłoni i omija nogi, czy dłoń albo przedramię wchodzi w ciało lub ubranie, czy poza jest naturalna, czy nic nie przeskakuje, czy ręce w staniu, chodzie i biegu wiszą swobodnie przy ciele, a nie jak u zapaśnika (G-2104, uwaga użytkownika; zmierz odstęp i kąt, osobno każda ręka). Przyjmij tylko, gdy nic z tego nie razi z 3 m. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `ruch ${i}`, phase: 'Kontrola', schema: V }),
    () => agent(`Zweryfikuj niezależnie paczkę rąk w ${W} (tylko odczyt; brief ${S}/brief-rece2.md), z osobnym werdyktem dla każdego glitcha w uwagach. Własny pomiar na wierzchołkach we wszystkich plikach postaci, obie ręce osobno, własne mutacje w obie strony, tabela znaków z pkt 2 porównana z kodem, koszt pozowania na klatkę, przeliczenie kąta po przebraniu i po wczytaniu gry, broń, FPP, parasol, cutsceny, drabina, odstęp i kąt rąk z punktu 0 briefu (G-2104) we wszystkich plikach, brak zmian w symulacji i w błędach G-2070 do G-2083. Gdy jedyną uwagą blokującą jest brak testu, podaj sprawdzoną poprawkę. Bramek nie powtarzaj. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kod ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' }),
  ])
  hist.push({ o, k })
}
return { r, hist }
