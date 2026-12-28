async function x(){
const meta = {
  name: 'postacie-drobne',
  description: 'Pięć drobnych wad wyglądu postaci: skaner i nakrycia głowy, czapka, telefon w dłoni, ubranie Seki; niezależna kontrola',
  phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/postacie-drobne'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = null
for (let i = 1; i <= 2; i++) {
  const r = await agent(`Naprawiasz paczkę glitchy z briefu w Seki Senshi. Pracujesz tylko w ${W}, małymi commitami, bez pusha. Zlecenie: ${S}/brief-postacie-drobne.md (przeczytaj całe), zasady: ${S}/brief-rules.md.${uwagi ? `\nTo runda ${i}. Niezależna kontrola nie przyjęła poprzedniej wersji. Napraw uwagi blokujące, z każdą się rozlicz:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${hist.at(-1).r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 1500 znaków po polsku.`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  const v = await agent(`Niezależnie sprawdzasz paczkę poprawek z briefu w Seki Senshi i szukasz powodów, by jej nie przyjąć. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-postacie-drobne.md, zasady: ${S}/brief-rules.md. Raport autora to twierdzenia do sprawdzenia:\n${r}\n\nOsobny werdykt na glitch. Sprawdź: (1) czy test pada bez poprawki i przechodzi z nią; (2) obejrzyj sam obrazy autora i zrób własne na postaci, której nie pokazał: skaner na wrogu w hełmie, w czapce i w chuście, włączony i wyłączony, także po powrocie modelu do puli; czapka na każdej głowie, która ją nosi; telefon w dłoni kobiety, mężczyzny i dziecka z dwóch stron; Seki od tyłu w kurtce Hebi; zmiana ubrania klatka po klatce; (3) ruch rąk i pozy bez zmian poza chwytem telefonu; (4) liczba rysowań i pamięć bez wzrostu przy wyłączonym skanerze; (5) własne mutacje, najwyżej 8; (6) opis PR bez fałszywych zdań. Bramek autora nie powtarzaj, czytaj wyniki. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez uwag blokujących.`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, hist }
}
