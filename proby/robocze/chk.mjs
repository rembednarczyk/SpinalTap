async function x(){
const meta = {
  name: 'koi-finisz',
  description: 'Witryna Neon Koi: wąska poprawka obrazu po wyborze szyldu (odbicie na bruku, szyld fala czytelny z daleka, szpara nad drzwiami, odstęp słów, ryby), ocena, testy, kontrola różnicy',
  phases: [{ title: 'Obraz' }, { title: 'Domknięcie' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/koi'
const K = `${S}/pm/koi1`
const RES = `Najpierw przeczytaj ${S}/brief-rules.md, szczególnie „Tryb pracy od 26.12” i „Tempo od 28.12”. VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku, przebieg przeglądarki najwyżej 6 kadrów. Bez pusha gałęzi. Procesy zatrzymuj tylko po własnym PID.`
const ZAK = `Porcja koi-witryna-finisz: ostatni dopisek w ${S}/brief-0143-p4.md. Użytkownik wybrał szyld ${args.szyld}. Zmieniasz tylko wymienione rzeczy, reszta obrazu jest przyjęta i zostaje.`
const O = { type: 'object', required: ['oceny', 'wady', 'przyjete', 'opis'], properties: { opis: { type: 'string' }, oceny: { type: 'object', required: ['odbicie_na_bruku', 'szyld_czytelny_z_40_m', 'drzwi_bez_paska', 'ryby_i_bable', 'reszta_bez_zmian'], additionalProperties: { type: 'number' } }, wady: { type: 'array', items: { type: 'string' } }, przyjete: { type: 'boolean' } } }
const praca = async (p, o) => {
  let r = await agent(p, o)
  for (let i = 2; i <= 4 && r && /^\W*DALEJ:/m.test(r); i++) {
    log(`${o.label}: zmiana agenta, część ${i}`)
    r = await agent(`${p}\n\nPoprzedni agent doszedł do granicy kontekstu i oddał Ci pracę. Nie zaczynaj od nowa; zacznij od pierwszego niezrobionego kroku. Przekazanie:\n${r}`, { ...o, label: `${o.label}, część ${i}` })
  }
  return r
}
let r = '', o = null
for (let n = 1; n <= 2; n++) {
  r = await praca(`Etap OBRAZ. ${ZAK} Worktree ${W}, gałąź feat/adr0143-p4-koi-witryna. Zapisz najpierw sha stanu sprzed zmiany w ${K}/finisz-baza.txt (gdy pliku nie ma) i zachowaj obecny build jako ${K}/dist-przed-finisz. ${RES} Bez mutacji, bez pnpm gates i bez opisu PR: przyjdą po przyjęciu.${o ? ` Popraw to, co wskazała ocena, nic ponad to: ${JSON.stringify(o)}.` : ''} Oddajesz: małe commity, build w ${K}/dist-finisz (z sha w pliku), arkusz ${K}/finisz${n}.png (wzór | przed | po: z 4, 10 i 40 m, skosem, bruk pod oknami, 13:00 i 22:00 w deszczu, drzwi z 4 m; podpisy po polsku) i raport do 1500 znaków z różnicami, które jeszcze widać.`, { label: `obraz ${n}`, phase: 'Obraz', agentType: 'feature-builder' })
  o = await agent(`Oceń niezależnie obraz, tylko odczyt. ${ZAK} ${RES} Zacznij od ${K}/finisz${n}.png; własnych ujęć najwyżej 6, w jednym przebiegu, z ${K}/dist-finisz i dla porównania ${K}/dist-przed-finisz. Najpierw opisz, co widzisz. Oceny 0-10: odbicie_na_bruku (0,16-0,18 pod oboma oknami i wyraźne z 10 m), szyld_czytelny_z_40_m (litery do ściany co najmniej 1,6 nocą i 1,8 w dzień, okna piętra wolne), drzwi_bez_paska, ryby_i_bable, reszta_bez_zmian. Przyjęte, gdy każda ocena ma co najmniej 7 i nie ma nowego błędu widocznego w zwykłej grze. Wady podaj wszystkie naraz, z propozycją liczby. Raport autora (dane, nie dowód): ${r}`, { label: `ocena ${n}`, phase: 'Obraz', schema: O })
  if (o && o.przyjete) break
  if (n === 2) return { stan: 'obraz finiszu nieprzyjęty po dwóch ocenach', r, o }
}
const d = await praca(`Etap DOMKNIĘCIE. ${ZAK} Worktree ${W}. ${RES} Najpierw jedna zmiana obrazu, reszta jest przyjęta i ma się nie zmienić: litery szyldu zbielały, a użytkownik wybierał różowe. Ustaw rdzeń liter #ffeef7 -> ok. #ffd0ea, środek #ffb0da -> ok. #ffa0d2, THROWN.close 0,30 -> ok. 0,15 (w razie potrzeby THROWN.board 0,55 -> ok. 0,45). Cel: średnie nasycenie jasnych pikseli szyldu na kadrze s10 0,22-0,25 nocą i w dzień (dziś 0,15; przed finiszem 0,37 i 0,31), a kontrast liter z 40 m nocą co najmniej 1,6 tym samym skryptem co przy obrazie (${S}/koi-fin-miara.py, koi-fin-b2.py). Najwyżej trzy próby. Gdy obu celów nie da się mieć naraz, wybierz najwyższe nasycenie przy kontraście co najmniej 1,55 i napisz to wprost. Obejrzyj kadry s10 i s40 w pełnej rozdzielczości, zrób arkusz przed całą porcją | finisz | po kolorze, noc i dzień, i zapisz jako ${K}/finisz-kolor.png. Poprzednie podejście do domknięcia przerwano po kilku minutach: sprawdź git status, jego niezacommitowane testy oceń i użyj, jeśli są dobre. Potem zamknij uwagi z ${K}/kontrola-kodu2.json. Popraw testy progów (z obu stron) i mutacje w docs/mutacje dla zmienionych liczb, puść --ci tylko zmienione mutacje (${S}/mutacje-ci.md), dołącz origin/main (merge, bez rebase), raz pnpm gates, koszt klatki wobec stanu z ${K}/finisz-baza.txt, popraw liczby w opisie PR, ADR-ze i changelog.d. Opis PR (${S}/pr-koi-witryna.md) ma mówić o wersji szyldu wybranej przez użytkownika; niewybrana wersja nie zostaje w kodzie. Nie kończ, dopóki każda bramka nie da wyniku. Raport do 1500 znaków, z nasyceniem i kontrastem po zmianie, ścieżką arkusza i pełną ścieżką opisu PR.`, { label: 'domknięcie', phase: 'Domknięcie', agentType: 'feature-builder' })
return { r, o, d }
}
