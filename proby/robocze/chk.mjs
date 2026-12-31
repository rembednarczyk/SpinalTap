async function x(){
const meta = {
  name: 'przeglad-aktualnosci-adr',
  description: 'Które z 38 otwartych ADR-ów są nieaktualne albo nie pasują do decyzji od 22.12, z dowodami',
  phases: [{ title: 'Czytanie' }, { title: 'Sprawdzenie' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const GRUPY = [
  { k: 'miasto', a: '0143, 0142, 0062, 0068, 0084, 0087, 0094, 0104, 0111, 0114' },
  { k: 'postacie', a: '0132, 0076, 0086, 0075, 0145, 0125, 0138' },
  { k: 'walka i auta', a: '0116, 0133, 0136, 0139, 0110, 0089, 0131' },
  { k: 'wnętrza i opowieść', a: '0099, 0101, 0140, 0141, 0135, 0137, 0060' },
  { k: 'aplikacja i narzędzia', a: '0079, 0057, 0106, 0107, 0031, 0046, 0121' },
]
const UWAGA = { type: 'object', required: ['rodzaj', 'gdzie', 'jest', 'powinno', 'dowod', 'pewne'], properties: {
  rodzaj: { enum: ['tekst', 'etap zrobiony', 'etap zbędny', 'zmiana decyzji'] }, gdzie: { type: 'string' }, jest: { type: 'string' }, powinno: { type: 'string' }, dowod: { type: 'string' }, pewne: { type: 'boolean' } } }
const WYNIK = { type: 'object', required: ['adry'], properties: { adry: { type: 'array', items: { type: 'object', required: ['adr', 'werdykt', 'zdanie', 'aktualnych_etapow', 'uwagi', 'pytania'], properties: {
  adr: { type: 'string' }, werdykt: { enum: ['aktualny', 'do poprawienia', 'do połączenia', 'do zamknięcia', 'wymaga decyzji'] }, zdanie: { type: 'string', description: 'jedno zdanie po polsku dla użytkownika' }, aktualnych_etapow: { type: 'integer' },
  uwagi: { type: 'array', items: UWAGA }, pytania: { type: 'array', items: { type: 'object', required: ['pytanie', 'zalecenie', 'co_zobaczy_gracz'], properties: { pytanie: { type: 'string' }, zalecenie: { type: 'string' }, co_zobaczy_gracz: { type: 'string' } } } } } } } } }
const OCENA = { type: 'object', required: ['oceny', 'przeoczone'], properties: {
  oceny: { type: 'array', items: { type: 'object', required: ['adr', 'gdzie', 'wynik', 'powod'], properties: { adr: { type: 'string' }, gdzie: { type: 'string' }, wynik: { enum: ['potwierdzone', 'obalone', 'niepewne'] }, powod: { type: 'string' } } } },
  przeoczone: { type: 'array', items: { type: 'object', required: ['adr', 'co', 'dowod'], properties: { adr: { type: 'string' }, co: { type: 'string' }, dowod: { type: 'string' } } } } } }
const czytaj = g => agent(`Przeczytaj ${S}/brief-adr-przeglad.md i wykonaj przegląd ADR-ów: ${g.a} (docs/adr/<numer>-*.md). Czytasz każdy w całości poza historią prób. Wynik po polsku, zwięźle.`, { label: `czyta: ${g.k}`, phase: 'Czytanie', schema: WYNIK, agentType: 'general-purpose' })
const out = []
const kolejka = [...GRUPY]
const naraz = (args && args.naraz) || 1
await parallel(Array.from({ length: naraz }, () => async () => { for (let g = kolejka.shift(); g; g = kolejka.shift()) { const r = await czytaj(g); if (r) out.push(...r.adry); else log(`grupa bez wyniku: ${g.k}`) } }))
const doSprawdzenia = out.filter(a => a.uwagi.length || a.pytania.length)
log(`${out.length} ADR-ów przeczytanych, ${doSprawdzenia.length} z uwagami`)
const ocena = await agent(`Przeczytaj ${S}/brief-adr-przeglad.md. Niezależnie sprawdź uwagi innych czytelników: spróbuj obalić każdą, idąc do kodu, decyzji i PR-a, na które się powołuje. Najostrzej sprawdź „etap zrobiony”, „etap zbędny” i „zmiana decyzji”, bo skreślą pracę albo trafią do użytkownika. Osobno sprawdź sprzeczności między ADR-ami z różnych grup i decyzje od 22.12, których żaden czytelnik nie odniósł do ADR-u („przeoczone”). Uwagi: ${JSON.stringify(doSprawdzenia)}`, { label: 'sprawdza uwagi', phase: 'Sprawdzenie', schema: OCENA, agentType: 'general-purpose' })
return { adry: out, ocena }
}
