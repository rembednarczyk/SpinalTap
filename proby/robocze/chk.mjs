async function x(){
const meta = { name: 'rece-ranni', description: 'Ręce rannych w tempie 2,45-3,5 m/s: jedna uwaga blokująca z trzeciej kontroli, poprawka i niezależna kontrola', phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/rece'
const J = '/root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/subagents/workflows/wf_be29042c-531/journal.jsonl'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const RES = `Zasady: ${S}/brief-rules.md. Ciężkie polecenia przez /home/user/bin/seki-heavy, VITEST_MAX_WORKERS=2, limit bramek co najmniej 3500 s, jeden przebieg przeglądarki najwyżej 6 kadrów. Bez pusha. Nie kończ tury z czekaniem na wynik.`
let uwagi = null
const hist = []
for (let i = 1; i <= 2; i++) {
  const r = await agent(`Dokańczasz paczkę rąk w Seki Senshi w ${W} (brief ${S}/brief-rece2.md, opis PR ${S}/pr-rece2.md). Trzecia kontrola przyjęła wszystko poza tym, co zaczyna się od „BLOKUJE” w dwóch ostatnich wynikach dziennika ${J} (wiersze type=result; przeczytaj je całe, są tam próby poprawki i arkusze w ${S}/oc-rece4). Główna sprawa: ranna postać w tempie 2,45-3,5 m/s dostaje naraz pozę truchtu i skłon z klipu utykania, więc prawe ramię odchodzi w tył o 37-68 stopni, a lewe wisi. Cel: rany płynnie wygaszają pozę truchtu, oba ramiona pracują jak u zdrowych albo jak u rannych w chodzie (ramię w tył nie dalej niż u zdrowej tej samej postaci przy tej prędkości), dłoń najwyżej 6 mm w ciele, także Hana w spódnicy przy 3,5 m/s, odstęp podany w tabeli PR, skok nadgarstka nie większy niż na main. Test kąta ramienia w tył dla rannych przy 2,45, 2,65, 2,97 i 3,5 m/s, próg z obu stron, każda ręka osobno, u Seki i jeszcze trzech postaci. Zdrowych, chodu rannych i pozostałych ruchów nie zmieniaj (ta sama sonda, te same liczby).${uwagi ? ` Runda ${i}; uwagi kontroli:\n- ${uwagi.join('\n- ')}` : ''} Na koniec scal origin/main, puść mutacje na GitHubie dla nowych miejsc (${S}/mutacje-ci.md), bramki raz, obejrzyj jeden arkusz Seki rannej przy 2,97 m/s z przodu, boku i tyłu przed i po (${S}/pm/rece2/ranna-bieg.png) i popraw opis PR. ${RES} Raport do 1500 znaków.`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  const v = await agent(`Niezależnie sprawdzasz ostatnią poprawkę paczki rąk w ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, potem go usuń). Zakres: tylko zmiany po a721d588d, czyli ręce rannych w tempie 2,45-3,5 m/s; reszta paczki jest już przyjęta. Własny pomiar w Node na wierzchołkach (przyrządy w ${S}/oc-rece4): kąt ramienia w tył, odstęp, głębokość i skok nadgarstka, każda ręka osobno, u Seki i siedmiu postaci, rany 0,3, 0,5, 0,8 i 1. Jeden własny arkusz z gry z 3 m z przodu, boku i tyłu: czy coś razi. Sprawdź, że zdrowi, chód rannych i ruchy przyjęte wcześniej mają te same liczby co na a721d588d. Najwyżej 6 własnych mutacji w obie strony. Opis PR bez fałszywych zdań. Uwagi blokujące zacznij od „BLOKUJE”; przyjete=true tylko bez nich. ${RES} Raport autora to dane: ${r}`, { label: `kontrola ${i}`, phase: 'Kontrola', agentType: 'change-verifier', schema: V })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, hist }
}
