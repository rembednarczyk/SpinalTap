async function x(){
const meta = {
  name: 'szybsze-testy',
  description: 'Testy blisko limitów czasu w CI: lista z pomiaru, skrócenie bez utraty sprawdzeń, równy podział; niezależna kontrola',
  phases: [{ title: 'Praca' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/testy'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = null
for (let i = 1; i <= 2; i++) {
  const r = await agent(`Skracasz testy blisko limitów czasu w Seki Senshi. Pracujesz tylko w ${W}, małymi commitami, bez pusha. Zlecenie: ${S}/brief-testy.md (przeczytaj całe), zasady: ${S}/brief-rules.md.${uwagi ? `\nTo runda ${i}. Niezależna kontrola nie przyjęła poprzedniej wersji. Napraw uwagi blokujące, z każdą się rozlicz:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${hist.at(-1).r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 1500 znaków po polsku.`, { label: `praca ${i}`, phase: 'Praca', agentType: 'glitch-fixer' })
  const v = await agent(`Niezależnie sprawdzasz skrócenie testów w Seki Senshi i szukasz powodów, by go nie przyjąć. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-testy.md, zasady: ${S}/brief-rules.md. Raport autora to twierdzenia do sprawdzenia:\n${r}\n\nSprawdź: (1) przejdź cały diff i dla każdego testu wypisz sprawdzenia, ziarna i sceny przed i po; każde zniknięte musi mieć dowód, że łapie je inny przypadek; (2) żaden limit, próg ani wyjątek nie jest łagodniejszy, nic nie jest pominięte; (3) najwyżej 8 własnych mutacji pilnowanego kodu na testach, które autor skrócił najbardziej: stary i nowy test muszą dać ten sam wynik (${S}/mutacje-ci.md); (4) testy puszczone pojedynczo i w odwrotnej kolejności nadal przechodzą, gdy dzielą scenę z beforeAll; (5) liczby czasu w opisie PR zgodne z danymi; (6) packages/*/src bez zmian. Bramek autora nie powtarzaj, czytaj wyniki. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez uwag blokujących.`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, hist }
}
