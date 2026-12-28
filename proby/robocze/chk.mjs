async function x(){
const meta = { name: 'plecak-2', description: 'Nowy kształt plecaka według zdjęcia użytkownika: worek ściągany sznurkiem, klapa i kieszenie z plecionką; niezależna ocena obrazu', phases: [{ title: 'Budowa' }, { title: 'Ocena' }] }
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const K = `${S}/gen22/katalog/plecak-2`
const O = { type: 'object', required: ['ksztalt', 'wzor', 'dopasowanie', 'przyjete', 'wady', 'opis'], properties: { ksztalt: { type: 'number' }, wzor: { type: 'number' }, dopasowanie: { type: 'number' }, przyjete: { type: 'boolean' }, wady: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } }
let r = '', o = null
for (let i = 1; i <= 3; i++) {
  r = await agent(`Budujesz w Blenderze drugą wersję plecaka do gry Seki Senshi. Zlecenie: ${S}/brief-plecak-2.md (S to ${S}), zasady ogólne ${S}/brief-rules.md. Pracujesz tylko w ${K}, bez commitów i pusha.${i > 1 ? `\nTo runda ${i} z 3. Popraw wady z niezależnej oceny, z każdą się rozlicz, resztę zostaw: ${JSON.stringify(o)}\nTwój poprzedni raport:\n${r}` : ''}\nProcesy zatrzymuj tylko po własnym PID. Nie kończ tury z czekaniem na wynik. Raport do 1500 znaków po polsku z pełnymi ścieżkami.`, { label: `budowa ${i}`, phase: 'Budowa' })
  o = await agent(`Oceniasz niezależnie od autora drugą wersję plecaka do gry Seki Senshi (cieniowanie rysunkowe). Zlecenie z opisem wzoru: ${S}/brief-plecak-2.md, wyniki w ${K}. Porównaj punkt po punkcie sekcje „Kształt” i „Wzór” z obrazem, obejrzyj arkusze i klatki filmu, zrób najwyżej 4 własne kadry w rendererze gry (przez /home/user/bin/seki-heavy). Raport autora to twierdzenia do sprawdzenia:\n${r}\nOceny 1-10: ksztalt, wzor (czytelny z 3 m, spokojny z 10 m, bez migotania na odjeździe), dopasowanie (leży na plecach, włosy, szelki, ręce). przyjete=true, gdy każda ocena wynosi co najmniej 7 i nic nie razi z 3 m. Wada: miejsce, liczba, propozycja; podaj wszystkie naraz. Pracy autora nie zmieniasz.`, { label: `ocena ${i}`, phase: 'Ocena', schema: O })
  if (o && o.przyjete) break
}
return { r, o }
}
