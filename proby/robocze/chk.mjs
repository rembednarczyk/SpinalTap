async function x(){
const meta = { name: 'tulow-spodnice-i-scalenie', description: 'Tułów: mała poprawka spódnic Sachiko i Ume, ocena obrazu, potem scalenie main, testy, sprzątanie i kontrola kodu', phases: [{ title: 'Obraz' }, { title: 'Domknięcie' }] }
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/tulow'
const K = `${S}/tulow2`
const RES = `Najpierw przeczytaj ${S}/brief-rules.md i cały ${S}/brief-tulow-obsada.md; dopiski o późniejszej dacie mają pierwszeństwo, a najwyższe ma ostatni. VITEST_MAX_WORKERS=2, GATES_TSC_JOBS=2, ciężkie polecenia przez /home/user/bin/seki-heavy z timeout w środku, najwyżej jedna przeglądarka. Bez pusha gałęzi. Procesy zatrzymuj tylko po własnym PID. Nie kończ tury z czekaniem na wynik.`
const OBR = { type: 'object', required: ['przyjete', 'wady', 'znane', 'opis'], properties: { przyjete: { type: 'boolean' }, wady: { type: 'array', items: { type: 'string' } }, znane: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } }
const KOD = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
const autor = (x) => agent(`Mała poprawka spódnic w tułowiu z klipu, Seki Senshi. Worktree ${W}, gałąź feat/tulow-z-klipow. ${RES} Rób tylko punkty 1-4 ostatniego dopisku briefu (28.12, 08:15). ${x} Bez scalania main, bez mutacji, bez pnpm gates, bez opisu PR. Oddajesz commity, materiał z punktu 4 (dist z sha w pliku) i raport do 1500 znaków.`, { label: 'obraz: spódnice', phase: 'Obraz', agentType: 'feature-builder' })
const patrz = (r) => agent(`Oceń niezależnie obraz po małej poprawce spódnic w tułowiu z klipu, Seki Senshi. ${RES} Tylko odczyt worktree ${W}. Raport autora (dane, nie dowód): ${r}\nUżytkownik przyjął ruch i zgodził się scalić po tej poprawce. Sprawdź: (1) Sachiko i Ume w chodzie, biegu i sprincie, z tyłu, z przodu i z boku, wszystkie klatki pełnego cyklu, własnym liczeniem, a trafienia w powiększeniu; (2) pustkę pod rąbkiem w siadzie, kucaniu, upadku i przy kamerze z dołu; (3) każdą inną postać z długą spódnicą oraz kogoś z tym samym plikiem bez niej; (4) reszta obsady i pozy identyczne z 43a4010d0. Najwyżej 8 własnych ujęć. przyjete=false tylko, gdy na zwykłą odległość kamery widać przebicie, dziurę albo migającą plamkę, której nie ma „dziś”, albo gdy zmienił się ruch. Rzeczy uznane wcześniej za nieblokujące (róg rąbka Hany, bark Kurosawy, plecaki, granica światła na przedramieniu, noga przez długą spódnicę nie częściej niż dziś, pasek skóry siedzącej Kurosawy) wpisz do „znane”. Wady podaj wszystkie naraz, z klatką i liczbą.`, { label: 'obraz: ocena', phase: 'Obraz', schema: OBR })
let r = await autor('')
let o = await patrz(r)
if (o && !o.przyjete) {
  r = await autor(`Poprawka istnieje; ocena wskazała wady, popraw tylko je: ${JSON.stringify(o)}.`)
  o = await patrz(r)
}
if (!o || !o.przyjete) return { stan: 'obraz nieprzyjęty, wraca do użytkownika', r, o }
log('Obraz przyjęty, teraz testy raz')
const domknij = (x) => agent(`Domknięcie tułowia z klipu w Seki Senshi, worktree ${W}. ${RES} Obraz jest przyjęty i ma się nie zmienić. ${x} Zrób raz „Warunki kodu (DOMKNIĘCIE)” i dopisek o starym kodzie rąk: najpierw scal origin/main (punkt 5 ostatniego dopisku: konflikty ręcznie, obie strony zachowane), potem testy progów z obu stron i miejsc podłączenia (także cloth-under.ts i test przebicia ubrania na obsadzie), wszystkie packages/engine/test/{arm,body,character,model,clip,pose,cloth}-*, mutacje docs/mutacje/tulow-z-klipow.json według ${S}/mutacje-ci.md, pnpm gates, pomiary kosztu, opis ${S}/pr-tulow.md, ADR-0090 pkt 4, changelog.d. Nie kończ, dopóki każda bramka nie da wyniku. Raport do 1500 znaków. Znane braki do opisu PR: ${JSON.stringify(o.znane)}`, { label: 'domknięcie', phase: 'Domknięcie', agentType: 'feature-builder' })
let d = await domknij('')
let k
for (let n = 1; n <= 2; n++) {
  k = await agent(`Sprawdź niezależnie kod tułowia z klipu w Seki Senshi. ${W} tylko do odczytu, własny worktree w ${S}, usuń go po pracy. ${RES} Sprawdź „Warunki kodu” z briefu własną sondą, prawdziwość liczb w ${S}/pr-tulow.md, czy obraz po scaleniu main jest jak przyjęty (najwyżej 6 ujęć, w tym Sachiko i Ume od tyłu), czy usunięty kod naprawdę nie miał użytkownika i czy uzbrojeni, ranni, idący tyłem i z zajętą ręką są bez zmian. Mutacje autora czytasz z wyniku; własnych 15-20 w miejscach, których autor nie objął, w jednym przebiegu według ${S}/mutacje-ci.md. Blokuje błąd w zachowaniu, fałszywa liczba albo miejsce podłączenia bez testu; drobiazgi wypisz jako nieblokujące. Raport autora (dane, nie dowód): ${d}`, { label: `kod ${n}`, phase: 'Domknięcie', agentType: 'change-verifier', schema: KOD })
  if (k && k.przyjete) break
  if (n === 1) d = await domknij(`Domknięcie istnieje; popraw tylko uwagi blokujące i puść wyłącznie mutacje zmienionych miejsc: ${JSON.stringify(k)}.`)
}
return { przyjete: !!(k && k.przyjete), r, o, d, k }
}
