Pod `?look=elewacje` (najlepiej `?look=full,elewacje`) czternaście kamienic Krakowskiego dostaje ściany z wizji: tynk malowany pędzlem, wypukłą sieć między oknami, nieliczne ubytki i elektronikę wpuszczoną w mur. Bez `elewacje` gra się nie zmienia. **Z `elewacje` klatka jest droższa, na `low` o 28–34% (niżej, „Koszt”).** To porcja a z P3a-3 (ADR-0143).

## Co widać
- **Tynk** ma trzy równe tony w barwie domu, z ostrą krawędzią pociągnięcia. Szare chmury zniknęły.
- **Sieć lubelska** siedzi w całych polach w ramkach między oknami i w pasie nad parterem kliniki i apteki obok. Żebro ma jasne lico, jasną górną krawędź, ciemną dolną i cień, więc wygląda na wypukłe. W dzień krawędzie idą za słońcem. To rysunek w shaderze, bez brył.
- **Bonie, narożniki i cokół** są z osobnych bloków z jasną krawędzią.
- **Wstawki elektroniczne**, co najmniej dwa rodzaje na dom: panel serwisowy, kanał z przewodami, czujnik nad oknem, ścieżki obwodu od pola sieci do panelu. Omijają okna, drzwi, szyldy, rynny, kable, hologram kliniki, pola sieci i ubytki.
- **Telefon** ma te same ściany z tańszym rysunkiem. Panel i ścieżki są namalowane, kanału i czujnika nie ma.

## Do decyzji użytkownika: ile zniszczeń w centrum
W kodzie jest **wariant 2, ślady wieku** (`CENTER_STATE` = 0,5): kilka ubytków do cegły przy cokole, narożniku i rynnie. **Wariant 1, zadbany**, to 0 w tej samej stałej w `facade2077/state.ts` i zmiana spodziewanych liczb w testach.

**Warianty różnią się mało.** Goła cegła zajmuje w wariancie 2 od 0,40 do 1,17% frontu na każdym z 14 domów. Zlecenie zakładało 2–4%, więc śladów jest mniej, niż miało być. W wariancie 1 cegłę mają dwa domy, najwyżej 0,15%. Jeśli wariant 2 ma być wyraźnie inny, ubytki trzeba powiększyć, a to nowa ocena obrazu.

Oba są obok siebie w `/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a/warianty.png`. Przełącznik próbny `?sciany` wyleciał.

## Znane wady obrazu
Z oceny, w której obraz przyjęto (kolor i pędzel 7, wypukłość 7,5, mało zniszczeń 7, wstawki 7,5, dzień 7, ruch 7, zgodność z wizją 7). Zostają, bo przyjęty obraz się nie zmienia. Trzy pierwsze oceniający radził poprawić przy domykaniu:
- pas sieci na aptece z ok. 19 m gaśnie nierówno: lewa połowa to gładki niebieski prostokąt;
- pod gzymsem nad parterem apteki, w wariancie 2 i na telefonie, biegnie przerywana pomarańczowa kreska 1–2 px (cegła wystająca spod gzymsu);
- warianty 1 i 2 z ulicy prawie się nie różnią (liczby wyżej);
- ubytek kliniki przy rynnie jest z ulicy gładką ceglastą plamą, w dzień malinową;
- pociągnięcia pędzla wyglądają z 3 m trochę jak sople, a na Neon Koi powtarzają się jak stempel (rozrzut jasności 0,12–0,13, cel 0,20–0,24);
- Neon Koi w dzień w cieniu jest ciemny i płaski;
- ścieżki kończą się 3–8 cm nad ramką pola, a okno kanału daje z daleka kolorowe piksele;
- fugi wchodzą pod prawy koniec szyldu STARY BUKS KAWA.

## Limit światła: jeden dom na granicy
Świecące bryły frontu mieszczą się w limicie 2% na każdym domu. Diody i kreski wyświetlaczy rysuje shader, więc test limitu ich nie liczy. Razem z nimi dom w66330642 ma **2,001%**, czyli ok. 13 cm² za dużo na 127 m² ściany; pozostałe są poniżej 1,95%. Nie poprawiłem tego, żeby nie ruszać przyjętego obrazu. Test pilnuje, że same wstawki mają mniej niż 0,01% frontu.

