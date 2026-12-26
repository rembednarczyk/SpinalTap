async function x(){
const meta = {
  name: 'arena-mechanik-krok-1',
  description: 'Arena mechanik, krok 1: próba w Node i wspólne wydzielenia w app bez zmiany gry; niezależna kontrola',
  phases: [{ title: 'Budowa' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/arena'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = null
for (let i = 1; i <= 3; i++) {
  const r = await agent(`Budujesz krok 1 areny mechanik w Seki Senshi. Pracujesz tylko w ${W}. Zlecenie: ${S}/brief-arena-1.md (przeczytaj całe), zasady: ${S}/brief-rules.md.${uwagi ? `\nTo runda ${i}. Niezależna kontrola nie przyjęła poprzedniej wersji. Napraw uwagi blokujące, resztę według rozsądku i proporcji; z każdą się rozlicz:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${hist.at(-1).r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 2500 znaków po polsku.`, { label: `budowa ${i}`, phase: 'Budowa' })
  const v = await agent(`Niezależnie sprawdzasz zmianę w Seki Senshi i szukasz powodów, by jej nie przyjąć. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-arena-1.md, zasady: ${S}/brief-rules.md. Raport autora traktuj jako twierdzenia do sprawdzenia:\n${r}\n\nSprawdź: (1) czy gra zachowuje się tak samo (przeczytaj cały diff do origin/main, porównaj kolejność wywołań i argumenty, start, wczytanie, porę dnia, tryby ?bench, ?koszt, ?tlum, reference); (2) czy test zgodności naprawdę pada po własnych mutacjach, najwyżej 12, których autor nie zrobił; (3) powtórz próbę areny w Node na własnym ziarnie; (4) czy wydzielenia są potrzebne arenie i nic nie weszło na zapas; (5) opis PR i ADR bez fałszywych zdań. Bramek autora nie powtarzaj, czytaj ich wyniki. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez uwag blokujących.`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, hist }
}
