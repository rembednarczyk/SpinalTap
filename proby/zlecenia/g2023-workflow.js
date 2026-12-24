export const meta = {
  name: 'zlote-i-felczer',
  description: 'G-2023: złote i felczer w całej grze, niezależna korekta tekstów i kodu, poprawki',
  phases: [{ title: 'Budowa' }, { title: 'Korekta' }, { title: 'Poprawki' }],
}
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/g2023-zlote'
const RAPORT = { type: 'object', required: ['commity', 'raport', 'bramki', 'niesprawdzone'], properties: { commity: { type: 'array', items: { type: 'string' } }, raport: { type: 'string' }, bramki: { type: 'string' }, niesprawdzone: { type: 'string' } } }
const UWAGI = { type: 'object', required: ['werdykt', 'uwagi'], properties: { werdykt: { type: 'string', enum: ['PRZYJĘTE', 'NIE PRZYJĘTE'] }, uwagi: { type: 'array', items: { type: 'object', required: ['miejsce', 'waga', 'problem', 'propozycja'], properties: { miejsce: { type: 'string' }, waga: { type: 'string', enum: ['blokuje', 'warto', 'drobne'] }, problem: { type: 'string' }, propozycja: { type: 'string' } } } } } }
phase('Budowa')
const b = await agent(`Przeczytaj i wykonaj brief ${S}/brief-g2023.md. Commituj po każdym kroku, bez pusha. Zwróć krótki raport.`, { label: 'budowa', phase: 'Budowa', schema: RAPORT })
if (!b) return { blad: 'budowa nie oddała wyniku' }
phase('Korekta')
const wspolne = `Zmiana G-2023 w ${W} (git diff fix/g2022-nazwy...HEAD). Brief: ${S}/brief-g2023.md. Niczego nie edytujesz. Raport autora to twierdzenia do sprawdzenia: ${JSON.stringify(b)}.`
const [teksty, kod] = await parallel([
  () => agent(`${wspolne} Jesteś redaktorem obu języków. Przeczytaj każdą zmienioną kwestię w pełnej scenie, po polsku i po angielsku. Sprawdź odmianę złotych przy każdej możliwej kwocie, naturalność, dowcip i suchy ton sprzedawców, zgodność obu wersji co do sensu, spójność świata (złote to pieniądz miasta, kredyty tylko korporacyjne, Mori jest doktorem, felczer to uliczny majster). Przeszukaj wszystkie teksty gry za pominiętymi: kredyty, eddies, ripperdoc, chromedoc jako zawód, euro, €. Bez antytez typu „to nie X, to Y” i bez myślników em.`, { label: 'korekta tekstów', phase: 'Korekta', schema: UWAGI }),
  () => agent(`${wspolne} Jesteś weryfikatorem kodu i obrazu. Szukaj powodów, by nie przyjąć: osłabione asercje w testach, strażnik, który nie łapie (zrób mutację w kopii w ${S}/g2023, nie w worktree autora), miejsca z ręcznie sklejoną kwotą, czytniki ekranu i aria-label, liczby po angielsku, wielkie litery z CSS, łamanie i ucięcie na telefonie 844×390, zmienione klucze, zapisy albo ceny. Obejrzyj ${S}/g2023/ark.png. Puść tylko testy zmienionych plików, VITEST_MAX_WORKERS=2.`, { label: 'weryfikacja kodu i obrazu', phase: 'Korekta', schema: UWAGI }),
])
const wszystkie = [teksty, kod]
if (wszystkie.every((x) => x && x.werdykt === 'PRZYJĘTE' && !x.uwagi.some((u) => u.waga !== 'drobne'))) return { budowa: b, teksty, kod, koniec: null }
phase('Poprawki')
const koniec = await agent(`Poprawiasz zmianę G-2023 w ${W} po niezależnej korekcie. Brief: ${S}/brief-g2023.md. Uwagi: ${JSON.stringify({ teksty, kod })}. Null oznacza, że korektor nie oddał wyniku: wtedy zrób jego sprawdzenie sam i napisz to. Każdą uwagę „blokuje” i „warto” wdroż albo odrzuć z dowodem. Nowe commity bez pusha, potem jeszcze raz pnpm gates według briefu, świeży arkusz i treść PR. W raporcie: uwaga po uwadze, co zrobiłeś.`, { label: 'poprawki', phase: 'Poprawki', schema: RAPORT })
return { budowa: b, teksty, kod, koniec }