## Jak to działa
- `npr/worn-mark.ts`: znak ściany. Wielokrotność 64 w `uv2.y` niesie długość ściany (do 20 przęseł) i stronę rynny albo rodzaj detalu, alfa koloru stan ściany i piętra pól sieci.
- `npr/wall-wear.ts`, `wall-coat.ts`, `wall-net.ts`, `wall-inserts.ts`, `wall-phone.ts`: rysunek. Wzory są w jednej teksturze liczonej przy starcie, pociągnięcia w wolnym kanale tekstury farby.
- `facade2077/{state,spots,fields,inserts,worn}.ts`: stan domu, miejsca ubytków, pola, wstawki i znaki.

## Koszt
**Klatka jest wyraźnie droższa, najbardziej w wersji na telefon.** Main i gałąź z `?look=full,elewacje`, noc, deszcz, 640×360, maszyny GitHuba bez karty graficznej, kolejność przed, po, po, przed, mediana z 8 klatek na przebieg:

| Jakość | Klinika i apteka | Neon Koi | Obrazy na karcie |
| --- | --- | --- | --- |
| `high` | +11,3% | +10,5% | +1,75 MB |
| `medium` | +17,8% | +21,2% | +1,75 MB |
| `low` | **+28,5%** | **+34,4%** | +0,70 MB |

- Ten sam kod w tych samych przebiegach różnił się o najwyżej 1% na `high`, 13% na `medium` i 7% na `low`. W 1280×720, po jednym przebiegu przed i po, wyszło +22% i +17% na `medium`, +26% i +24% na `low`; `high` nie zmieścił się w limicie 20 minut.
- Bez karty graficznej shader liczy procesor, więc na telefonie i prawdziwej karcie procent będzie inny. **Tego nie mierzono, a przed włączeniem `elewacje` dla gracza trzeba.**
- **Odczyty tekstur na piksel ściany**, policzone z shadera na losowym wzorze: `high` i `medium` średnio 8,4, najwyżej 12; `low` średnio 8,2, najwyżej 10. Telefon oszczędza więc na nich mało i od tego warto zacząć, gdy nie wyrobi.
- **Start:** wzór liczy się raz, 0,4–0,7 s dla `high` i `medium` i 0,1 s dla `low` (w teście na tej maszynie), tylko z `elewacje`.
- Wywołania rysowania bez zmian, trójkątów w kadrze o 908 mniej na `high` i `medium` i o 4 więcej na `low`.

## Testy
- **Bez `elewacje`** tekst shaderów jest ten sam co na main w 1171 zestawach opcji (poza pustymi wierszami), a siatki bliska, daleka i na telefon mają te same wierzchołki. Sprawdzone jednorazowo.
- **Przyjęty obraz się nie zmienił:** od c994b9210 tekst shadera i wszystkie siatki są identyczne. Zniknął przełącznik próbny i dwie nieużywane liczby.
- **Progi z obu stron:** shader ściany liczy się w testach na procesorze (`wall-wear`, `wall-stucco`, `wall-coat`, `wall-net`, `wall-inserts`, `wall-worn-pixel`), miejsca wstawek i znaki w `facade2077-inserts` i `facade2077-room`, podłączenie w `city-look-wiring` (z mipmapami obu tekstur), a bajty tekstury farby z pędzlem w alfie w `wall-paint`.
- **Mutacje:** 700, wszystkie zgodne: 674 z `docs/mutacje/adr0143-p3a3a.json` i 26, które `--auto-progi` dołożyło do progów zmiany. 698 ma paść i pada. Dwie są równoważne przy dzisiejszych danych: granica 20 przęseł (żadna ściana nie jest dłuższa) i ubytek domu w wariancie 1 (centrum ma wariant 2). Po weryfikacji doszło sześć (pędzel w alfie farby, mipmapy obu tekstur, udział gołej cegły w dół i w górę); w ostatniej rundzie na maszynach GitHuba poszły one i 40 mutacji miejsc bez tynku, 46 z 46 zgodnych. Pozostałych nie powtarzano, bo kod się nie zmienił.
- **Bez testu, nieszkodliwe dziś:** trzy miejsca, w których zmiana kodu nie daje różnicy na 14 domach: warunek drzwi przy płycie pod szyldem (`openings.ts`), barwa neonu podawana do ściany (`wall-wear.ts`) i zasłanianie światła wstawek na telefonie (`wall-wear.ts`).
- **`pnpm dowod`:** testy padają z plikami z main i przechodzą ze zmianą.

## Nie sprawdzono
Telefonu, prawdziwej karty graficznej, wszystkich 14 domów z bliska i wyglądu razem z `farba`. Pełne testy i e2e puszcza CI.

## Dalej
Inne dzielnice (część B), ściany nadbudów (p3a3-b), kartusz i detal (p3a3-c).
