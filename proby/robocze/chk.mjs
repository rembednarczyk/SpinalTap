async function x(){
const meta = {
  name: 'tanszy-tusz',
  description: 'Tańsza kreska i cień kontaktowy na telefonie z tym samym obrazem; niezależna kontrola',
  phases: [{ title: 'Budowa' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/tusz'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = null
for (let i = 1; i <= 3; i++) {
  const r = await agent(`Robisz etap „tańsza kreska, ten sam obraz” w Seki Senshi. Pracujesz tylko w ${W}. Zlecenie: ${S}/brief-tusz.md (przeczytaj całe), zasady: ${S}/brief-rules.md.${uwagi ? `\nTo runda ${i}. Niezależna kontrola nie przyjęła poprzedniej wersji. Napraw uwagi blokujące, resztę według rozsądku i proporcji; z każdą się rozlicz:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${hist.at(-1).r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 2000 znaków po polsku.`, { label: `budowa ${i}`, phase: 'Budowa' })
  const v = await agent(`Niezależnie sprawdzasz zmianę w Seki Senshi i szukasz powodów, by jej nie przyjąć. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-tusz.md, zasady: ${S}/brief-rules.md. Raport autora traktuj jako twierdzenia do sprawdzenia:\n${r}\n\nSprawdź: (1) czy obraz naprawdę jest ten sam: własne pary klatek w miejscach i jakościach z briefu, których autor nie pokazał, także w ruchu kamery, na granicy zasięgu kreski i przy sylwetce na tle nieba, oraz czy próg porównania nie jest za luźny; (2) czy tabela kosztu zgadza się z kodem shaderów (policz odczyty sam na dwóch przebiegach); (3) czy skrót nie zależy od zachowania jednej karty (filtrowanie, precyzja mediump, format celu, utrata kontekstu, zmiana rozmiaru okna); (4) czy ?koszt=karta dalej mówi prawdę; (5) własne mutacje, najwyżej 10, których autor nie zrobił; (6) prostotę i opis PR bez fałszywych zdań. Wynik „nic nie wchodzi, sama tabela” przyjmij, jeżeli jest uczciwie uzasadniony. Bramek autora nie powtarzaj, czytaj ich wyniki. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez uwag blokujących.`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, hist }
}
