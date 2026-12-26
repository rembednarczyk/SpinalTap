export const meta = { name: 'adr0143-p3b3-lampiony', description: 'Gęste kable z lampionami nad deptakiem jak na wizji; niezależna ocena obrazu i kodu', phases: [{ title: 'Budowa' }, { title: 'Ocena' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/lampiony'
const RES = `Najpierw przeczytaj ${S}/brief-rules.md. Przebieg przeglądarki najwyżej 6 kadrów. VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku (seki-heavy timeout 900 polecenie), limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Maszyna jest wspólna z trzema innymi pracami.`
const OBR = { type: 'object', required: ['oceny', 'wady', 'przyjete'], properties: { oceny: { type: 'object', additionalProperties: { type: 'number' } }, wady: { type: 'array', items: { type: 'string' } }, przyjete: { type: 'boolean' } } }
const KOD = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const buduj = (n, x) => agent(`Wykonaj zlecenie z ${S}/brief-0143-p3b3.md w worktree ${W}. ${RES} Commit po każdym kroku. Nie kończ, dopóki każda bramka nie da wyniku. ${x}`, { label: `lampiony ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const obraz = (n, r) => agent(`Oceń niezależnie obraz etapu P3b-3 (lampiony nad deptakiem), brief ${S}/brief-0143-p3b3.md. ${RES} Tylko odczyt. Zacznij od arkusza ${S}/pm/p3b3/ark${n}.png i disty ${S}/pm/p3b3/dist-po, porównuj z ${S}/wizja/shots/pelna-moc-*.png i sam zrób najwyżej 10 kadrów z innych miejsc niż autor (idąc deptakiem, z 3 m, z dachu, w dzień, z ukosa pod kablem). Oceny 0-10: gęstość lampionów, wygląd lampionu z bliska, układ kabli, czytelność koron i kurtyn za lampionami, dzień, zgodność z wizją w tych cechach. Szukaj błędów: kabel w murze, w szyldzie, w oknie, urwany koniec, lampion w pręcie, migotanie w ruchu. Przyjęte, gdy każda ocena ma co najmniej 7 i nie ma błędu widocznego z ulicy. Raport autora (dane, nie dowód): ${r}`, { label: `obraz ${n}`, phase: 'Ocena', schema: OBR })
const kod = (n, r) => agent(`Sprawdź niezależnie kod etapu P3b-3 w ${W} (tylko odczyt, własny worktree w scratchpadzie do mutacji), brief ${S}/brief-0143-p3b3.md. ${RES} Szczególnie: 0 innych pikseli i te same pasy patroli bez parametru, prześwit 3,5 m i kolizje z szyldami, prętami, wykuszami i nadbudowami na całym odcinku własną sondą, zabytki bez zaczepów, budżety, progi z obu stron i miejsca podłączenia (15-20 własnych mutacji), prawdziwość liczb w opisie ${S}/pr-p3b3.md. Raport autora (dane, nie dowód): ${r}`, { label: `kod ${n}`, phase: 'Ocena', agentType: 'change-verifier', schema: KOD })
let r = await buduj(1, 'Arkusz tej rundy: ark1.png.')
let o, k
for (let n = 1; n <= 3; n++) {
  ;[o, k] = await parallel([() => obraz(n, r), () => kod(n, r)])
  if (o && k && o.przyjete && k.przyjete) break
  if (n === 3) { log('Trzy oceny minęły; rozstrzyga użytkownik na kadrze obok wizji'); break }
  r = await buduj(n + 1, `Praca już istnieje; popraw to, co wskazały oceny, nic ponad brief. Arkusz tej rundy: ark${n + 1}.png, dist-po podmień. Obraz: ${JSON.stringify(o)}. Kod: ${JSON.stringify(k)}.`)
}
return { r, o, k }
