export const meta = { name: 'adr0132-e3c-cialo', description: 'Generator postaci E3c: parametry ciała dorosłych, osiem ciał z jednego kodu, niezależna ocena obrazu i kodu', phases: [{ title: 'Budowa' }, { title: 'Ocena' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/gen-cialo'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const O = { type: 'object', required: ['oceny', 'uwagi', 'opis'], properties: { oceny: { type: 'object', additionalProperties: { type: 'number' } }, uwagi: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy. Bez pusha.'
const build = (n, x) => agent(`Przeczytaj i wykonaj brief z pliku ${S}/brief-0132-e3c.md. ${RES} ${x}`, { label: `budowa ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const obraz = (n, r, x) => agent(`Oceń niezależnie osiem dorosłych ciał z generatora (brief: ${S}/brief-0132-e3c.md, arkusze: ${S}/0132-e3c/). Otwórz każdy arkusz i zrób własne kadry z plików. Oceny 1-10, próg 7, klucze: naturalne_proporcje, roznorodnosc_osmiu, wiek_i_postawa, stawy_w_ruchu, ubranie_na_ciele, brak_wad_siatki, neutralnosc_kadrow. Ostatni punkt: zwykłe ubranie, neutralna poza, wszyscy czytelnie dorośli, nic zmysłowego. Do ocen poniżej 8 podaj co, gdzie i jak poprawić. Ciężkie polecenia przez /home/user/bin/seki-heavy; kodu nie zmieniaj. ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `obraz ${n}`, phase: 'Ocena', schema: O })
const kod = (n, r, x) => agent(`Zweryfikuj niezależnie kod E3c z ${W} (brief: ${S}/brief-0132-e3c.md, „Warunki przyjęcia”). Własny pomiar obwodów na zapisanych plikach, własne mutacje wag, normalnych, macierzy wiązań, pola ubrania i blokady wieku na kopii poza worktree, te same bajty z dwóch budowań, skrajne karty w klipach. Blokuj to, co psuje plik albo zostawia bez testu poważny błąd; drobiazgi wpisz jako uwagi. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kod ${n}`, phase: 'Ocena', schema: V, agentType: 'change-verifier' })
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
