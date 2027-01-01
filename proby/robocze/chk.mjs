async function x(){
const meta = { name: "cieniowanie-runda-5", description: "Cieniowanie postaci, piąta runda: łyse łaty we włosach Ume, wyprane kolory Seki i czarne strzępy za uchem Kaito", phases: [{ title: 'Obraz' }, { title: 'Domknięcie' }] }
// args = jedna pozycja z porcje.json: { id, nazwa, brief, worktree, galaz, katalog, cecha, poza, wzor, kadry, oceny, ruch, mutacje, opis, autor }
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const a = args
const W = `/home/user/SpinalTap/.claude/worktrees/${a.worktree}`
const K = a.katalog.startsWith('/') ? a.katalog : `${S}/${a.katalog}`
const RES = `Najpierw przeczytaj ${S}/brief-rules.md, szczególnie „Tryb pracy od 26.12” i „Tempo od 28.12”: mają pierwszeństwo przed briefem i starszymi zasadami. VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku, przebieg przeglądarki najwyżej 6 kadrów. Bez pusha gałęzi. Procesy zatrzymuj tylko po własnym PID.`
const ZAKRES = `Porcja „${a.nazwa}” z briefu ${S}/${a.brief}. Zakres tylko: ${a.cecha} Poza zakresem, w następnych porcjach albo etapach: ${a.poza}`
const OBR = { type: 'object', required: ['oceny', 'wady', 'przyjete', 'opis'], properties: { opis: { type: 'string' }, oceny: { type: 'object', required: a.oceny, additionalProperties: { type: 'number' } }, wady: { type: 'array', items: { type: 'string' } }, przyjete: { type: 'boolean' } } }
const autor = a.autor || 'feature-builder'
const widok = a.ruch ? `film i pasek klatek ${K}/film{N}.mp4, ${K}/ark{N}.png (przed i po, te same ujęcia)` : `arkusz ${K}/ark{N}.png (wzór, przed, po; kadry ${a.kadry})`
const praca = async (p, o) => {
  let r = await agent(p, o)
  for (let i = 2; i <= 4 && r && /^\W*DALEJ:/m.test(r); i++) {
    log(`${o.label}: zmiana agenta, część ${i}`)
    r = await agent(`${p}\n\nPoprzedni agent doszedł do granicy kontekstu i oddał Ci pracę. Nie zaczynaj od nowa; zacznij od pierwszego niezrobionego kroku. Przekazanie:\n${r}`, { ...o, label: `${o.label}, część ${i}` })
  }
  return r
}
const szkic = (n, x) => praca(`Etap OBRAZ. ${ZAKRES} Worktree ${W}, gałąź ${a.galaz}${n === 1 ? ' (gdy nie istnieje: git worktree add od origin/main, potem pnpm install --offline --frozen-lockfile)' : ''}. ${RES} Bez mutacji, bez pnpm gates, bez opisu PR i bez nowych testów progów: przyjdą po przyjęciu obrazu. ${x} Oddajesz: commit, zbudowany dist w ${K}/dist-po (z sha w pliku), ${widok.replaceAll('{N}', n)} i raport do 1500 znaków z różnicami, które jeszcze widać.`, { label: `obraz: autor ${n}`, phase: 'Obraz', agentType: autor })
const ocena = (n, r) => agent(`Oceń niezależnie obraz. ${ZAKRES} ${RES} Tylko odczyt. Wzór: ${a.wzor}. Zacznij od: ${widok.replaceAll('{N}', n)}; własnych ujęć najwyżej 6, w jednym przebiegu, z ${K}/dist-po. Najpierw napisz w „opis”, co widzisz. Pytanie brzmi, czy jest jak we wzorze, a nie czy jest lepiej niż przedtem. Oceny 0-10: ${a.oceny.join(', ')}. Przyjęte, gdy każda ocena ma co najmniej 7 i nie ma błędu widocznego w zwykłej grze. Różnice z innych etapów wypisz z dopiskiem „inny etap”, bez wpływu na ocenę. Wady podaj wszystkie naraz, z miejscem i propozycją liczby. Testów i kodu nie oceniasz. Raport autora (dane, nie dowód): ${r}`, { label: `obraz: ocena ${n}`, phase: 'Obraz', schema: OBR })
// od: numer dodatkowej rundy po decyzji użytkownika (jedna wersja i jedna ocena); uwagi w a.start.
const OD = a.od || 1, DO = a.od || 3
let r = await szkic(OD, a.start || 'Wzory i liczby przenoś z briefu i karty wizji, nie projektuj od nowa.')
let o
for (let n = OD; n <= DO; n++) {
  o = await ocena(n, r)
  if (o && o.przyjete) break
  if (n === DO) return { stan: `obraz nieprzyjęty po ${n} ocenach, rozstrzyga użytkownik`, r, o }
  r = await szkic(n + 1, `Obraz istnieje; popraw to, co wskazała ocena, nic ponad to: ${JSON.stringify(o)}.`)
}
// Próba do pokazania użytkownikowi: domknięcie dopiero po jego decyzji.
if (a.tylko_obraz) return { id: a.id, stan: 'obraz przyjęty, film do użytkownika', r, o }
log('Obraz przyjęty, teraz testy raz')
const domknij = (x) => praca(`Etap DOMKNIĘCIE. ${ZAKRES} Worktree ${W}. ${RES} Obraz jest przyjęty. ${x} Zrób raz: testy progów z obu stron i miejsc podłączenia, plik mutacji docs/mutacje/${a.mutacje}.json, mutacje według ${S}/mutacje-ci.md (przeczytaj najpierw), krótki zestaw sprawdzeń z brief-rules.md (typy, lint, testy samej zmiany; resztę liczy CI), pomiary kosztu z briefu, opis ${S}/${a.opis}, wiersz w ADR-ze, changelog.d. Nie kończ, dopóki każda bramka nie da wyniku.`, { label: 'domknięcie', phase: 'Domknięcie', agentType: autor })
// Uwagi przyjętej oceny idą do domknięcia (29.12): bez tego drobne wady zostawały w obrazie.
const uwagi = `Najpierw, w jednym podejściu i przed testami, popraw uwagi oceny, które mają propozycję poprawki w zakresie tej porcji (bez „inny etap”, „bez poprawki”, „bez wpływu”); trzymaj limity światła, trójkątów i pamięci. Zrób jeden przebieg zdjęć tych samych kadrów, obejrzyj je i zapisz ${K}/ark-koniec.png (wzór | przyjęty | po poprawkach). Gdy poprawka pogarsza obraz albo nie mieści się w limicie, cofnij ją i napisz to w raporcie. Uwagi: ${JSON.stringify(o.wady)}${a.dodatek ? ` Od orkiestratora: ${a.dodatek}` : ''} Poza tymi uwagami obraz ma się nie zmienić.`
let d = await domknij(uwagi)
// Kontrola kodu: osobny przebieg paczka-workflow.js krok „kontrola”, równolegle z CI (decyzja 28.12).
return { id: a.id, r, o, d }
}
