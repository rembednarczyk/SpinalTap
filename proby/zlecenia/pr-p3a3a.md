Pod `?look=elewacje` (najlepiej `?look=full,elewacje`) czternaście kamienic Krakowskiego dostaje ściany z wizji: tynk malowany pędzlem, wypukłą sieć między oknami, ubytki do starej cegły i elektronikę wpuszczoną w mur. Bez `elewacje` gra się nie zmienia. **Z `elewacje` klatka jest droższa: na maszynach bez karty graficznej o 11–14% na `high`, 12–13% na `medium` i 33–36% na `low` (niżej, „Koszt”).** To porcja a z P3a-3 (ADR-0143).

## Co widać
- **Tynk** ma cztery tony w barwie domu, z ostrą krawędzią pociągnięcia. Pociągnięcia mają 0,3–0,9 m na 9–35 cm, a trzy na dziesięć idą skosem.
- **Sieć lubelska** siedzi w polach w ramkach między oknami i w pasie nad parterem kliniki i apteki obok. Żebro ma jasną górną krawędź, ciemną dolną i cień, więc wygląda na wypukłe. Pas gaśnie z odległością cały naraz. Przy obrazie o 720 wierszach żebra widać do ok. 53 m, a ramkę do ok. 62 m; przy 1080 wierszach do ok. 80 i 94 m, przy 360 (tak mierzono koszt) do ok. 27 i 31 m. To wyliczenie z progów dla kąta widzenia 60 stopni i patrzenia na wprost. To rysunek w shaderze, bez brył.
- **Stara cegła** jest ciemnordzawa, ze spoinami i jasną krawędzią tynku.
- **Bonie, narożniki i cokół** są z osobnych bloków z jasną krawędzią.
- **Wstawki elektroniczne**, co najmniej dwa rodzaje na dom: panel serwisowy, kanał z przewodami, czujnik nad oknem, ścieżki obwodu od pola sieci do panelu. Omijają okna, drzwi, szyldy, rynny, kable, hologram kliniki, pola sieci i ubytki.
- **Telefon** ma te same ściany z tańszym rysunkiem. Panel i ścieżki są namalowane, kanału i czujnika nie ma.

## Zniszczenia: ślady wieku
Użytkownik wybrał 28.12 wariant 2, ślady wieku, z wąską poprawką obrazu. Goła cegła zajmuje 0,49–1,50% frontu na jedenastu domach. Klinika (2,38%), apteka obok (2,66%) i Ramen (2,70%) mają szersze miejsca, trzy albo cztery na dom, żeby cegła czytała się z ulicy. To udział policzony z shadera na prawdziwej teksturze wzorów, co 2 cm, bez szyb. Do 0,5 punktu procentowego z tego stoi za bryłami frontu. Plan rozmieszczenia wstawek liczy te same miejsca jako gładkie elipsy, bez poszarpanego brzegu, i wychodzi mu mniej: 0,40–1,17 i 2,17–2,59%. Obraz po poprawce: `/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/finisz2.png`.

Po przyjęciu obrazu zmieniły się na nim dwie rzeczy:
- świecąca ścieżka ma 17 mm zamiast 21, bo dom w66330642 świecił na 2,001% frontu. Teraz ma 1,9991%, a limit 2% obejmuje w teście także diody i kreski wyświetlaczy na wszystkich 14 domach;
- panel serwisowy domu w67498732 nachodził 5,6 cm na pole sieci. Stoi teraz 1 cm nad nim, 7 cm wyżej. Na w67499278 panel podniósł się o 2 cm.

## Znane wady obrazu
Zostają na porcję c:
- Neon Koi w dzień w cieniu jest ciemny i płaski;
- okno kanału z przewodami daje z daleka kolorowe piksele;
- telefon nie ma kanału ani czujnika.

## Jak to działa
- `npr/worn-mark.ts`: znak ściany. Wielokrotność 64 w `uv2.y` niesie długość ściany (do 20 przęseł) i stronę rynny albo rodzaj detalu, alfa koloru stan ściany i piętra pól sieci.
- `npr/wall-wear.ts`, `wall-coat.ts`, `wall-net.ts`, `wall-block.ts`, `wall-inserts.ts`, `wall-phone.ts`: rysunek. Wzory są w jednej teksturze liczonej przy starcie, pociągnięcia w wolnym kanale tekstury farby.
- `facade2077/{state,spots,fields,inserts,worn}.ts`: stan domu, miejsca ubytków, pola, wstawki i znaki.

## Koszt
**Klatka jest wyraźnie droższa, najbardziej w wersji na telefon, i domknięcie tego nie obniżyło.** Main i gałąź z `?look=full,elewacje`, noc, deszcz, 640×360, maszyny GitHuba bez karty graficznej, po dwa przebiegi przed i po, mediana z 5 klatek na przebieg:

| Jakość | Klinika i apteka | Neon Koi | Obrazy na karcie |
| --- | --- | --- | --- |
| `high` | +12 i +14% | +11 i +12% | +1,75 MB |
| `medium` | +12,7% | +12,4% | +1,75 MB |
| `low` | **+33,2%** | **+36,2%** | +0,70 MB |

