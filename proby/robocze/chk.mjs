async function x(){
const meta = {
  name: "kontrola-schodow",
  description: "Niezależna kontrola schodów na zboczach: drożne przejścia, stopnie nad ziemią i zmiana terenu",
  phases: [{ title: 'Autor' }, { title: 'Kontrola' }],
}
// args: { krok: 'autor'|'kontrola', nazwa, brief, worktree, opis, typ: 'glitch-fixer'|'feature-builder', sondy, [pr], [raport], [zakres], [dodatek] (do autora od rundy 2), [dodatek_kontroli] (do kontroli od rundy 2) }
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
let r = a.raport, k = null, kur = null
for (let n = 1; n <= 2; n++) {
  k = await agent(`Niezależnie sprawdzasz „${a.nazwa}” w Seki Senshi i szukasz powodów, by zmiany nie przyjąć.${a.zakres ? ` ${a.zakres}` : ''} Worktree autora ${W} tylko do odczytu; własne próby w osobnym worktree w ${S}, usuń go po pracy. Zlecenie: ${S}/${a.brief}. ${RES}${a.pr ? ` Pełne testy idą równolegle na GitHubie w PR #${a.pr}: czytasz wynik, nie czekasz na niego i nie powtarzasz bramek.` : ''} Sprawdź: (1) test pada bez zmiany i przechodzi z nią, osobno dla każdego glitcha; (2) ${a.sondy}; (3) skutki uboczne tam, gdzie ktoś jeszcze korzysta ze zmienionego kodu; (4) przyczynę zmiany złotych śladów, jeśli się zmieniły; (5) własne mutacje w jednym przebiegu, najwyżej 10, na miejscach nieobjętych przez autora; ${a.dodatek_kontroli ? `(5a) ${a.dodatek_kontroli}; ` : ''}(6) prawdziwość opisu PR ${S}/${a.opis} i plików w changelog.d. Odrzucasz (przyjete=false, uwaga od „BLOKUJE”) tylko za błąd w zachowaniu albo miejsce bez testu, które może zepsuć grę. Błąd w samym tekście, liczbie w opisie, ADR-ze albo komentarzu wpisz w poprawki_tekstu z gotowym zdaniem i przyjmij zmianę. Raport autora to twierdzenia do sprawdzenia:\n${r}`, { label: `kontrola ${n}`, phase: 'Kontrola', schema: V, agentType: a.kontroler || 'change-verifier' })
  // Kurator topografii po kontroli, żeby poprawki obu szły w jednej rundzie.
  kur = await agent(`Jesteś kuratorem topografii. Obejrzyj zmianę terenu i schodów w ${W} (PR #${a.pr}, tylko odczyt, bez commitów i bez edycji docs/topografia.md): schody zamkowe, (-232; -19), zygzak (757; -149), (674; -198), (687; -184), (949; 228), usunięta latarnia przy (824,4; 241,1), skarpy i ścianki. Zlecenie: ${S}/${a.brief}; zdjęcia ${S}/schody3-zdj1 i schody3-zdj2 (sprzed ostatniej poprawki). ${RES} Czy schody, podesty, ogrodzenie i teren zgadzają się z OSM, NMT i prawdziwym Lublinem co najmniej tak jak przed zmianą? „blokujace” tylko dla odstępstwa większego niż na main; „wpis” to gotowy tekst do rejestru odstępstw (miejsce, w grze, w Lublinie, rodzaj, status).`, { label: `kurator ${n}`, agentType: 'topography-curator', schema: { type: 'object', required: ['blokujace', 'wpis', 'opis'], properties: { blokujace: { type: 'array', items: { type: 'string' } }, wpis: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } } })
  if (k && kur && kur.blokujace.length) { k.uwagi = [...(k.uwagi || []), ...kur.blokujace.map(u => `BLOKUJE (kurator): ${u}`)]; k.przyjete = false }
  if (!k || k.przyjete || n === 2) break
  r = await autor(n + 1, ` To runda ${n + 1}: praca istnieje, kontrola jej nie przyjęła. Popraw tylko uwagi blokujące, sprawdź przy tym inne miejsca z tym samym błędem, i puść mutacje tylko zmienionych miejsc: ${JSON.stringify(k.uwagi)}. Poprzedni raport:\n${r}\n${a.dodatek ? `\nDodatkowo od orkiestratora (tak samo wiążące jak uwagi blokujące): ${a.dodatek}\n` : ''}`)
}
return { przyjete: !!k?.przyjete, k, kur, r }
}
