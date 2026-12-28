async function x(){
const meta = {
  name: 'pas-ruchu',
  description: 'Drzewa, słupy i zaparkowane auta w pasie ruchu: pomiar całej mapy, reguła, strażnik; kurator topografii i niezależna kontrola',
  phases: [{ title: 'Naprawa' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/pas'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const hist = []
let uwagi = null
for (let i = 1; i <= 2; i++) {
  const r = await agent(`Naprawiasz paczkę glitchy z briefu w Seki Senshi. Pracujesz tylko w ${W}, małymi commitami, bez pusha. Zlecenie: ${S}/brief-pas.md (przeczytaj całe), zasady: ${S}/brief-rules.md.${uwagi ? `\nTo runda ${i}. Kontrola nie przyjęła poprzedniej wersji. Napraw uwagi blokujące, z każdą się rozlicz:\n- ${uwagi.join('\n- ')}\nPoprzedni raport:\n${hist.at(-1).r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 1500 znaków po polsku.`, { label: `naprawa ${i}`, phase: 'Naprawa', agentType: 'glitch-fixer' })
  const [k, v] = await parallel([
    () => agent(`Przejrzyj jako kurator topografii Lublina różnicę gałęzi fix/pas-ruchu w ${W} wobec origin/main (tylko odczyt, niczego nie zmieniaj). Zlecenie: ${S}/brief-pas.md. Raport autora to twierdzenia do sprawdzenia:\n${r}\n\nCzy każde przesunięte drzewo, auto, oś albo szerokość jezdni zgadza się ze źródłem (OSM, ortofoto, NMT) lepiej niż przed zmianą albo jest zapisanym odstępstwem? Czy zabytki i obrysy są nietknięte, a wpisy w docs/topografia.md prawdziwe? Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez nich.`, { label: `kurator ${i}`, phase: 'Kontrola', schema: V, agentType: 'topography-curator' }),
    () => agent(`Niezależnie sprawdzasz paczkę poprawek z briefu w Seki Senshi i szukasz powodów, by jej nie przyjąć. Worktree autora ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). Zlecenie: ${S}/brief-pas.md, zasady: ${S}/brief-rules.md. Raport autora to twierdzenia do sprawdzenia:\n${r}\n\nOsobny werdykt na glitch. Sprawdź: (1) czy test pada bez poprawki i przechodzi z nią; (2) własny pomiar odstępu osi pasów od przeszkód na całej mapie, inną drogą niż autor; (3) przejazd radiowozu i zwykłego ruchu na ziarnach, których autor nie pokazał, w poprawionych miejscach i w trzech innych; (4) czy id obiektów mapy i zapisy gry są nietknięte, a złote hashe zmieniły się tylko z podanego powodu; (5) własne mutacje, najwyżej 8; (6) opis PR bez fałszywych zdań. Bramek autora nie powtarzaj, czytaj wyniki. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez uwag blokujących.`, { label: `kontrola ${i}`, phase: 'Kontrola', schema: V, agentType: 'change-verifier' }),
  ])
  hist.push({ r, k, v })
  if (k?.przyjete && v?.przyjete) return { przyjete: true, hist }
  uwagi = [...(k?.uwagi ?? ['Kurator nie oddał wyniku.']), ...(v?.uwagi ?? ['Kontrola nie oddała wyniku.'])]
}
return { przyjete: false, hist }
}
