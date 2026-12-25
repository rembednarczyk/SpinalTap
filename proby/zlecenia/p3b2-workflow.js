export const meta = { name: 'adr0143-p3b2-glebia', description: 'Nadbudowy z głębią okien jak fasady i gęste kurtyny neonów według wizji; niezależna ocena obrazu i kodu', phases: [{ title: 'Budowa' }, { title: 'Ocena' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/glebia'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const O = { type: 'object', required: ['oceny', 'uwagi', 'opis'], properties: { oceny: { type: 'object', required: ['glebia_okien_nadbudow', 'glebia_i_sylwetka', 'okno_nadbudowy_obok_okna_fasady', 'sciany_i_konstrukcja', 'kurtyny_neonow', 'czytelnosc_koron', 'dzien', 'zgodnosc_ze_wzorem'], additionalProperties: { type: 'number' } }, uwagi: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy, limit bramek co najmniej 3500 s. Bez pusha. Procesy zatrzymuj tylko po własnym PID. Usuń swój dist po zdjęciach.'
const build = (n, x) => agent(`Wykonaj brief z pliku ${S}/brief-0143-p3b2.md. ${RES} Nie kończ, dopóki każda bramka nie da wyniku. ${x}`, { label: `budowa ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const obraz = (n, r, x) => agent(`Oceń niezależnie obraz nadbudów i kurtyn neonów z ${W} (tylko odczyt). Najpierw obejrzyj wzór użytkownika ${S}/gen22/nadbudowy/wzor-uzytkownika.png i stan sprzed zmiany ${S}/pm/p3b/glebia-porownanie.png, potem zrób własne kadry w grze (?look=full,elewacje na gałęzi feat/adr0143-p1b-mrok, czyli przed, i w worktree, czyli po; noc w deszczu i dzień; z ulicy, z 20 m, z 50 m, z dachu naprzeciw; wszystkie dziewięć domów; dwa kadry z okiem przesuniętym o 0,5 m, żeby zobaczyć przesunięcie wnętrza) i arkusz wzór, przed, po. Użytkownik napisał: „Nadbudowy i okna w nich chyba potrzebują tego samego efektu głębi który zyskały fasady - poprawny wzorzec widać na wizji a u nas trochę jak płytka tekstura. Zgoda, że kurtyny neonów powinny być gęstsze - trzymamy się referencji wizji”. Najpierw napisz, co widzisz, potem przeczytaj warunki z ${S}/brief-0143-p3b2.md. Oceny 1-10, cel 8. Wypisz każdą różnicę między grą a wzorem, także drobną, i do każdej podaj co, gdzie i jak poprawić; nie pytaj, czy jest lepiej niż przedtem, tylko czy jest jak we wzorze. Karta liczb: ${S}/karta-wizji.md. Kodu nie zmieniaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `obraz ${n}`, phase: 'Ocena', schema: O })
const kod = (n, r, x) => agent(`Zweryfikuj niezależnie kod P3b-2 z ${W} (brief ${S}/brief-0143-p3b2.md, „Warunki przyjęcia”; worktree tylko do odczytu). Własny pomiar paralaksy obok okna fasady, prześwitu kurtyn nad jezdnią i zgodności z niskimi patrolami dronów, bilans wierzchołków i wywołań rysowania, migotanie w ruchu, przejście bliskie/dalekie, 0 różnych pikseli bez parametru, wyciszenie przy miejscach pamięci, własne mutacje w obie strony. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kod ${n}`, phase: 'Ocena', schema: V, agentType: 'change-verifier' })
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
