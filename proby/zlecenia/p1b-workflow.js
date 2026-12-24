export const meta = { name: 'adr0143-p1b-mrok', description: 'Mrok w mieście za ?look=: wyspy światła na ulicy, ciemne piętra i niebo; niezależna ocena obrazu i kodu', phases: [{ title: 'Budowa' }, { title: 'Ocena' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/mrok'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const O = { type: 'object', required: ['oceny', 'uwagi', 'opis'], properties: { oceny: { type: 'object', required: ['mrok_1_ulica', 'mrok_2_pietra_dachy_niebo', 'wyspy_swiatla', 'glebia_i_sylwetka', 'czytelnosc_postaci_i_drzwi', 'dzien', 'rozne_dzielnice', 'klimat_wizji'], additionalProperties: { type: 'number' } }, uwagi: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Usuń swój dist po zdjęciach.'
const build = (n, x) => agent(`Wykonaj brief z pliku ${S}/brief-0143-p1b.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku. ${x}`, { label: `budowa ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const obraz = (n, r, x) => agent(`Oceń niezależnie obraz etapu „mrok” z ${W} (tylko odczyt). Najpierw obejrzyj wzór ${S}/wizja/shots/mrok/ark-mrok.png, potem zrób własne kadry w grze (?look=full i ?look=full bez mroku, oraz gra bez parametru; noc w deszczu i dzień, cztery dzielnice, z oczu gracza, z dachu i z daleka; postacie z 5, 15 i 30 m w najciemniejszym miejscu) i arkusz przed i po. Użytkownik chce ulicy i parterów jak „mrok 1”, a pięter, dachów i nieba jak „mrok 2”, przy czytelnej rozgrywce. Najpierw napisz, co widzisz, potem przeczytaj warunki z ${S}/brief-0143-p1b.md. Oceny 1-10, próg 7. Do ocen poniżej 8 podaj co, gdzie i jak poprawić. Kodu nie zmieniaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `obraz ${n}`, phase: 'Ocena', schema: O })
const kod = (n, r, x) => agent(`Zweryfikuj niezależnie kod P1b z ${W} (brief ${S}/brief-0143-p1b.md, „Warunki przyjęcia”; worktree tylko do odczytu). Własny pomiar udziału cieni i neonu, kontrastu sylwetek i hełmu Bramy, własne mutacje w obie strony, liczba wywołań rysowania, 0 różnych pikseli bez parametru, wnętrza bez zmian, brak migotania. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kod ${n}`, phase: 'Ocena', schema: V, agentType: 'change-verifier' })
const zle = (o, k) => !k || !k.przyjete || !o || Object.values(o.oceny).some(v => v < 7)
let r = await build(1, '')
let [o, k] = await parallel([() => obraz(1, r, ''), () => kod(1, r, '')])
const hist = [{ o, k }]
for (let i = 2; i <= 3 && zle(o, k); i++) {
  r = await build(i, `Praca już istnieje; popraw ją według ocen, zaczynając od najniższych. Obraz: ${JSON.stringify(o)}. Kod: ${JSON.stringify(k)}.`)
  const ex = `To kolejna ocena po poprawkach; poprzednie uwagi: ${JSON.stringify({ o, k })}. Oceniaj od nowa.`
  ;[o, k] = await parallel([() => obraz(i, r, ex), () => kod(i, r, ex)])
  hist.push({ o, k })
}
return { r, hist }
