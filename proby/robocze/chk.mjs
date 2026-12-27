async function x(){
const meta = {
  name: 'breach-pad-liczby',
  description: 'Breach Protocol na padzie i klawiaturze, liczby w języku gracza; niezależna kontrola',
  phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/breach'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = null
for (let i = 1; i <= 2; i++) {
  const r = await agent(`Naprawiasz paczkę trzech glitchy w Seki Senshi. Pracujesz tylko w ${W}, małymi commitami, bez pusha. Zlecenie: ${S}/brief-breach.md (przeczytaj całe), zasady: ${S}/brief-rules.md.${uwagi ? `\nTo runda ${i}. Niezależna kontrola nie przyjęła poprzedniej wersji. Napraw uwagi blokujące, z każdą się rozlicz:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${hist.at(-1).r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 1500 znaków po polsku.`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  const v = await agent(`Niezależnie sprawdzasz paczkę trzech poprawek w Seki Senshi i szukasz powodów, by jej nie przyjąć. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-breach.md, zasady: ${S}/brief-rules.md. Raport autora to twierdzenia do sprawdzenia:\n${r}\n\nOsobny werdykt na glitch. Sprawdź: (1) czy test pada bez poprawki i przechodzi z nią; (2) własna sonda: rozegraj Breach samymi klawiszami i samym padem na co najmniej 20 ziarnach i różnych zestawach programów, do końca i z przerwaniem w połowie; w każdym kroku fokus musi stać na czymś, co da się nacisnąć, a wynik ma być ten sam co przy myszy; (3) czy B i Escape działają dokładnie raz: nie otwierają pauzy, nie zamykają czegoś pod spodem, a klawisz trzymany w chwili otwarcia nie zamyka panelu; czy jedno przypadkowe A po otwarciu nie kończy hakowania; mysz i dotyk bez zmian; (4) liczby w obu językach, także po zmianie języka w trakcie gry, wartości 0, tysiące i ujemne; własny przegląd tekstów dla gracza w poszukiwaniu pominiętych miejsc; czy testy e2e nie czekają na stary zapis; (5) własne mutacje, najwyżej 8; (6) opis PR bez fałszywych zdań. Bramek autora nie powtarzaj, czytaj wyniki. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez uwag blokujących.`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, hist }
}
