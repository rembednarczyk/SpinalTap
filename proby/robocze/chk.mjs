async function x(){
const meta = { name: 'adr0143-p3b2-domkniecie', description: 'Nadbudowy, domknięcie: całe lampy i szczyt oranżerii, zgodne lampy galerii; krótka niezależna kontrola', phases: [{ title: 'Poprawki' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/glebia'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = `Przeczytaj ${S}/brief-rules.md, zwłaszcza koniec (kolejka, wspólne zdjęcia). Przebieg przeglądarki najwyżej 6 kadrów. VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku (seki-heavy timeout 900 polecenie), limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Maszyna jest wspólna z trzema innymi pracami.`
const build = (n, x) => agent(`Wykonaj sekcję „Domknięcie po rundzie 4” z końca pliku ${S}/brief-0143-p3b2.md w worktree ${W} (reszta briefu to zasady i to, czego nie wolno zepsuć). ${RES} Zostaw dist w ${S}/pm/p3b2/dist-r5, poprzedni to ${S}/pm/p3b2/dist-r4. Obejrzyj każdy kadr arkusza, zanim oddasz pracę. Nie kończ, dopóki każda bramka nie da wyniku. ${x}`, { label: `poprawki ${n}`, phase: 'Poprawki', agentType: 'feature-builder' })
const kontrola = (n, r, x) => agent(`Sprawdź niezależnie samo domknięcie P3b-2 w ${W} (tylko odczyt): commity po ef982ba0d, sekcja „Domknięcie po rundzie 4” w ${S}/brief-0143-p3b2.md, uwagi w ${S}/p3b2-r4-ocena.json. Reszta etapu jest już sprawdzona, nie powtarzaj jej. Zrób najwyżej 12 własnych kadrów z ${S}/pm/p3b2/dist-r5 (przyrządy: ${S}/pm/zdj.mjs i ${S}/pm/lib.mjs; wzór ${S}/wizja/shots/pelna-moc-dachy.png): lampy oranżerii z ulicy, z 9 m i z 12 m, szczyt, galeria r1156579 z oka 374,12,-92, klinika dniem i nocą, wodociąg; oceń na obrazie, nie na liczbach autora. W kodzie: lampy jednej sali zgodne między szybami we wszystkich dziewięciu domach, limit 8500 trójkątów, 0 różnych pikseli bez parametru, własne mutacje nowych progów w obie strony. przyjete = true tylko wtedy, gdy punkty 1-4 widać zrobione na obrazie i nic się nie pogorszyło. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kontrola ${n}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
let r = await build(1, '')
let k = await kontrola(1, r, '')
if (!k || !k.przyjete) {
  r = await build(2, `Praca już istnieje; popraw tylko to, co wskazała kontrola: ${JSON.stringify(k)}.`)
  k = await kontrola(2, r, `To druga kontrola, poprzednie uwagi: ${JSON.stringify(k)}.`)
}
return { r, k }
}
