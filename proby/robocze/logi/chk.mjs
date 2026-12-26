async function x(){
const meta = { name: 'nogi-na-ziemi', description: 'Paczka nóg: buty na ziemi, zatrzymanie z biegu i trafienia bez przeskoków; niezależna ocena ruchu i kodu', phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/nogi'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = 'Przeczytaj /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md, zwłaszcza koniec (kolejka, nowy kontener, wspólne zdjęcia): obowiązuje każdego, także oceniających; przebieg przeglądarki najwyżej 6 kadrów, w ocenie najwyżej 12 własnych kadrów na wersję. VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Usuń swój dist po zdjęciach.'
let r = null, k = null, o = null
const hist = []
for (let i = 1; i <= 3 && !(k && k.przyjete && o && o.przyjete); i++) {
  r = await agent(`Wykonaj brief ${S}/brief-nogi.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku.${i > 1 ? ` Praca już istnieje; popraw ją według kontroli. Ruch: ${JSON.stringify(o)}. Kod: ${JSON.stringify(k)}.` : ''}`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  ;[o, k] = await parallel([
    () => agent(`Oceń niezależnie nogi i stopy po paczce z briefu ${S}/brief-nogi.md w ${W} (tylko odczyt). Zrób własny arkusz przed (commit, od którego odeszła gałąź) i po, z 3 m i z boku na wysokości butów: chód, chód w kucki, palenie, telefon, rozmowa, klęk z karabinem, pałka, chwyt, pobudka; osiem postaci obsady i Seki. Zatrzymanie z biegu, ruszenie do sprintu, cios, drugie trafienie za niską osłoną i wejście rannego za osłonę obejrzyj jako paski kolejnych klatek przy 60 kl./s. Pytania: czy but stoi na ziemi, czy stopa się nie ślizga, czy nic nie przeskakuje, czy poza i cios są naturalne, czy ręce są takie same jak przed zmianą. Przyjmij tylko, gdy nic z tego nie razi z 3 m. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `ruch ${i}`, phase: 'Kontrola', schema: V }),
    () => agent(`Zweryfikuj niezależnie paczkę nóg w ${W} (tylko odczyt; brief ${S}/brief-nogi.md), z osobnym werdyktem dla każdego glitcha w uwagach. Własny pomiar na wierzchołkach butów, lewa i prawa noga osobno, 30 i 60 kl./s, równo, na schodach i na pochyłości; własne mutacje w obie strony; koszt pozowania na klatkę; czas i zasięg ciosów w symulacji, wysokość oczu, broń, FPP, cutsceny, drabina; głębokość rąk w ciele taka sama jak przed zmianą. Gdy jedyną uwagą blokującą jest brak testu, podaj sprawdzoną poprawkę. Bramek nie powtarzaj. ${RES} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kod ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' }),
  ])
  hist.push({ o, k })
}
return { r, hist }
}
