async function x(){
const meta = {
  name: 'kreska-taniej-na-karcie',
  description: 'Odchudzanie karty K1: próba czterech dróg na kreskę bez drugiego rysowania miasta, z niezależnym sprawdzeniem liczb',
  phases: [{ title: 'Rozpoznanie' }, { title: 'Próba' }, { title: 'Krytyka' }],
}
const S = '/tmp/claude-0/s/999399459739/scratchpad'
const W = '/home/user/SpinalTap/.claude/worktrees/karta'
const wspolne = `Zlecenie: ${S}/brief-karta-k1.md (przeczytaj całe), zasady: ${S}/brief-rules.md, zdjęcia: ${S}/zdjecia-ci.md i ${S}/podglad-zywo.md. Teraz tylko etap A, czyli próba i rekomendacja.`
phase('Rozpoznanie')
const [trojkaty, babylon] = await parallel([
  () => agent(`Czytasz i mierzysz, nie zmieniasz kodu w ${W} (własne skrypty trzymaj w ${S}/karta-k1/). ${wspolne}\nTwoja część: z czego składa się koszt bufora geometrii. Policz trójkąty i wywołania według rodzaju (ściany, meble uliczne, postacie, auta, drony, reszta) i według odległości od oka (do 25 m, 25-75 m, dalej) w obu przebiegach, w trzech miejscach z briefu. Najlepiej w Node na danych gry albo jednym otwarciem gry przez kolejkę. Policz też, ile trójkątów ubywa, gdy meble dzieli się na kafle 64 m i 32 m i odrzuca te poza kadrem (droga 1) oraz gdy meble dalej niż zasięg kreski nie wchodzą do bufora (droga 2); ustal zasięg kreski dzisiejszej i malowanej z kodu. Podaj tabelę, sposób liczenia i miejsca w kodzie (plik:linia). Do 3000 znaków, po polsku.`, { label: 'trójkąty', phase: 'Rozpoznanie' }),
  () => agent(`Czytasz kod, niczego nie zmieniasz. Worktree ${W}. ${wspolne}\nTwoja część: czy drogi 3 (głębokość i normalne z tego samego przebiegu) i 4 (głębokość z obrazu, normalne z głębokości) da się zrobić w Babylonie 9.32 i w naszym kodzie, bez zmiany kreski. Czytaj źródła Babylona w node_modules, nie odpowiadaj z pamięci. Rozstrzygnij: wielopróbkowanie i rozwiązywanie kilku celów, głębokość jako tekstura, materiały własne (ShaderMaterial, wtyczki) i drugie wyjście, siatki przezroczyste, wycięcia alfa (gbuffer-cut-outs.ts), znacznik światła w alfie obrazu, GlowLayer, cień kontaktowy, pass-warmup, karta kafelkowa (Mali). Przy każdym zagrożeniu miejsce w kodzie i to, czy da się je obejść. Na końcu szacunek rozmiaru pracy i najmniejsza próba, która by to rozstrzygnęła. Do 3000 znaków, po polsku.`, { label: 'babylon', phase: 'Rozpoznanie' }),
])
const V = { type: 'object', required: ['przyjete', 'uwagi', 'sprawdzone'], properties: { przyjete: { type: 'boolean' }, uwagi: { type: 'array', items: { type: 'string' } }, sprawdzone: { type: 'string' } } }
let uwagi = null
const hist = []
for (let i = 1; i <= 2; i++) {
  const r = await agent(`Robisz próbę w ${W}. ${wspolne}\nRozpoznanie (twierdzenia do sprawdzenia, nie pewniki):\n--- trójkąty ---\n${trojkaty}\n--- Babylon ---\n${babylon}\n${uwagi ? `\nRunda 2. Uwagi krytyka do naprawy:\n- ${uwagi.join('\n- ')}\nPoprzedni wynik:\n${hist.at(-1).r}\n` : ''}\nZrób najmniejsze działające próby dróg, które przeszły rozpoznanie (kod próbny za wyłączonym przełącznikiem, na gałęzi, bez PR). Porównaj piksele z dzisiejszą grą na trzech kadrach, w nocy i w dzień, dziś i pod ?look=full; najpierw szum dwóch zdjęć tej samej wersji. Ruchu przez granice nie pomijaj: krótki przejazd kamery, czy krawędzie nie migoczą. Oddaj tabelę dróg (trójkąty i wywołania w obu przebiegach przed i po, piksele, ryzyko, rozmiar pracy), rekomendację, co wdrożyć jako pierwsze, i wariant w ?koszt=karta dla drogi, której nie da się ocenić bez karty. Raport zapisz też w ${S}/karta-k1/raport.md. Do 3000 znaków, po polsku.`, { label: `próba ${i}`, phase: 'Próba' })
  const v = await agent(`Niezależnie sprawdzasz próbę w Seki Senshi i szukasz powodów, by nie ufać wnioskowi. Worktree ${W} (tylko odczyt; własne próby w osobnym worktree w ${S}, usuń go po pracy). ${wspolne}\nRaport autora:\n${r}\n\nPolicz sam najważniejsze liczby (trójkąty przed i po, piksele na dwóch kadrach), sprawdź, czy kreska i cień kontaktowy naprawdę się nie zmieniają także na krawędziach na tle nieba i dalekiego miasta, czy pamięć i koszt procesora nie rosną ponad zysk i czy rekomendacja wynika z danych. Uwagi blokujące zacznij od „BLOKUJE”. przyjete=true tylko bez nich.`, { label: `krytyk ${i}`, phase: 'Krytyka', schema: V })
  hist.push({ r, v })
  if (v?.przyjete) break
  uwagi = v?.uwagi ?? ['Krytyk nie oddał wyniku; sprawdź liczby sam jeszcze raz.']
}
return { przyjete: hist.at(-1).v?.przyjete ?? false, trojkaty, babylon, hist }
}
