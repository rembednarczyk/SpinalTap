async function x(){
const meta = {
  name: 'ocena-fragmentu',
  description: 'Pełna moc: ocena gotowej ulicy od kliniki do Neon Koi obok wizji, próg 8/10 w każdej cesze',
  phases: [{ title: 'Oceny' }, { title: 'Wynik' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const roznica = { type: 'object', required: ['kadr', 'miejsce', 'wizja', 'gra', 'propozycja', 'zysk', 'rozmiar'], properties: { kadr: { type: 'string' }, miejsce: { type: 'string' }, wizja: { type: 'string' }, gra: { type: 'string' }, propozycja: { type: 'string' }, zysk: { type: 'number' }, rozmiar: { enum: ['S', 'M', 'L'] }, modul: { type: 'string' } } }
const OCENA = { type: 'object', required: ['cechy', 'bledy', 'telefon', 'farba', 'opis'], properties: {
  cechy: { type: 'array', items: { type: 'object', required: ['cecha', 'nota', 'dowod', 'roznice'], properties: { cecha: { type: 'string' }, nota: { type: 'number' }, dowod: { type: 'string' }, pozniejszy_etap: { type: 'boolean' }, roznice: { type: 'array', items: roznica } } } },
  bledy: { type: 'array', items: { type: 'string' } }, telefon: { type: 'object', required: ['nota', 'roznice'], properties: { nota: { type: 'number' }, roznice: { type: 'array', items: { type: 'string' } } } },
  farba: { type: 'string' }, opis: { type: 'string' } } }
const osoby = [
  ['reżyser obrazu', 'Patrz jak reżyser artystyczny: cały kadr, nastrój, światło, rytm, co przyciąga wzrok i czego brakuje obok wizji. Zacznij od porównania całych kadrów, potem wycinki.'],
  ['grafik otoczenia', 'Patrz jak grafik otoczenia, który chodzi po ulicy z kamerą gracza: ściana, portal, okna, bruk i neony z 2 do 15 m, wycinek obok wycinka, z pomiarami barw i udziałów.'],
]
const oceny = []
for (const [kto, jak] of osoby) oceny.push(await agent(`Przeczytaj ${S}/brief-ocena-fragmentu.md i oceń fragment. ${jak} Pracujesz niezależnie, innej oceny nie szukaj. Twój katalog: ${S}/fragment/${kto === 'grafik otoczenia' ? 'ocena-b' : 'ocena-a'}.`, { label: `ocena: ${kto}`, phase: 'Oceny', schema: OCENA, agentType: 'general-purpose' }))
const wynik = await agent(`Przeczytaj ${S}/brief-ocena-fragmentu.md. Dwie niezależne oceny (dane): ${JSON.stringify(oceny)}. Sprawdź na obrazach każdą różnicę o zysku co najmniej 0,5 i każdy błąd: potwierdź albo obal. Tam, gdzie noty różnią się o 1,5 lub więcej, obejrzyj sam i rozstrzygnij. Wypisz też to, co obie osoby przeoczyły. Potem ułóż najkrótszą listę prac, która podniesie każdą cechę do 8 (cechy P3g i P3h zostaw ich etapom): pogrupuj ją w 2 do 4 porcje o rozłącznych plikach, każda z zakresem, liczbami, przewidywaną notą i rozmiarem, w kolejności największego zysku. Napisz, czego nie warto robić. Zrób arkusz dla użytkownika ${S}/fragment/arkusz.jpg: cztery kadry, wizja obok gry, podpisane po polsku, do 1600 px szerokości.`, { label: 'wynik i plan poprawek', phase: 'Wynik', agentType: 'general-purpose', schema: { type: 'object', required: ['noty', 'gotowy', 'porcje', 'bledy', 'nie_warto', 'opis'], properties: {
  noty: { type: 'array', items: { type: 'object', required: ['cecha', 'nota', 'zdanie'], properties: { cecha: { type: 'string' }, nota: { type: 'number' }, zdanie: { type: 'string' } } } }, gotowy: { type: 'boolean' },
  porcje: { type: 'array', items: { type: 'object', required: ['nazwa', 'cechy', 'zakres', 'pliki', 'rozmiar', 'nota_po'], properties: { nazwa: { type: 'string' }, cechy: { type: 'array', items: { type: 'string' } }, zakres: { type: 'array', items: { type: 'string' } }, pliki: { type: 'array', items: { type: 'string' } }, rozmiar: { type: 'string' }, nota_po: { type: 'string' } } } },
  bledy: { type: 'array', items: { type: 'string' } }, nie_warto: { type: 'array', items: { type: 'string' } }, opis: { type: 'string' } } } })
return { oceny, wynik }
}
