async function x(){
const meta = {
  name: 'swiatlo-trzy-testy',
  description: 'Światło na ścianach: trzy brakujące testy z drugiej kontroli i krótka kontrola tylko ich',
  phases: [{ title: 'Testy' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/swiatlo'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = args.uwagi
for (let i = 1; i <= 2; i++) {
  const r = await agent(`Domykasz porcję P1d-2a (światło neonów na ścianach) w Seki Senshi. Pracujesz tylko w ${W} (gałąź feat/adr0143-p1d2-swiatlo-sciany, bez pusha). Zasady: ${S}/brief-rules.md. Obraz jest przyjęty i zachowanie kodu poprawne: nie zmieniaj wyglądu ani kodu gry, chyba że nowy test pokaże prawdziwy błąd. Uwagi niezależnej kontroli:\n- ${uwagi.join('\n- ')}\n\nZrób: test na każdą uwagę „BLOKUJE” (pada po mutacji opisanej w uwadze, sprawdź to), z uwag „Nie blokuje” te testy, które są krótkie, i uczciwą listę „Bez testu” w ${S}/pr-p1d-2a.md (także spód siatki po skoku). Dopisz mutacje do listy w docs/mutacje i puść na GitHubie tylko nowe (${S}/mutacje-ci.md). Potem raz pnpm gates według ${S}/brief-rules.md. Testy mają trzymać się limitów czasu z CI. Nie kończ tury z czekaniem na wynik. Raport do 1500 znaków po polsku.`, { label: `testy ${i}`, phase: 'Testy' })
  const v = await agent(`Niezależnie sprawdzasz domknięcie zmiany w Seki Senshi. Worktree autora ${W} (tylko odczyt; próby we własnym worktree w ${S}, usuń go po pracy). Zakres jest wąski: tylko te uwagi i nowe testy, bez szukania nowych luk w pokryciu poza nimi:\n- ${uwagi.join('\n- ')}\nRaport autora (twierdzenia do sprawdzenia):\n${r}\n\nPowtórz mutacje opisane w uwagach „BLOKUJE” i sprawdź, że teraz padają; sprawdź diffem, że kod gry i obraz się nie zmieniły od ee1ce92a5 (a jeśli tak, to czy słusznie), że bramki są zielone na ostatnim commicie i że opis PR ma prawdziwą listę „Bez testu”. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez uwag blokujących.`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? uwagi
}
return { przyjete: false, hist }
}
