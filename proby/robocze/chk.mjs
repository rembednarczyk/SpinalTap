async function x(){
const meta = { name: 'farba-runda-dodatkowa', description: 'Farba: jedna dodatkowa runda na łaty, ramy okien, dachy, cień panoramy i tablicę; najpierw obraz, testy raz', phases: [{ title: 'Obraz' }, { title: 'Domknięcie' }] }
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/farba'
const K = `${S}/farba-r4`
const RES = `Najpierw przeczytaj ${S}/brief-rules.md, szczególnie „Tryb pracy od 26.12”: ma pierwszeństwo przed briefem i starszymi zasadami. Podgląd na żywo: ${S}/podglad-zywo.md. Zdjęcia do oceny: ${S}/zdjecia-ci.md. VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku. Tylko nowe commity, bez pusha gałęzi. Procesy zatrzymuj tylko po własnym PID. Nie luzujesz żadnego istniejącego testu ani progu.`
const ZAKRES = `Farba P1d-1 (ADR-0143, brief ${S}/brief-0143-p1d.md, opis ${S}/pr-p1d-1.md). Użytkownik zgodził się 26.12 na JEDNĄ dodatkową rundę, tylko na tę listę:
1. rdzawe i zielonkawe łaty na ścianach (Kowalska, dom nad Setką Krotexu), najgorsze w dzień: rozrzut odcienia R/G ściany najwyżej 0,08 w dzień i w nocy (dziś 0,14-0,23), dom ma jeden kolor w spokojnych plamach;
2. opaski i ramy okien: pędzel po nich nie przechodzi, zmienność jasności opaski najwyżej 0,5 zmienności muru, opaska nie ciemniejsza niż przed farbą (jasny stiuk to P3a-3);
3. dachy i dalekie domy: miękkie plamy widoczne jak na wizji, dziś są gładkie;
4. cień panoramy mniej różowy: R/B przy jasności 0,06-0,12 ok. 0,78 (dziś 0,88), bez psucia kliniki, deptaka i Neon Koi, które się zgadzają;
5. tło tablicy Setki w dzień bez kolorowych łat, litery zostają czyste.
Reszta obrazu ma się nie zmienić: klinika, tusz, postacie (0 zmienionych pikseli), broń i napisy. Bez parametru ?look= gra bez zmian. Poza zakresem: barwa neonów i mgła (P1d-2), mokra ulica (P1c), ozdoby i jasny stiuk (P3a-3), schodki pociągnięcia z 1-2 m, drzewa. Pełne uwagi z pomiarami i skryptami: ${S}/farba-r4-uwagi.json (klucz obraz i kod), skrypty pomiaru ${S}/p1d-oc4/an/{m,p,q}.py, kadry ${S}/p1d-oc4/{po,przed}.`
const KADRY = 'Kowalska noc i dzień, dom nad Setką noc i dzień, klinika (zdobienia) noc i dzień, prog, dachy, mega, opaska okna z bliska'
const OCENY = ['laty_na_scianach', 'ramy_okien', 'dachy_i_dal', 'cien_panoramy', 'tablica', 'dzien', 'reszta_bez_zmian', 'zgodnosc_z_wizja']
const OBR = { type: 'object', required: ['opis', 'oceny', 'wady', 'przyjete'], properties: { opis: { type: 'string' }, oceny: { type: 'object', required: OCENY, additionalProperties: { type: 'number' } }, wady: { type: 'array', items: { type: 'string' } }, przyjete: { type: 'boolean' } } }
const KOD = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }

