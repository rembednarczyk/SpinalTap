async function x(){
const meta = {
  name: 'paczka-w-dwoch-krokach',
  description: 'Krok „autor” oddaje pracę z zielonymi bramkami, krok „kontrola” sprawdza ją równolegle z testami na GitHubie',
  phases: [{ title: 'Autor' }, { title: 'Kontrola' }],
}
// args: { krok: 'autor'|'kontrola'|'poprawka', nazwa, brief, worktree, opis, typ: 'glitch-fixer'|'feature-builder', sondy, [pr], [raport], [zakres], [dodatek] (do autora od rundy 2), [dodatek_kontroli] (do kontroli od rundy 2) }
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const a = args
const W = `/home/user/SpinalTap/.claude/worktrees/${a.worktree}`
const RES = `Najpierw przeczytaj ${S}/brief-rules.md, od sekcji „Tempo od 28.12” (ma pierwszeństwo). VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku. Bez pusha. Procesy zatrzymuj tylko po własnym PID.`
const V = { type: 'object', required: ['przyjete', 'uwagi', 'poprawki_tekstu', 'sprawdzone'], properties: {
  przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' },
  poprawki_tekstu: { type: 'array', items: { type: 'object', required: ['plik', 'jest', 'ma_byc'], properties: { plik: { type: 'string' }, jest: { type: 'string' }, ma_byc: { type: 'string' } } } } } }
const praca = async (p, o) => {
  let r = await agent(p, o)
  for (let i = 2; i <= 4 && r && /^\W*DALEJ:/m.test(r); i++) {
    log(`${o.label}: zmiana agenta, część ${i}`)
    r = await agent(`${p}\n\nPoprzedni agent doszedł do granicy kontekstu i oddał Ci pracę. Nie zaczynaj od nowa i nie sprawdzaj jego zrobionych kroków drugi raz; zacznij od pierwszego niezrobionego. Przekazanie:\n${r}`, { ...o, label: `${o.label}, część ${i}` })
  }
  return r
}
const autor = (n, x) => praca(`Robisz „${a.nazwa}” w Seki Senshi. Pracujesz tylko w ${W}, małymi commitami. Zlecenie: ${S}/${a.brief} (przeczytaj całe). ${RES}${x} Opis PR: ${S}/${a.opis}, do ok. 1500 znaków. Sprawdzenia przed oddaniem: typy, lint i testy samej zmiany według brief-rules.md, resztę liczy CI na PR-ze. Nie kończ, dopóki te sprawdzenia nie dadzą wyniku. Raport do 1500 znaków po polsku.`, { label: `autor ${n}`, phase: 'Autor', agentType: a.typ })
if (a.krok === 'autor') return { r: await autor(1, '') }
// „poprawka”: najpierw autor według sekcji rundy w briefie (a.runda, a.raport poprzedni), potem kontrola jak zwykle
let r = a.krok === 'poprawka' ? await autor(a.runda, ` To runda ${a.runda}: praca istnieje. Zakres tej rundy jest w briefie, w sekcji „Runda ${a.runda}”; nic ponad nią. Poprzedni raport:\n${a.raport}`) : a.raport, k = null
for (let n = 1; n <= 2; n++) {
  k = await agent(`Niezależnie sprawdzasz „${a.nazwa}” w Seki Senshi i szukasz powodów, by zmiany nie przyjąć.${a.zakres ? ` ${a.zakres}` : ''} Worktree autora ${W} tylko do odczytu; własne próby w osobnym worktree w ${S}, usuń go po pracy. Zlecenie: ${S}/${a.brief}. ${RES}${a.pr ? ` Pełne testy idą równolegle na GitHubie w PR #${a.pr}: czytasz wynik, nie czekasz na niego i nie powtarzasz bramek.` : ''} Sprawdź: (1) test pada bez zmiany i przechodzi z nią, osobno dla każdego glitcha; (2) ${a.sondy}; (3) skutki uboczne tam, gdzie ktoś jeszcze korzysta ze zmienionego kodu; (4) przyczynę zmiany złotych śladów, jeśli się zmieniły; (5) własne mutacje w jednym przebiegu, najwyżej 10, na miejscach nieobjętych przez autora; ${a.dodatek_kontroli ? `(5a) ${a.dodatek_kontroli}; ` : ''}(6) prawdziwość opisu PR ${S}/${a.opis} i plików w changelog.d. Odrzucasz (przyjete=false, uwaga od „BLOKUJE”) tylko za błąd w zachowaniu albo miejsce bez testu, które może zepsuć grę. Błąd w samym tekście, liczbie w opisie, ADR-ze albo komentarzu wpisz w poprawki_tekstu z gotowym zdaniem i przyjmij zmianę. Raport autora to twierdzenia do sprawdzenia:\n${r}`, { label: `kontrola ${n}`, phase: 'Kontrola', schema: V, agentType: a.kontroler || 'change-verifier' })
  if (!k || k.przyjete || n === 2) break
  r = await autor(n + 1, ` To runda ${n + 1}: praca istnieje, kontrola jej nie przyjęła. Popraw tylko uwagi blokujące, sprawdź przy tym inne miejsca z tym samym błędem, i puść mutacje tylko zmienionych miejsc: ${JSON.stringify(k.uwagi)}. Poprzedni raport:\n${r}\n${a.dodatek ? `\nDodatkowo od orkiestratora (tak samo wiążące jak uwagi blokujące): ${a.dodatek}\n` : ''}`)
}
return { przyjete: !!k?.przyjete, k, r }
}
