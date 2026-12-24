export const meta = { name: 'nadbudowy-2077-projekt', description: 'Projekt nadbudów 2077 dla 9 domów przy klinice: zestaw, rysunek w bryłach gry, niezależna krytyka, poprawiony projekt i zlecenie budowy',
  phases: [{ title: 'Projekt' }, { title: 'Krytyka' }, { title: 'Poprawki' }] }
const S = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad'
const OUT = S + '/gen22/nadbudowy'
const W = `Przeczytaj ${S}/brief-nadbudowy.md i ${S}/brief-rules.md. Repozytorium gry /home/user/SpinalTap tylko czytasz (nie edytuj, nie commituj, nie pushuj, nie przełączaj gałęzi). Pliki zapisujesz tylko w ${OUT}. Maszyna jest zajęta: jedna przeglądarka naraz, jeden przebieg najwyżej ok. 2 min, bez pełnego typechecku i bez bramek. Swoje procesy zamykasz po PID, bez pkill. Pisz po polsku, krótko, bez myślników em.`
const T = { type: 'object', properties: { streszczenie: { type: 'string' }, pliki: { type: 'array', items: { type: 'string' } }, niesprawdzone: { type: 'array', items: { type: 'string' } } }, required: ['streszczenie', 'pliki', 'niesprawdzone'] }
phase('Projekt')
const p = await agent(`${W}
Masz pełną swobodę twórczą w granicach briefu. Zaprojektuj nadbudowy 2077:
1. Zmierz dziewięć domów: obrys, front, wysokość, rise, sąsiedzi, dostępność dachu, co się o nadbudowę zaczepia. Podaj, ile nadbudów w całym mieście ma warstwę szerszą od niższej albo bez podparcia (stackTiers na danych mapy).
2. Zestaw części (ruszt, pomost, wspornik, arkada, oranżeria, taras, dachy, sprzęt) z liczbą trójkątów wersji bliskiej, dalekiej i telefonu.
3. 6 do 8 typów, w tym co najmniej 3 „przytłaczające”, każdy z jednym zdaniem, kto go zbudował i po co. Przydział do dziewięciu domów i zasada dla reszty miasta (dzielnica, wysokość, kształt obrysu, rodzina elewacji).
4. Rysunek: proste bryły w three.js (gotowe narzędzia są w ${S}/wizja) na prawdziwych obrysach dziewięciu domów, noc i dzień, z ulicy i z góry, obok dzisiejszego stanu z gry. Zapisz ${OUT}/ark-1.png. Obejrzyj go i popraw co najmniej raz.
Wynik: ${OUT}/projekt.md do 12 KB i arkusz.`, { label: 'projekt i rysunek', schema: T })
phase('Krytyka')
const k = await agent(`${W}
Jesteś niezależnym krytykiem. Najpierw obejrzyj obrazy (${OUT}/ark-1.png, ${S}/wizja/shots/pelna-moc-*.png, ${S}/pm/_ark-pierzeja-polnocna.png), dopiero potem przeczytaj ${OUT}/projekt.md. Szukasz powodów, by projektu nie przyjąć:
- czy nadbudowy są wpasowane, czy nadal wyglądają jak nakładki; czy „przytłaczające” ciążą nad ulicą jako jeden pomysł; ocena wobec wizji 0-10 dla głębi, sylwetki i detalu;
- czy wymiary mieszczą się w obrysie, rise i wysięgu, czy kable, szyldy, talerz i G-050 nadal działają (sprawdź liczby w kodzie i danych, przelicz trzy domy samodzielnie);
- czy koszt trójkątów i wierzchołków jest realny wobec tools/perf-budgets.json i testu map-city;
- czego brakuje.
Każda uwaga: waga, dowód, propozycja.`, { label: 'krytyka niezależna', schema: { type: 'object', properties: { uwagi: { type: 'array', items: { type: 'object', properties: { waga: { type: 'string' }, uwaga: { type: 'string' }, dowod: { type: 'string' }, propozycja: { type: 'string' } }, required: ['waga', 'uwaga', 'dowod', 'propozycja'] } }, oceny: { type: 'string' }, niesprawdzone: { type: 'array', items: { type: 'string' } } }, required: ['uwagi', 'oceny', 'niesprawdzone'] } })
phase('Poprawki')
const f = await agent(`${W}
Popraw projekt po krytyce. Sprawdź każdą uwagę; słuszne wprowadź, niesłuszne odrzuć z powodem.
Krytyka: ${JSON.stringify(k)}
Streszczenie projektu: ${JSON.stringify(p)}
Popraw ${OUT}/projekt.md, narysuj ${OUT}/ark-po.png (dziś i projekt obok siebie, noc z ulicy, dzień z ulicy, widok z dachu; czytelne podpisy po polsku; obejrzyj przed oddaniem) i napisz zlecenie budowy ${OUT}/brief-budowa.md: kroki z osobnymi commitami, pliki i funkcje do zmiany, testy i mutacje, kolizje (P3a-2, P1), warunki przyjęcia z ${S}/brief-nadbudowy.md z liczbami.`, { label: 'poprawki i zlecenie budowy', schema: T })
return { projekt: p, krytyka: k, poprawki: f }
