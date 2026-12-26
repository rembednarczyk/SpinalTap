async function x(){
const meta = {
  name: 'trzecia-klatka-c1',
  description: 'Płynność na telefonie: trzecia klatka w locie i tanie puste odświeżenia; niezależna kontrola',
  phases: [{ title: 'Budowa' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/klatki'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = null
for (let i = 1; i <= 3; i++) {
  const r = await agent(`Robisz etap C1 odchudzania klatki w Seki Senshi. Pracujesz tylko w ${W}. Zlecenie: ${S}/brief-c1.md (przeczytaj całe), zasady: ${S}/brief-rules.md.${uwagi ? `\nTo runda ${i}. Niezależna kontrola nie przyjęła poprzedniej wersji. Napraw uwagi blokujące, resztę według rozsądku i proporcji; z każdą się rozlicz:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${hist.at(-1).r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 2000 znaków po polsku.`, { label: `budowa ${i}`, phase: 'Budowa' })
  const v = await agent(`Niezależnie sprawdzasz zmianę w Seki Senshi i szukasz powodów, by jej nie przyjąć. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-c1.md, zasady: ${S}/brief-rules.md. Raport autora traktuj jako twierdzenia do sprawdzenia:\n${r}\n\nSprawdź: (1) czy na wolnej karcie (SwiftShader, 500 ms na klatkę) wraca G-029: kolejka, zawieszony klik, ekran ładowania i e2e w CI; (2) czy reguła wyboru dwóch i trzech klatek nie przełącza się w kółko i nie zostaje na złej wartości po utracie kontekstu, powrocie z tła albo długim przestoju; (3) czy opóźnienie sterowania w raporcie jest policzone uczciwie; (4) czy pomiar ?koszt=karta mówi prawdę przy nowym domyślnym zachowaniu; (5) własne mutacje, najwyżej 10, których autor nie zrobił; (6) prostotę i opis PR bez fałszywych zdań. Bramek autora nie powtarzaj, czytaj ich wyniki. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez uwag blokujących.`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, hist }
}