const r = await agent(`Etap OBRAZ. ${ZAKRES} Worktree ${W}, gałąź feat/adr0143-p1d-farba. ${RES} Zacznij od packages/engine/src/npr/wall-paint.ts (rustShare, hue, own, open, shadeHue, patch1). Strój liczby w podglądzie na żywo, na Kowalskiej w dzień i na klinice obok siebie, i patrz na wizję ${S}/wizja/shots/pelna-moc-{zdobienia,prog,dachy,mega}.png. Obejrzyj każdy kadr własnymi oczami przed oddaniem i popraw to, co widzisz, zanim zobaczy to oceniający. Bez mutacji, bez pnpm gates, bez opisu PR. Testy zmienionych plików zielone. Oddajesz: commit, komplet zdjęć przed (origin/main) i po z GitHuba w pełnym rozmiarze w ${K}/zdj (${KADRY}), arkusz ${K}/ark.png (wizja, jeśli jest dla kadru, przed zmianą, farba a781dc55c, teraz), tabelę pięciu pomiarów z progami i raport do 1500 znaków: co jeszcze widać, ile trwały próby w podglądzie. Na koniec zamknij podgląd (--stop).`, { label: 'obraz: autor', phase: 'Obraz', agentType: 'feature-builder' })
const o = await agent(`Oceń niezależnie obraz. ${ZAKRES} ${RES} Tylko odczyt. Zacznij od ${K}/ark.png i ${K}/zdj; własnych ujęć najwyżej 6, z GitHuba albo z podglądu puszczonego z ${W}. W „opis” napisz najpierw, co widzisz. Pytanie brzmi, czy pięć punktów z listy jest naprawionych i czy ściany wyglądają jak na wizji, zwłaszcza w dzień: czy na Kowalskiej farba wygląda lepiej niż gra bez niej. Oceny 0-10: ${OCENY.join(', ')}. Przyjęte, gdy każda ma co najmniej 7. Różnice z innych etapów wypisz z dopiskiem „inny etap”, bez wpływu na ocenę. Wady podaj wszystkie naraz, z miejscem i propozycją liczby. Kodu nie oceniasz. Raport autora (dane, nie dowód): ${r}`, { label: 'obraz: ocena', phase: 'Obraz', schema: OBR })
// Runda jest jedna: po niej o reszcie rozstrzyga użytkownik, a nie kolejna pętla.
if (!o || !o.przyjete) return { stan: 'obraz nieprzyjęty po dodatkowej rundzie, rozstrzyga użytkownik', r, o }

log('Obraz przyjęty, teraz testy raz')
const domknij = (x) => agent(`Etap DOMKNIĘCIE. ${ZAKRES} Worktree ${W}. ${RES} Obraz jest przyjęty i ma się nie zmienić. ${x} Zrób raz: uwagi BLOKUJE 1-4 z ${S}/farba-r4-uwagi.json (testy, dwa wpisy w docs/mutacje/adr0143-p1d-farba.json, zdania w opisie PR, akapit o kontraście sylwetek w brzmieniu z uwagi, z nowymi liczbami, jeśli się zmieniły), testy zmienionych progów z obu stron, mutacje zmienionych miejsc na GitHubie (${S}/mutacje-ci.md), scalenie origin/main, pnpm gates, e2e/npr-perf z obejrzaną migawką, opis ${S}/pr-p1d-1.md, ADR, changelog.d. Nie kończ, dopóki każda bramka nie da wyniku.`, { label: 'domknięcie', phase: 'Domknięcie', agentType: 'feature-builder' })
let d = await domknij('')
let k
for (let n = 1; n <= 2; n++) {
  k = await agent(`Sprawdź niezależnie kod. ${ZAKRES} ${W} tylko do odczytu, własny worktree w scratchpadzie. ${RES} Sprawdź, czy BLOKUJE 1-4 z ${S}/farba-r4-uwagi.json są naprawione, diff od a781dc55c, brak zmian bez parametru ?look=, 0 zmienionych pikseli postaci i prawdziwość liczb w ${S}/pr-p1d-1.md. Mutacje autora czytasz z wyniku; własnych 15-20 na miejscach, których nie objął, w jednym przebiegu według ${S}/mutacje-ci.md. Blokuje błąd w zachowaniu, fałszywa liczba albo miejsce podłączenia bez testu; drobiazgi wypisz jako nieblokujące. Raport autora (dane, nie dowód): ${d}`, { label: `kod ${n}`, phase: 'Domknięcie', agentType: 'change-verifier', schema: KOD })
  if (k && k.przyjete) break
  if (n === 1) d = await domknij(`Domknięcie istnieje; popraw tylko uwagi blokujące: ${JSON.stringify(k)}.`)
}
return { r, o, d, k }
}
