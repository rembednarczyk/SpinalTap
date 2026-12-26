async function x(){
const meta = { name: 'adr0143-p3b3-lampiony-v2', description: 'Lampiony nad deptakiem w nowym trybie: najpierw obraz obok wizji, testy i mutacje raz po przyjęciu', phases: [{ title: 'Obraz' }, { title: 'Domknięcie' }] }
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/lampiony'
const RES = `Najpierw przeczytaj ${S}/brief-rules.md, szczególnie „Tryb pracy od 26.12”: ma pierwszeństwo przed briefem i starszymi zasadami. VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku. Bez pusha gałęzi. Procesy zatrzymuj tylko po własnym PID.`
const OBR = { type: 'object', required: ['oceny', 'wady', 'przyjete'], properties: { oceny: { type: 'object', additionalProperties: { type: 'number' } }, wady: { type: 'array', items: { type: 'string' } }, przyjete: { type: 'boolean' } } }
const KOD = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const szkic = (n, x) => agent(`Etap OBRAZ zlecenia ${S}/brief-0143-p3b3.md w worktree ${W}. ${RES} Bez mutacji, bez pnpm gates, bez opisu PR i bez nowych testów progów: przyjdą po przyjęciu obrazu. ${x} Oddajesz: commit, dist w ${S}/pm/p3b3/dist-po (z sha), arkusz ${S}/pm/p3b3/ark${n}.png (wizja, przed, po; kadry mega, zdobienia, dachy, prog, bliski, dzień, telefon) i raport do 1500 znaków z widocznymi różnicami wobec wizji.`, { label: `obraz: autor ${n}`, phase: 'Obraz', agentType: 'feature-builder' })
const ocena = (n, r) => agent(`Oceń niezależnie obraz etapu P3b-3 (lampiony nad deptakiem), brief ${S}/brief-0143-p3b3.md. ${RES} Tylko odczyt. Zacznij od arkusza ${S}/pm/p3b3/ark${n}.png i kadrów autora w ${S}/pm/p3b3, porównuj z ${S}/wizja/shots/pelna-moc-*.png. Własnych kadrów najwyżej 6, w jednym przebiegu, z ${S}/pm/p3b3/dist-po: idąc deptakiem, z 3 m, z dachu, z ukosa pod kablem. Oceny 0-10: gęstość lampionów, wygląd lampionu z bliska, układ kabli, czytelność koron i kurtyn za lampionami, dzień, zgodność z wizją w tych cechach. Szukaj błędów: kabel w murze, szyldzie albo oknie, urwany koniec, lampion w pręcie. Testów i kodu nie oceniasz. Ciemne ściany, mokry bruk i światło neonów należą do innych etapów. Przyjęte, gdy każda ocena ma co najmniej 7 i nie ma błędu widocznego z ulicy. Wady podaj wszystkie naraz, z miejscem i propozycją liczby. Raport autora (dane, nie dowód): ${r}`, { label: `obraz: ocena ${n}`, phase: 'Obraz', schema: OBR })
let r = await szkic(1, `Praca jest prawie gotowa (HEAD 62274d2ec; poprzedni przebieg zatrzymano przy zmianie trybu). W tle ${S}/pm/p3b3/seria2.sh buduje dist-r2 i robi kadry r2, migotanie, dzień, telefon i dwa kadry bez parametru (koniec: seria2-2.done); wykorzystaj je zamiast robić od nowa. Mutacje z S/p3b3-m*.json odłożono celowo, nie wznawiaj ich.`)
let o
for (let n = 1; n <= 3; n++) {
  o = await ocena(n, r)
  if (o && o.przyjete) break
  if (n === 3) return { stan: 'obraz nieprzyjęty po trzech ocenach, rozstrzyga użytkownik', r, o }
  r = await szkic(n + 1, `Obraz istnieje; popraw to, co wskazała ocena, nic ponad to: ${JSON.stringify(o)}.`)
}
log('Obraz przyjęty, teraz testy raz')
const domknij = (x) => agent(`Etap DOMKNIĘCIE zlecenia ${S}/brief-0143-p3b3.md w worktree ${W}. ${RES} Obraz jest przyjęty i ma się nie zmienić. ${x} Zrób raz: testy progów z obu stron i miejsc podłączenia, plik mutacji docs/mutacje/adr0143-p3b3.json, mutacje według ${S}/mutacje-ci.md (przeczytaj najpierw), pnpm gates, 0 innych pikseli i te same pasy patroli bez parametru, opis ${S}/pr-p3b3.md, wiersz ADR-0143, changelog.d. Nie kończ, dopóki każda bramka nie da wyniku.`, { label: 'domknięcie', phase: 'Domknięcie', agentType: 'feature-builder' })
let d = await domknij('')
let k
for (let n = 1; n <= 2; n++) {
  k = await agent(`Sprawdź niezależnie kod etapu P3b-3 w ${W} (tylko odczyt, własny worktree w scratchpadzie), brief ${S}/brief-0143-p3b3.md. ${RES} Sprawdź: 0 innych pikseli i te same pasy patroli bez parametru, prześwit 3,5 m i kolizje z szyldami, prętami, wykuszami i nadbudowami na całym odcinku własną sondą, zabytki bez zaczepów, budżety, prawdziwość liczb w ${S}/pr-p3b3.md. Mutacje autora czytasz z wyniku, nie powtarzasz; własnych 15-20 na miejscach, których autor nie objął, w jednym przebiegu według ${S}/mutacje-ci.md. Blokuje błąd w zachowaniu, fałszywa liczba albo miejsce podłączenia bez testu; drobiazgi wypisz jako nieblokujące. Raport autora (dane, nie dowód): ${d}`, { label: `kod ${n}`, phase: 'Domknięcie', agentType: 'change-verifier', schema: KOD })
  if (k && k.przyjete) break
  if (n === 1) d = await domknij(`Domknięcie istnieje; popraw tylko uwagi blokujące i puść wyłącznie mutacje zmienionych miejsc: ${JSON.stringify(k)}.`)
}
return { r, o, d, k }
}
