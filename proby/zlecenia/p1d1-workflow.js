export const meta = { name: 'adr0143-p1d-farba', description: 'Farba i kolor całego kadru jak w wizji, postacie zostają czyste; niezależna ocena obrazu i kodu', phases: [{ title: 'Budowa' }, { title: 'Ocena' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/farba'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const O = { type: 'object', required: ['oceny', 'uwagi', 'opis'], properties: { oceny: { type: 'object', required: ['plama_farby', 'kolor_cieni_i_swiatel', 'kontrast_kadru', 'ostrosc_tuszu', 'postacie_bez_zmian', 'spokoj_w_ruchu', 'dzien', 'zgodnosc_z_wizja'], additionalProperties: { type: 'number' } }, uwagi: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Usuń swój dist po zdjęciach.'
const build = (n, x) => agent(`Wykonaj PR P1d-1 (farba i kolor) z briefu ${S}/brief-0143-p1d.md; P1d-2 nie ruszaj. Przenieś wzory i liczby z ${S}/karta-wizji.md i ${S}/wizja/src/variants/pelna-moc/post.js (bloki „gwasz” i „film”), nie projektuj od nowa. ${RES} Nie kończ, dopóki każda bramka nie da wyniku. ${x}`, { label: `budowa ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const obraz = (n, r, x) => agent(`Oceń niezależnie obraz farby i koloru z ${W} (tylko odczyt). Najpierw obejrzyj wizję ${S}/wizja/shots/pelna-moc-zdobienia.png, pelna-moc-prog.png, pelna-moc-dachy.png i pelna-moc-mega.png z tego katalogu, potem zrób własne kadry w grze z tych samych kamer (KADRY w ${S}/pm/lib.mjs): ?look=full,elewacje na gałęzi feat/adr0143-p1b-mrok, czyli przed, i w worktree, czyli po, noc w deszczu i dzień, dwie inne dzielnice, zbliżenie na postacie, seria klatek w marszu i w obrocie. Arkusz wizja, przed, po. Użytkownik chce trzymać się poziomu referencji, gra ma być od niej ciemniejsza, a postacie mają zostać dokładnie takie jak dziś. Najpierw napisz, co widzisz, potem przeczytaj warunki z ${S}/brief-0143-p1d.md. Oceny 1-10, cel 8. Wypisz każdą różnicę między grą a wizją, która należy do tego etapu, i podaj co, gdzie i jak poprawić; różnice z innych etapów (mokra ulica, światło neonów, bryły) wypisz osobno, bez wpływu na ocenę. Nie pytaj, czy jest lepiej niż przedtem, tylko czy jest jak w wizji. Kodu nie zmieniaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `obraz ${n}`, phase: 'Ocena', schema: O })
const kod = (n, r, x) => agent(`Zweryfikuj niezależnie kod P1d-1 z ${W} (brief ${S}/brief-0143-p1d.md, „Warunki przyjęcia”; worktree tylko do odczytu). Własny pomiar: piksele postaci, broni, napisów, HUD i skanera przed i po filtrze, udział cieni i kontrast sylwetek, pływanie farby w ruchu, przebiegi, pamięć i czas dla high, medium i low, działanie FlashLimiter i mniejszych efektów, zmiana jakości w trakcie gry, 0 różnych pikseli bez parametru, własne mutacje w obie strony. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kod ${n}`, phase: 'Ocena', schema: V, agentType: 'change-verifier' })
const zle = (o, k) => !k || !k.przyjete || !o || Object.values(o.oceny).some(v => v < 8)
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
