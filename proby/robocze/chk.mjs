async function x(){
const meta = { name: 'etap-film-dla-uzytkownika', description: 'Tułów z klipów w chodzie i biegu: film i jego niezależna ocena; testy dopiero po zgodzie użytkownika', phases: [{ title: 'Obraz' }, { title: 'Domknięcie' }] }
// args = jedna pozycja z porcje.json: { id, nazwa, brief, worktree, galaz, katalog, cecha, poza, wzor, kadry, oceny, ruch, mutacje, opis, autor }
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const a = args
const W = `/home/user/SpinalTap/.claude/worktrees/${a.worktree}`
const K = `${S}/${a.katalog}`
const RES = `Najpierw przeczytaj ${S}/brief-rules.md, szczególnie „Tryb pracy od 26.12”: ma pierwszeństwo przed briefem i starszymi zasadami. VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku, przebieg przeglądarki najwyżej 6 kadrów. Bez pusha gałęzi. Procesy zatrzymuj tylko po własnym PID.`
const ZAKRES = `Porcja „${a.nazwa}” z briefu ${S}/${a.brief}. Zakres tylko: ${a.cecha} Poza zakresem, w następnych porcjach albo etapach: ${a.poza}`
const OBR = { type: 'object', required: ['oceny', 'wady', 'przyjete', 'opis'], properties: { opis: { type: 'string' }, oceny: { type: 'object', required: a.oceny, additionalProperties: { type: 'number' } }, wady: { type: 'array', items: { type: 'string' } }, przyjete: { type: 'boolean' } } }
const KOD = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const autor = a.autor || 'feature-builder'
const widok = a.ruch ? `film i pasek klatek ${K}/film{N}.mp4, ${K}/ark{N}.png (przed i po, te same ujęcia)` : `arkusz ${K}/ark{N}.png (wzór, przed, po; kadry ${a.kadry})`
const szkic = (n, x) => agent(`Etap OBRAZ. ${ZAKRES} Worktree ${W}, gałąź ${a.galaz}${n === 1 ? ' (gdy nie istnieje: git worktree add od origin/main, potem pnpm install --offline --frozen-lockfile)' : ''}. ${RES} Bez mutacji, bez pnpm gates, bez opisu PR i bez nowych testów progów: przyjdą po przyjęciu obrazu. ${x} Oddajesz: commit, zbudowany dist w ${K}/dist-po (z sha w pliku), ${widok.replaceAll('{N}', n)} i raport do 1500 znaków z różnicami, które jeszcze widać.`, { label: `obraz: autor ${n}`, phase: 'Obraz', agentType: autor })
const ocena = (n, r) => agent(`Oceń niezależnie obraz. ${ZAKRES} ${RES} Tylko odczyt. Wzór: ${a.wzor}. Zacznij od: ${widok.replaceAll('{N}', n)}; własnych ujęć najwyżej 6, w jednym przebiegu, z ${K}/dist-po. Najpierw napisz w „opis”, co widzisz. Pytanie brzmi, czy jest jak we wzorze, a nie czy jest lepiej niż przedtem. Oceny 0-10: ${a.oceny.join(', ')}. Przyjęte, gdy każda ocena ma co najmniej 7 i nie ma błędu widocznego w zwykłej grze. Różnice z innych etapów wypisz z dopiskiem „inny etap”, bez wpływu na ocenę. Wady podaj wszystkie naraz, z miejscem i propozycją liczby. Testów i kodu nie oceniasz. Raport autora (dane, nie dowód): ${r}`, { label: `obraz: ocena ${n}`, phase: 'Obraz', schema: OBR })
let r = await szkic(1, 'Wzory i liczby przenoś z briefu i karty wizji, nie projektuj od nowa.')
let o
for (let n = 1; n <= 3; n++) {
  o = await ocena(n, r)
  if (o && o.przyjete) break
  if (n === 3) return { stan: 'obraz nieprzyjęty po trzech ocenach, rozstrzyga użytkownik', r, o }
  r = await szkic(n + 1, `Obraz istnieje; popraw to, co wskazała ocena, nic ponad to: ${JSON.stringify(o)}.`)
}
if (a.tylkoObraz) return { stan: 'obraz przyjęty przez ocenę, film czeka na użytkownika', r, o }
log('Obraz przyjęty, teraz testy raz')
const domknij = (x) => agent(`Etap DOMKNIĘCIE. ${ZAKRES} Worktree ${W}. ${RES} Obraz jest przyjęty i ma się nie zmienić. ${x} Zrób raz: testy progów z obu stron i miejsc podłączenia, plik mutacji docs/mutacje/${a.mutacje}.json, mutacje według ${S}/mutacje-ci.md (przeczytaj najpierw), pnpm gates, pomiary kosztu z briefu, opis ${S}/${a.opis}, wiersz w ADR-ze, changelog.d. Nie kończ, dopóki każda bramka nie da wyniku.`, { label: 'domknięcie', phase: 'Domknięcie', agentType: autor })
let d = await domknij('')
let k
for (let n = 1; n <= 2; n++) {
  k = await agent(`Sprawdź niezależnie kod. ${ZAKRES} ${W} tylko do odczytu, własny worktree w scratchpadzie. ${RES} Sprawdź „Warunki” z briefu, które dotyczą tej porcji, własną sondą, i prawdziwość liczb w ${S}/${a.opis}. Mutacje autora czytasz z wyniku, nie powtarzasz; własnych 15-20 na miejscach, których autor nie objął, w jednym przebiegu według ${S}/mutacje-ci.md. Blokuje błąd w zachowaniu, fałszywa liczba albo miejsce podłączenia bez testu; drobiazgi wypisz jako nieblokujące. Raport autora (dane, nie dowód): ${d}`, { label: `kod ${n}`, phase: 'Domknięcie', agentType: 'change-verifier', schema: KOD })
  if (k && k.przyjete) break
  if (n === 1) d = await domknij(`Domknięcie istnieje; popraw tylko uwagi blokujące i puść wyłącznie mutacje zmienionych miejsc: ${JSON.stringify(k)}.`)
}
return { id: a.id, r, o, d, k }
}
