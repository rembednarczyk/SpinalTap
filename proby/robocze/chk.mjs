async function x(){
const meta = {
  name: 'postacie-drobne-koniec',
  description: 'Domknięcie drobnych wad postaci: telefon przy pisaniu w dłoni, rozmowa jak dotąd; wąska niezależna kontrola',
  phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/postacie-drobne'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
let uwagi = null, r = null, v = null
for (let i = 1; i <= 2; i++) {
  r = await agent(`Domykasz paczkę poprawek postaci w Seki Senshi. Pracujesz tylko w ${W}, małymi commitami, bez pusha. Zlecenie: ${S}/brief-postacie-drobne.md, robisz TYLKO punkty z „Dopisek 28.12: runda domykająca”; zasady: ${S}/brief-rules.md. Reszta paczki jest przyjęta, nie zmieniaj jej.${uwagi ? `\nKontrola nie przyjęła poprzedniej wersji, rozlicz się z każdą uwagą blokującą:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 1200 znaków po polsku.`, { label: `domknięcie ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  v = await agent(`Wąska niezależna kontrola domknięcia paczki poprawek postaci w Seki Senshi. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-postacie-drobne.md, dopisek „runda domykająca”. Wcześniej przyjęte (commit 8e6783edd): G-2012, G-2014, G-2033, G-2034 i telefon przy pisaniu; nie sprawdzaj ich od nowa, tylko potwierdź różnicą kodu, że nic w nich się nie zmieniło. Sprawdź: (1) w rozmowie telefon, palce i ramiona są takie jak na origin/main, liczbowo na obsadzie w obu klipach; (2) pisanie takie jak w 8e6783edd; (3) przejścia pisanie, rozmowa, brak czynności i powrót modelu do puli bez skoku i bez telefonu zostającego w złym miejscu; (4) testy naprawdę tego pilnują: najwyżej 5 własnych mutacji; (5) nie został martwy kod; (6) opis PR ${S}/pr-postacie-drobne.md i changelog.d bez fałszywych zdań. Raport autora to twierdzenia do sprawdzenia:\n${r}\nBramek nie powtarzaj, czytaj wyniki. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez nich.`, { label: `kontrola domknięcia ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' })
  if (v?.przyjete) return { przyjete: true, r, v }
  uwagi = v?.uwagi ?? ['Kontrola nie oddała wyniku; sprawdź pracę sam jeszcze raz.']
}
return { przyjete: false, r, v }
}
