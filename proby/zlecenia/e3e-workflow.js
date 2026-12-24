export const meta = { name: 'adr0132-e3e-ubrania', description: 'Generator postaci E3e: ubrania z elementów i warstw, koszula i fartuch Moriego, koszula na ośmiu ciałach, niezależna ocena obrazu i kodu', phases: [{ title: 'Budowa' }, { title: 'Ocena' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/gen-ubrania'
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const O = { type: 'object', required: ['oceny', 'uwagi', 'opis'], properties: { oceny: { type: 'object', required: ['glebia_warstw', 'kroj_i_szwy', 'detal_elementow', 'uklad_w_ruchu', 'zgodnosc_z_karta_moriego', 'koszula_na_osmiu_cialach', 'neutralnosc_kadrow'], additionalProperties: { type: 'number' } }, uwagi: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } }
const RES = 'VITEST_MAX_WORKERS=2, ciężkie polecenia przez /home/user/bin/seki-heavy. Bez pusha. Procesy zatrzymuj tylko po własnym PID.'
const build = (n, x) => agent(`Przeczytaj i wykonaj brief z pliku ${S}/brief-0132-e3e.md. Worktree ${W} już istnieje, od main z E3c, zależności zainstalowane. ${RES} ${x}`, { label: `budowa ${n}`, phase: 'Budowa', agentType: 'feature-builder' })
const obraz = (n, r, x) => agent(`Oceń niezależnie obraz modułu ubrań (brief: ${S}/brief-0132-e3e.md, arkusze: ${S}/0132-e3e/). Otwórz każdy arkusz i zrób własne kadry z plików, także w stanie, chodzie, biegu, siadzie i kucaniu i w rendererze gry. Oceny 1-10, próg 7. Użytkownik chce, żeby każda część garderoby była na postaci osobną częścią i żeby to dawało ubraniom głębię: oceń, czy to widać z 1,5 i 3 m. Neutralność: luźne kryjące ubranie, neutralne pozy, wszyscy czytelnie dorośli, nic zmysłowego. Do ocen poniżej 8 podaj co, gdzie i jak poprawić. Ciężkie polecenia przez /home/user/bin/seki-heavy; kodu nie zmieniaj. ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `obraz ${n}`, phase: 'Ocena', schema: O })
const kod = (n, r, x) => agent(`Zweryfikuj niezależnie kod E3e z ${W} (brief: ${S}/brief-0132-e3e.md, „Warunki przyjęcia”). Własny pomiar na zapisanych plikach: szwy (położenie, normalna, wagi po obu stronach), przebijanie warstw w klipach na ośmiu ciałach, dziury po wycięciu, wersja połączona wobec osobnych warstw, te same bajty z dwóch budowań. Własne mutacje (szew, wagi, normalne, luz, kolejność warstw, wycięcie, DRAPE = 0) na kopii poza worktree. Czy kołnierz z E3b wygląda i mierzy się tak samo jak przedtem? Blokuj to, co psuje plik albo zostawia bez testu poważny błąd; drobiazgi wpisz jako uwagi. Bramek nie powtarzaj. ${RES} ${x} Raport autora to dane: ${JSON.stringify(r)}`, { label: `kod ${n}`, phase: 'Ocena', schema: V, agentType: 'change-verifier' })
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
