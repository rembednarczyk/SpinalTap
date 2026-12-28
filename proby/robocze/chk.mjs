async function x(){
const meta = { name: 'e3d-koniec', description: 'Ruch ciała dorosłych postaci: ostatnie bramki i niezależna kontrola kodu', phases: [{ title: 'Domknięcie' }, { title: 'Kontrola' }] }
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/tkanki'
const RES = `Najpierw przeczytaj ${S}/brief-rules.md i ${S}/brief-0132-e3d.md; pierwszeństwo ma ostatni dopisek. VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku. Bez pusha gałęzi. Procesy zatrzymuj tylko po własnym PID. Nie kończ tury z czekaniem na wynik.`
const KOD = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const domknij = (x) => agent(`Dokończ etap E3d (mały ruch tkanek dorosłych ciał z generatora) w Seki Senshi, worktree ${W}, gałąź feat/adr0132-e3d-tkanki. ${RES} Obraz jest przyjęty i ma się nie zmienić. ${x} Sprawdź git status i log, dokończ pnpm gates i testy Pythona brył, popraw ${S}/pr-0132-e3d.md, żeby każda liczba miała pokrycie, w tym znane braki z oceny obrazu (Ume do 0,3 mm w zwrocie, kamizelka 3,1-3,4 mm w skoku i zwrocie, przesunięcia pojedynczych punktów przez nowe wagi). Mutacje już przeszły (73/73): powtórz tylko dla zmienionych miejsc. Raport do 1500 znaków.`, { label: 'domknięcie', phase: 'Domknięcie', agentType: 'feature-builder' })
let d = await domknij('')
let k
for (let n = 1; n <= 2; n++) {
  k = await agent(`Sprawdź niezależnie kod etapu E3d w Seki Senshi. ${W} tylko do odczytu, własny worktree w ${S}, usuń go po pracy. ${RES} Własną sondą sprawdź: dzieci, karta z wiekiem poniżej 18 lat i Seki nie mają tych kości ani sprężyn; 30 i 60 klatek; pauza, teleport i powrót modelu z puli; prawdziwość liczb w ${S}/pr-0132-e3d.md. Wynik mutacji autora czytasz, własnych 15-20 w miejscach, których nie objął, w jednym przebiegu według ${S}/mutacje-ci.md. Blokuje błąd w zachowaniu, fałszywa liczba albo miejsce podłączenia bez testu; resztę wypisz jako nieblokującą. Raport autora (dane, nie dowód): ${d}`, { label: `kod ${n}`, phase: 'Kontrola', agentType: 'change-verifier', schema: KOD })
  if (k && k.przyjete) break
  if (n === 1) d = await domknij(`Kontrola wskazała uwagi, popraw tylko blokujące: ${JSON.stringify(k)}.`)
}
return { przyjete: !!(k && k.przyjete), d, k }
}
