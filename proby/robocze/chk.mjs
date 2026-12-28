async function x(){
const meta = {
  name: 'interfejs-po-bledzie',
  description: 'Interfejs przeżywa własny błąd, autozapis po błędzie, karta w niskim oknie i reszta strzałek; niezależna kontrola',
  phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/interfejs'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = null
for (let i = 1; i <= 2; i++) {
  const r = await agent(`Naprawiasz paczkę glitchy z briefu w Seki Senshi. Pracujesz tylko w ${W}, małymi commitami, bez pusha. Zlecenie: ${S}/brief-interfejs.md (przeczytaj całe), zasady: ${S}/brief-rules.md.${uwagi ? `\nTo runda ${i}. Kontrola nie przyjęła poprzedniej wersji. Napraw uwagi blokujące, z każdą się rozlicz:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${hist.at(-1).r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 1500 znaków po polsku.`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  const v = await agent(`Niezależnie sprawdzasz paczkę poprawek z briefu w Seki Senshi i szukasz powodów, by jej nie przyjąć. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-interfejs.md, zasady: ${S}/brief-rules.md. Raport autora to twierdzenia do sprawdzenia:\n${r}\n\nOsobny werdykt na glitch. Sprawdź: (1) czy test pada bez poprawki i przechodzi z nią; (2) w prawdziwej przeglądarce błąd w innych częściach interfejsu niż pokazał autor: czy reszta żyje, fokus, wskaźnik myszy i pauza wracają, menu pauzy i okno zatrzymania są osiągalne klawiaturą, padem (zdarzenia) i dotykiem, nic się nie zapętla; (3) autozapis po ukryciu strony, po poleceniu przerwanym w połowie i po nowej grze: porównaj treść zapisu przed i po; (4) karta rozliczenia w trzech niskich rozmiarach i w układzie dotykowym, zrzuty obejrzyj; zwykłe okna bez błędu działają jak przedtem; (5) własne mutacje, najwyżej 8; (6) opis PR bez fałszywych zdań. Bramek autora nie powtarzaj, czytaj wyniki. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez uwag blokujących.`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, hist }
}
