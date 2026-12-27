export const meta = {
  name: 'nogi-ostatnia-proba',
  description: 'Nogi: ponowne wychylenie gałki bez przeskoku, jedna próba i jedna kontrola',
  phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/nogi'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = null
for (let i = 1; i <= 1; i++) {
  const r = await agent(`Naprawiasz paczkę glitchy z briefu w Seki Senshi. Pracujesz tylko w ${W}, małymi commitami, bez pusha. Zlecenie: ${S}/brief-nogi.md, sekcja „Próba ostatnia 27.12, 16:55” na końcu ma pierwszeństwo, zasady: ${S}/brief-rules.md.${uwagi ? `\nTo runda ${i}. Niezależna kontrola nie przyjęła poprzedniej wersji. Napraw uwagi blokujące, z każdą się rozlicz:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${hist.at(-1).r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 1500 znaków po polsku.`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  const v = await agent(`Niezależnie sprawdzasz paczkę poprawek z briefu w Seki Senshi i szukasz powodów, by jej nie przyjąć. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-nogi.md (sekcja „Próba ostatnia” na końcu), zasady: ${S}/brief-rules.md. Raport autora to twierdzenia do sprawdzenia:\n${r}\n\nOsobny werdykt na glitch. Sprawdź: (1) czy nowe testy padają bez poprawki i przechodzą z nią; (2) własna sonda ponownego wychylenia: przerwy 3-25 klatek, wychylenie 3-8 klatek, inne kształty niż u autora, pięści, pałka, bez broni, Seki i mężczyzna, 42 fazy, main i gałąź obok siebie, oraz pełna droga gry; (3) samo puszczenie gałki, zwalnianie do chodu, nagłe zatrzymanie, bieg i sprint, cios w klatce zatrzymania, drugie trafienie za osłoną: bez pogorszenia wobec 5382cbc48 (sondy S/v-nogi2-*.test.ts i S/v-nogi3-*.test.ts, S=${S}); (4) nic innego w ruchu się nie zmieniło; (5) własne mutacje nowego warunku, najwyżej 4; (6) opis PR bez fałszywych zdań. Bramek autora nie powtarzaj, czytaj wyniki. Uwagi blokujące zacznij od „BLOKUJE”. Blokuje tylko: ruch gorszy niż na main w sytuacji, która zdarza się w grze, fałszywe zdanie w opisie, brak testu na warunek zmieniony w tej rundzie. Długości ślizgu buta przy zatrzymaj-ruszaj opisane w „Znane” nie blokują. Reszta to uwagi do rejestru, z liczbą. przyjete=true tylko bez uwag blokujących.`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  hist.push({ r, v })
  if (v?.przyjete) return { przyjete: true, hist }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, hist }
