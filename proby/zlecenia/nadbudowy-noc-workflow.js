export const meta = { name: 'nadbudowy-noc', description: 'Nocne światło nadbudów bliżej wzoru użytkownika: szkic, niezależna ocena, poprawka', phases: [{ title: 'Szkic' }, { title: 'Ocena' }, { title: 'Poprawka' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const O = { type: 'object', required: ['raport', 'pliki', 'slabe'], properties: { raport: { type: 'string' }, pliki: { type: 'array', items: { type: 'string' } }, slabe: { type: 'string' } } }
const K = { type: 'object', required: ['lepszy', 'glebia', 'zgodnosc', 'uwagi'], properties: { lepszy: { type: 'string', enum: ['A', 'B'] }, glebia: { type: 'number' }, zgodnosc: { type: 'number' }, uwagi: { type: 'array', items: { type: 'string' } } } }
phase('Szkic')
const a = await agent(`Przeczytaj i wykonaj brief ${S}/brief-nadbudowy-noc.md.`, { label: 'noc: szkic', phase: 'Szkic', schema: O })
phase('Ocena')
const k = await agent(`Oceń arkusz ${S}/gen22/nadbudowy/ark-noc.png wobec wzoru ${S}/gen22/nadbudowy/wzor-uzytkownika.png. Zasada: ${S}/brief-nadbudowy-noc.md. Obejrzyj oba obrazy w wycinkach. Wybierz lepszy wariant, daj 1–10 za głębię z sylwetką i za zgodność nastroju, wypisz konkretne wady z miejscem na obrazie. Nic nie edytuj. Nie ufaj raportowi autora.`, { label: 'noc: ocena', phase: 'Ocena', schema: K })
phase('Poprawka')
const p = await agent(`Popraw szkic nocny według oceny: ${JSON.stringify(k)}. Brief: ${S}/brief-nadbudowy-noc.md, raport autora: ${JSON.stringify(a)}. Zostaw jeden wariant, zapisz arkusz ${S}/gen22/nadbudowy/ark-noc-po.png (dziś, projekt, wzór), uzgodnij projekt.md i brief-budowa.md. Każdą uwagę wdroż albo odrzuć z powodem.`, { label: 'noc: poprawka', phase: 'Poprawka', schema: O })
return { a, k, p }
