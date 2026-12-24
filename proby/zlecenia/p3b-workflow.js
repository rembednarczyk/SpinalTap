export const meta = { name: 'adr0143-p3b-nadbudowy', description: 'Nadbudowy 2077 na dziewięciu domach przy klinice, niezależna ocena obrazu i kodu', phases: [{ title: 'Budowa' }, { title: 'Ocena' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/nadbudowy'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const O = { type: 'object', required: ['oceny', 'uwagi', 'opis'], properties: { oceny: { type: 'object', required: ['wpasowanie_w_dom', 'warstwowosc', 'glebia_i_sylwetka', 'serca_noca', 'dzien', 'roznorodnosc', 'klimat_wizji', 'wiarygodnosc_konstrukcji'], additionalProperties: { type: 'number' } }, uwagi: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Usuń swój dist po zdjęciach.'
const build = (n, x) => agent(`Wykonaj brief z pliku ${S}/gen22/nadbudowy/brief-budowa.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku. ${x}`, { label: `budowa ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const obraz = (n, r, x) => agent(`Oceń niezależnie obraz nadbudów z ${W} (tylko odczyt). Najpierw obejrzyj wzór: ${S}/gen22/nadbudowy/wzor-uzytkownika.png i ark-noc-po.png obok, potem zrób własne kadry w grze (?look=full,elewacje, noc i dzień, ulica z uniesionym wzrokiem, dach, 20 i 50 m) i arkusz przed i po. Użytkownik chce nadbudów wpasowanych w dom, także przytłaczających, warstwowych jak na wzorze; dawne były nieforemnymi nakładkami brył. Najpierw napisz, co widzisz, potem przeczytaj warunki 7-11 z ${S}/gen22/nadbudowy/brief-budowa.md. Oceny 1-10, próg 7. Do ocen poniżej 8 podaj co, gdzie i jak poprawić. Kodu nie zmieniaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `obraz ${n}`, phase: 'Ocena', schema: O })
const kod = (n, r, x) => agent(`Zweryfikuj niezależnie kod P3b z ${W} (brief ${S}/gen22/nadbudowy/brief-budowa.md, „Testy i mutacje” i „Warunki przyjęcia” 1-9 i 12; worktree tylko do odczytu). Własna kontrola podpór i wysięgów na zapisanej geometrii, własne mutacje w obie strony, liczba trójkątów i wywołań, 0 różnych pikseli bez parametru, brak kolizji z koronami P3a-2 i zabytkami. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kod ${n}`, phase: 'Ocena', schema: V, agentType: 'change-verifier' })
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