- `high` to dwie maszyny, każda z parą przed i po. Trzecia, wolniejsza, nie zmieściła się w limicie 20 minut i z jednym przebiegiem „przed” pokazała +19%.
- Rozrzut między maszynami jest duży: wcześniejszy pomiar `low` wobec main, na wersji z warunkami w shaderze (commit 9804d3613), dał +20,6 i +19,6%. Bezpośrednie porównanie obu wersji nie pokazuje, żeby tamta była szybsza, więc różnica to raczej maszyna niż kod.
- Wobec stanu sprzed poprawki obrazu (d723be256) koszt się nie zmienił w granicach rozrzutu: `high` +2,3 i -3,6%, `medium` +0,8 i +1,6%, `low` -3,3 i +0,5%.
- **Co kosztuje na `low`:** całe zużycie ściany to 16–19% klatki. Po wyłączeniu pojedynczej części (pędzel, sieć, bonie, barwa, ubytki) klatka skracała się najwyżej o 2%, czyli w granicy szumu. Nie ma więc jednej rzeczy, którą dałoby się zdjąć bez zmiany obrazu.
- **Co próbowano:** czytanie wzorów tylko tam, gdzie coś rysują, dawało ten sam obraz i o 69% mniej odczytów tekstur, ale klatka na `low` wychodziła o 1–2% dłuższa na jednej maszynie i o 8–10% na drugiej. Zmiana jest cofnięta. Na prawdziwej karcie wynik może być inny, więc warto do niej wrócić przy pomiarze na telefonie (commit 9804d3613).
- **Co zostało:** na `low` shader nie zawiera rysunku kanału i czujnika, których tam nie ma. Kod zużycia ściany jest o 13% krótszy, a mierzalnego zysku w czasie klatki nie ma: -1,0 i -1,5% na jednej maszynie, +4,7 i +8,2% na drugiej.
- Bez karty graficznej shader liczy procesor, więc na telefonie i prawdziwej karcie procent będzie inny. **Tego nie mierzono, a przed włączeniem `elewacje` dla gracza trzeba.**
- Wywołania rysowania bez zmian, trójkątów w kadrze o 908 mniej na `high` i `medium` i o 4 więcej na `low`.

## Testy
- **Bez `elewacje`** tekst shaderów jest ten sam co na main w 1171 zestawach opcji (poza pustymi wierszami), a siatki bliska, daleka i na telefon mają te same wierzchołki. Sprawdzone jednorazowo na obecnym kodzie.
- **Przyjęty obraz:** osiem par zdjęć (noc, dzień, telefon) sprzed i po domknięciu. Na ścianach widać tylko węższą ścieżkę i podniesiony panel apteki, reszta różnic to szyldy, lampiony, okna, drony i woda. Zdjęcia są sprzed cofnięcia warunków w shaderze; poza `low` tekst rysunku ściany jest po nim co do znaku taki jak w przyjętym obrazie.
- **Progi z obu stron:** shader ściany liczy się w testach na procesorze (`wall-wear`, `wall-stucco`, `wall-coat`, `wall-net`, `wall-spots`, `wall-inserts`, `wall-worn-pixel`), miejsca wstawek i znaki w `facade2077-inserts` i `facade2077-room`, podłączenie w `city-look-wiring`, tekstura farby w `wall-paint`. Osobne testy pilnują, że każdy pasek ze ścieżkami niesie znak swojej ściany, że cegła i cień jej krawędzi leżą w ścianie tam, gdzie wynika z okien, pięter, rynny i ziarna domu (sześć różnych domów), że pas sieci gaśnie równo na całej długości oglądany z ukosa, i że cegła na telefonie trzyma 12 cm od pola sieci.
- **Mutacje:** `docs/mutacje/adr0143-p3a3a.json` ma 871 mutacji, wszystkie zgodne na maszynach GitHuba po poprawce obrazu ([34 nowe](https://github.com/rembednarczyk/SpinalTap/actions/runs/52401169084), [830 starszych i zmienionych](https://github.com/rembednarczyk/SpinalTap/actions/runs/52401637291), [ostatnie 18](https://github.com/rembednarczyk/SpinalTap/actions/runs/52407697779)). Powtórka starych znalazła jedną, która po poprawce przestała padać: ściana bez osobnych tonów na dzień. Ma teraz własny test w `wall-worn-pixel`. 867 ma paść. Cztery mają przejść, bo dziś nic nie zmieniają: granica 20 przęseł, ubytek domu bez śladów wieku, trzykrotność `WALL_WEAR.kept.rise` i ton kanału i czujnika na telefonie.
- **Bez testu, nieszkodliwe dziś:** znane jest siedem miejsc, w których zmiana kodu nie daje różnicy na 14 domach: warunek drzwi przy płycie pod szyldem (`openings.ts`), barwa neonu podawana do ściany i zasłanianie światła wstawek na telefonie (oba `wall-wear.ts`), warunek `within` (`worn.ts`), zapasowe miejsce panelu za kablem (`veiled`), kanał schodzący do ulicy (`low`) i cięcie pasa sieci bryłami frontu (`cuts`), trzy ostatnie w `inserts.ts`.
- **`pnpm gates`:** 7 z 7 zielonych.

## Nie sprawdzono
Telefonu, prawdziwej karty graficznej, wszystkich 14 domów z bliska i wyglądu razem z `farba`. Pełne testy i e2e puszcza CI.

## Dalej
Inne dzielnice (część B), ściany nadbudów (p3a3-b), kartusz, detal i wady wyżej (p3a3-c).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
