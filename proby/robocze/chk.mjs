async function x(){
const meta = {
  name: 'katalog-partia1',
  description: 'Pierwsza partia modyfikacji ciała: płoza, pokrywa ciemienia, stelaż, plecak i łokieć; niezależna ocena obrazu po każdej części',
  phases: [{ title: 'Część A' }, { title: 'Ocena A' }, { title: 'Część B' }, { title: 'Ocena B' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const K = `${S}/gen22/katalog/partia1`
const O = { type: 'object', required: ['pozycje', 'przyjete', 'opis'], properties: {
  pozycje: { type: 'array', items: { type: 'object', required: ['id', 'ocena', 'przyjeta', 'wady'], properties: { id: { type: 'string' }, ocena: { type: 'number' }, przyjeta: { type: 'boolean' }, wady: { type: 'array', items: { type: 'string' } } } } },
  przyjete: { type: 'boolean' }, opis: { type: 'string' } } }
const CZESCI = [
  { lit: 'A', co: 'część A: minimalne K0 i trzy pozycje (noga-ploza, pokrywa-ciemienia, stelaz-plecowy), po cztery poziomy', pyt: 'Zanim przeczytasz opis i klucz, zapisz dla zestawu bez podpisów: co to jest i który to z czterech poziomów (zalicza 7 z 10). Potem oceń: czy poziomy różnią się bryłą, czy rzecz trzyma się ciała, czy biedny poziom wygląda na prowizorkę, a drogi na część ciała, i czy na płozie da się chodzić (film).' },
  { lit: 'B', co: 'część B: plecak-szkolny (dziecko i dorosły, obok dzisiejszego dodatku bag) i lokiec-krazkowy w poziomie seryjnym', pyt: 'Oceń, czy plecak jest lepszy od dzisiejszego dodatku, leży na plecach w chodzie, biegu i po zatrzymaniu (film z boku i z tyłu), a szelki nie wchodzą w ciało ani ubranie. Dziecko ma zwykły noszony przedmiot, żadnych zmian ciała. Łokieć: zgięcie 0, 60 i 120 stopni, z 0,5, 3 i 10 m.' },
]
const wynik = []
for (const c of CZESCI) {
  let wady = null, r = null, o = null
  for (let i = 1; i <= 3; i++) {
    r = await agent(`Budujesz pierwszą partię katalogu modyfikacji ciała do gry Seki Senshi: ${c.co}. Zlecenie: ${S}/brief-katalog-partia1.md (przeczytaj całe, dopisek z 28.12 na końcu ma pierwszeństwo), zasady ogólne ${S}/brief-rules.md. Pracujesz tylko w ${K}, bez commitów w repo i bez pusha.${wynik.length ? `\nRaport poprzedniej części:\n${wynik.at(-1).r}` : ''}${wady ? `\nTo runda ${i} z 3. Popraw wady z niezależnej oceny, z każdą się rozlicz, resztę zostaw:\n- ${wady.join('\n- ')}\nTwój poprzedni raport:\n${r}` : ''}\nNie kończ tury z czekaniem na wynik. Raport do 1500 znaków po polsku, z pełnymi ścieżkami arkuszy i filmów.`, { label: `budowa ${c.lit}${i}`, phase: `Część ${c.lit}` })
    o = await agent(`Oceniasz obraz niezależnie od autora: ${c.co}, do gry Seki Senshi (miasto przyszłości, cieniowanie rysunkowe). Zlecenie: ${S}/brief-katalog-partia1.md z dopiskiem 28.12, wyniki w ${K}. ${c.pyt} Obejrzyj arkusze i klatki filmów, zrób też własny kadr w rendererze gry (przez /home/user/bin/seki-heavy). Raport autora to twierdzenia do sprawdzenia:\n${r}\n\nOcena każdej pozycji od 1 do 10; przyjeta=true od 7 i bez wady rzucającej się w oczy z 3 m (oderwana część, przebicie ciała lub ubrania, część wisząca w powietrzu). Wada: miejsce, liczba, propozycja. Pracy autora nie zmieniasz. przyjete=true, gdy przyjęte są wszystkie pozycje.`, { label: `ocena ${c.lit}${i}`, phase: `Ocena ${c.lit}`, schema: O })
    if (o?.przyjete) break
    wady = o ? o.pozycje.filter(p => !p.przyjeta).flatMap(p => p.wady.map(w => `${p.id}: ${w}`)) : ['Ocena nie oddała wyniku; obejrzyj arkusze i film sam jeszcze raz.']
  }
  wynik.push({ czesc: c.lit, r, o })
}
return wynik
}
