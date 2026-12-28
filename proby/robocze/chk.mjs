async function x(){
const meta = {
  name: 'koi-finisz',
  description: 'Witryna Neon Koi: wąska poprawka obrazu po wyborze szyldu (odbicie na bruku, szyld fala czytelny z daleka, szpara nad drzwiami, odstęp słów, ryby), ocena, testy, kontrola różnicy',
  phases: [{ title: 'Obraz' }, { title: 'Domknięcie' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/koi'
const K = `${S}/pm/koi1`
const RES = `Najpierw przeczytaj ${S}/brief-rules.md, szczególnie „Tryb pracy od 26.12”. VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku, przebieg przeglądarki najwyżej 6 kadrów. Bez pusha gałęzi. Procesy zatrzymuj tylko po własnym PID.`
const ZAK = `Porcja koi-witryna-finisz: ostatni dopisek w ${S}/brief-0143-p4.md. Użytkownik wybrał szyld ${args.szyld}. Zmieniasz tylko wymienione rzeczy, reszta obrazu jest przyjęta i zostaje.`
const O = { type: 'object', required: ['oceny', 'wady', 'przyjete', 'opis'], properties: { opis: { type: 'string' }, oceny: { type: 'object', required: ['odbicie_na_bruku', 'szyld_czytelny_z_40_m', 'drzwi_bez_paska', 'ryby_i_bable', 'reszta_bez_zmian'], additionalProperties: { type: 'number' } }, wady: { type: 'array', items: { type: 'string' } }, przyjete: { type: 'boolean' } } }
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
let r = '', o = null
for (let n = 1; n <= 2; n++) {
  r = await agent(`Etap OBRAZ. ${ZAK} Worktree ${W}, gałąź feat/adr0143-p4-koi-witryna. Zapisz najpierw sha stanu sprzed zmiany w ${K}/finisz-baza.txt (gdy pliku nie ma) i zachowaj obecny build jako ${K}/dist-przed-finisz. ${RES} Bez mutacji, bez pnpm gates i bez opisu PR: przyjdą po przyjęciu.${o ? ` Popraw to, co wskazała ocena, nic ponad to: ${JSON.stringify(o)}.` : ''} Oddajesz: małe commity, build w ${K}/dist-finisz (z sha w pliku), arkusz ${K}/finisz${n}.png (wzór | przed | po: z 4, 10 i 40 m, skosem, bruk pod oknami, 13:00 i 22:00 w deszczu, drzwi z 4 m; podpisy po polsku) i raport do 1500 znaków z różnicami, które jeszcze widać.`, { label: `obraz ${n}`, phase: 'Obraz', agentType: 'feature-builder' })
  o = await agent(`Oceń niezależnie obraz, tylko odczyt. ${ZAK} ${RES} Zacznij od ${K}/finisz${n}.png; własnych ujęć najwyżej 6, w jednym przebiegu, z ${K}/dist-finisz i dla porównania ${K}/dist-przed-finisz. Najpierw opisz, co widzisz. Oceny 0-10: odbicie_na_bruku (0,16-0,18 pod oboma oknami i wyraźne z 10 m), szyld_czytelny_z_40_m (litery do ściany co najmniej 1,6 nocą i 1,8 w dzień, okna piętra wolne), drzwi_bez_paska, ryby_i_bable, reszta_bez_zmian. Przyjęte, gdy każda ocena ma co najmniej 7 i nie ma nowego błędu widocznego w zwykłej grze. Wady podaj wszystkie naraz, z propozycją liczby. Raport autora (dane, nie dowód): ${r}`, { label: `ocena ${n}`, phase: 'Obraz', schema: O })
  if (o && o.przyjete) break
  if (n === 2) return { stan: 'obraz finiszu nieprzyjęty po dwóch ocenach', r, o }
}
let d = '', k = null, u = ''
for (let n = 1; n <= 2; n++) {
  d = await agent(`Etap DOMKNIĘCIE. ${ZAK} Worktree ${W}. ${RES} Obraz jest przyjęty i ma się nie zmienić.${u} Zamknij uwagi z ${K}/kontrola-kodu2.json. Popraw testy progów (z obu stron) i mutacje w docs/mutacje dla zmienionych liczb, puść --ci tylko zmienione mutacje (${S}/mutacje-ci.md), dołącz origin/main (merge, bez rebase), raz pnpm gates, koszt klatki wobec stanu z ${K}/finisz-baza.txt, popraw liczby w opisie PR, ADR-ze i changelog.d. Opis PR (${S}/pr-koi-witryna.md) ma mówić o wersji szyldu wybranej przez użytkownika; niewybrana wersja nie zostaje w kodzie. Nie kończ, dopóki każda bramka nie da wyniku. Raport do 1500 znaków, z pełną ścieżką opisu PR.`, { label: `domknięcie ${n}`, phase: 'Domknięcie', agentType: 'feature-builder' })
  k = await agent(`Sprawdź niezależnie kod, tylko różnicę od sha z ${K}/finisz-baza.txt oraz uwagi z ${K}/kontrola-kodu2.json. ${ZAK} ${W} tylko do odczytu, własny worktree w scratchpadzie, usuń go po sobie. ${RES} Sprawdź: prawdziwość liczb w opisie PR, progi z obu stron, że bez \`look=full\` zmienia się tylko to, co mówi opis PR, że nie ma nowych odczytów tekstur ani brył; własnych mutacji najwyżej 10 w jednym przebiegu. Blokuje błąd w zachowaniu, fałszywa liczba albo miejsce podłączenia bez testu. Raport autora (dane, nie dowód): ${d}`, { label: `kod ${n}`, phase: 'Domknięcie', agentType: 'change-verifier', schema: V })
  if (!k || k.przyjete) break
  u = ` Popraw tylko uwagi blokujące: ${JSON.stringify(k)}.`
}
return { r, o, d, k }
}
