# Pełna moc na telefonie: ten sam obraz, krótsza klatka
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/lzejsza, gałąź perf/lzejsza-pelna-moc z origin/main. Praca CIĘŻKA (przeglądarka).

## Pomiar użytkownika 29.12 (siódmy, ADR-0079; Mali-G925, Chrome 159, Rynek, `?look=full`, high, 1833 × 616)
Klatka 46,4 ms (21,5 kl./s), p95 93–97. Cel 33 ms. Trzyma ją karta: procesorowi i ekranowi wystarczy 32,4. Połowa pikseli 32,3 (−14,4). Bez kreski i bufora geometrii 34,7 (−12,2), z tego przebiegi czytające bufor 10,9, drugie rysowanie miasta 1,4. Meble spoza kadru 2,0 ±0,5. Dwie klatki w locie: 45,7, p95 60 zamiast 94. Dawny wygląd 26.12: 29,0 ms przy 28 % większym obrazie i chłodniejszym telefonie, kreska 4,5.

## Zrób, w tej kolejności, każde osobnym commitem
1. **Kreska malowana (`npr/painted-ink.ts`, `line-art.ts`) taniej, z tym samym obrazem.** W SwiftShaderze kosztowała ok. 9 razy tyle co zwykła. Policz odczyty i działania na piksel (po rodzajach pikseli: niebo, środek ściany, krawędź). Kierunki: wczesne wyjście tam, gdzie kreski nie ma; szum i grubość liczone dopiero na krawędzi; odczyty wspólne z cieniem kontaktowym; bez drugiego odczytu tej samej próbki; niższa precyzja tam, gdzie wynik ten sam. Cel: najmniej o połowę mniej pracy na piksel w kadrach `rynek`, `krakowskie`, `zdobienia`, `mega`. Dowód: 0 innych pikseli z zatrzymanym zegarem (dopuszczalne ±1 na kanał, z liczbą); gdy coś zmienia obraz, nie wchodzi, a trafia do arkusza z ceną.
2. **Trzecia klatka w locie tylko wtedy, gdy pomaga** (reguła z #2113, `GpuPacer`). Gdy klatkę trzyma karta, trzecia jej nie skraca, a opóźnia sterowanie o czas klatki (tu ok. 46 ms). Reguła z czasu pracy procesora i gotowości karty, z histerezą, bez nazw kart. Krakowskie z 27.12 (trzymał je pacer, zysk 8 ms) ma dalej dostać trzy: test na atrapie z obydwoma pomiarami.
3. **Pomiar `?koszt=moc`:** na jednym Rynku i przy jednym starcie, ile kosztuje każda część `full`: kreska, mokra ulica (odbicie), światło neonów, mrok, okna, każda między dwiema bazami, do 5 minut, wynik do skopiowania. Części z osobnym programem idą kolejnymi stronami jak `?koszt=wyglad`; raport podaje też tempo pętli przed każdym oknem i ostrzega, gdy telefon zwalnia ponad 10 %.
4. Przebiegi mokrej ulicy (`wet-mirror-pass.ts`): policz tak samo jak w p. 1 i wypisz, co da się zdjąć bez zmiany obrazu. Wdrożenie tylko, gdy mieści się w tej zmianie.

## Nie wchodzi
Mniej pikseli z wyostrzaniem (zmienia obraz: osobny arkusz i decyzja użytkownika), mniej ludzi, zmiana dawnej kreski dla gracza bez `?look=`.
## Bramki i oddanie
`--auto-linie --base origin/main`, `pnpm gates` raz przez seki-heavy. Nie kończ, dopóki każda bramka nie da wyniku. Opis S/pr-lzejsza-moc.md z tabelą odczytów przed i po. Wpis w changelog.d.
## Kolizje
`dzielnice`, potem `zdobienia`: `npr/wall-*` i `toon-shader`: nie ruszasz.
