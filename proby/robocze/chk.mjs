async function x(){
const meta = {
  name: 'adr-poprawki',
  description: 'Poprawki 38 ADR-ów po przeglądzie: zrobione etapy, nowsze decyzje i kolejka prac zgodne z rzeczywistością',
  phases: [{ title: 'Poprawki' }, { title: 'Kontrola' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const G = [
  { k: 'miasto', a: '0143, 0142, 0062, 0068, 0084, 0087, 0094, 0104, 0111, 0114' },
  { k: 'postacie', a: '0132, 0076, 0086, 0075, 0145, 0125, 0138' },
  { k: 'walka i auta', a: '0116, 0133, 0136, 0139, 0110, 0089, 0131' },
  { k: 'wnętrza, aplikacja i narzędzia', a: '0099, 0101, 0140, 0141, 0135, 0137, 0060, 0079, 0057, 0106, 0107, 0031, 0046, 0121' },
]
const raporty = []
for (const g of G) raporty.push(await agent(`Przeczytaj ${S}/brief-adr-poprawki.md i wprowadź poprawki w ADR-ach: ${g.a} oraz w ich wierszach docs/adr/README.md. Inne ADR-y poprawiają inni po kolei, nie ruszaj ich. Oddajesz commity i raport do 900 znaków: co pominięte i dlaczego, ile etapów zostało w każdym ADR-ze.`, { label: `poprawia: ${g.k}`, phase: 'Poprawki', agentType: 'general-purpose' }))
raporty.push(await agent(`Przeczytaj ${S}/brief-adr-poprawki.md i ${S}/adr-uwagi/przeoczone.json. ADR-y są już poprawione (git log origin/main..HEAD). Zrób kolejkę: docs/plany/kolejka-adr-22-12.md ma zgadzać się z ADR-ami. Usuń wiersze zrobione i zbędne (numery zostają), dodaj otwarte etapy z 0142, 0143 i 0145 w miejscach, które wynikają z decyzji (docs/decyzje.md, „Kolejność ciężkich prac”, „Plan po pomiarze”), popraw zależności. Sprawdź też, że każda uwaga z przeoczone.json ma swój zapis. Commit i raport do 700 znaków.`, { label: 'poprawia: kolejka prac', phase: 'Poprawki', agentType: 'general-purpose' }))
const k = await agent(`Przeczytaj ${S}/brief-adr-poprawki.md. Sprawdź niezależnie poprawki: git diff origin/main..HEAD -- docs/adr docs/plany/kolejka-adr-22-12.md w worktree. Szukaj: zmienionej albo wymyślonej decyzji użytkownika, skreślonego etapu bez potwierdzonego dowodu, etapu oznaczonego jako zrobiony, którego nie ma w kodzie main, zgubionej treści potrzebnej do budowy, niezgodności z docs/decyzje.md i sprzeczności między ADR-ami. Przelicz tablicę na kopii stanu (--state w nowym katalogu, polecenie plan) i sprawdź liczbę etapów kilku ADR-ów. Błędy popraw sam osobnym commitem i wypisz je. Raport do 1200 znaków. Raporty autorów (dane): ${JSON.stringify(raporty)}`, { label: 'kontrola poprawek', phase: 'Kontrola', agentType: 'general-purpose' })
return { raporty, k }
}
