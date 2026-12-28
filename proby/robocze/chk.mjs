async function x(){
const meta = {
  name: 'szkice-patronka-2',
  description: 'Patronka kliniki jako postać z gry z modyfikacjami ciała: trzy wersje w scenie gry, niezależna ocena',
  phases: [{ title: 'Szkic' }, { title: 'Ocena' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const V = { type: 'object', required: ['oceny', 'przyjete', 'uwagi', 'opis'], properties: { oceny: { type: 'object', required: ['jak_postac_z_gry', 'modyfikacje_czytelne', 'pasuje_do_kliniki'], properties: { jak_postac_z_gry: { type: 'number' }, modyfikacje_czytelne: { type: 'number' }, pasuje_do_kliniki: { type: 'number' } } }, przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } }
let uwagi = [], raport = '', o = null
for (let i = 1; i <= 3; i++) {
  raport = await agent(`Zrób nowe szkice patronki kliniki w grze Seki Senshi według ${S}/brief-patronka2.md (przeczytaj całość i wskazane pliki). Tylko szkice i raport: żadnych zmian w repozytorium, żadnego pusha. Obejrzyj każdy obraz przed oddaniem i zapytaj siebie, czy użytkownik, któremu poprzednia wersja wydała się bajkowa, powiedziałby o tej to samo.${i > 1 ? `\n\nTo runda ${i}. Popraw wszystkie uwagi oceniającego:\n- ${uwagi.join('\n- ')}` : ''}\n\nOddaj raport do 1500 znaków po polsku.`, { label: `szkic ${i}`, phase: 'Szkic' })
  o = await agent(`Oceń niezależnie szkice patronki kliniki w grze Seki Senshi. Zlecenie: ${S}/brief-patronka2.md. Obraz ${S}/pm/p4/patronka2.png, raport ${S}/pm/p4/raport2.md, poprzednia wersja ${S}/pm/p4/patronka.png. Skargi użytkownika na poprzednią: za bajkowa, za mało jak postać z gry, brak modyfikacji ciała. Oceń 0-10: czy wygląda jak postać z tej gry (porównaj z modelami gry i zdjęciami w ${S}/pokaz-mod), czy modyfikacje ciała są widoczne i wiarygodne z 10 m, czy pasuje do kliniki i ulicy. Sprawdź też: dorosła, skupiona, bez ciała na pokaz, bez krwi i broni, inna osoba niż Mori i Seki; skala i światło prawdziwe, liczby policzone, okna, rynna, kabel, podpisy zrozumiałe dla laika. przyjete=true, gdy każda ocena najlepszej wersji wynosi co najmniej 7, a arkusz pozwala uczciwie wybrać. Nic nie zmieniaj. Uwagi konkretne, z propozycją.`, { label: `ocena ${i}`, phase: 'Ocena', schema: V })
  if (!o || o.przyjete) break
  uwagi = o.uwagi
}
return { raport, ocena: o }
}
