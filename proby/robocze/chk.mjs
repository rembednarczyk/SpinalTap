async function x(){
const meta = {
  name: 'karta-b1-auta-i-pomiar',
  description: 'Odchudzanie karty B1: zaparkowane auta bez pustych trójkątów i okno pomiaru dla kreski; niezależna kontrola',
  phases: [{ title: 'Budowa' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/karta'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = null
for (let i = 1; i <= 3; i++) {
  const r = await agent(`Budujesz etap B1 odchudzania karty w Seki Senshi, tylko w ${W}. Zlecenie: ${S}/brief-karta-b1.md (przeczytaj całe), zasady: ${S}/brief-rules.md.${uwagi ? `\nRunda ${i}. Kontrola nie przyjęła poprzedniej wersji. Napraw uwagi blokujące, z resztą się rozlicz:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${hist.at(-1).r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 2500 znaków po polsku.`, { label: `budowa ${i}`, phase: 'Budowa' })
  const v = await agent(`Niezależnie sprawdzasz zmianę w Seki Senshi i szukasz powodów, by jej nie przyjąć. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-karta-b1.md, zasady: ${S}/brief-rules.md. Raport autora to twierdzenia do sprawdzenia:\n${r}\n\nSprawdź: (1) czy żadne zaparkowane auto nie znika ani nie zostaje widmem: przejazd, przejście w pełny model z bliska, kradzież, zniszczenie, wczytanie zapisu, cień i poświata; (2) własny pomiar trójkątów i najdłuższej podmiany indeksów; (3) czy obraz się nie zmienił, na jednym własnym kadrze; (4) czy okna pomiaru naprawdę wyłączają to, co piszą, wracają do stanu wyjściowego i czy odpowiedź liczy się z właściwych okien; (5) własne mutacje, najwyżej 12, w miejscach, których autor nie objął; (6) opis PR, ADR i plan bez fałszywych zdań, bez obietnicy milisekund, których nikt nie zmierzył. Bramek autora nie powtarzaj. Uwagi blokujące zacznij od „BLOKUJE”; przyjete=true tylko bez nich.`, { label: `kontrola ${i}`, phase: 'Kontrola', agentType: 'change-verifier', schema: V })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, hist }
}
