# ADR-0132 E14a: całe ciało Seki i warstwa podstawowa pod ubraniem
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). Plan: docs/plany/warstwy-ubran.md, sekcje „Bielizna jako warstwa podstawowa”, „Ryzyka”, wiersz E14a.

## Cel
Dziś pod ubraniem Seki są dziury, więc żadnej części stroju nie da się zdjąć. Ten etap daje jednolite ciało ze stopami i stałą warstwą podstawową jako podkład pod ubrania na warstwach. Gracz w tym PR-ze nie widzi żadnej zmiany: strój zostaje ten sam, zdejmowanie ubrań dochodzi w E14c–E14e.

## Zasady wyglądu (twarde)
- Dorosła osoba, 27 lat, zwykła naturalna figura o wymiarach ciała dokładnie takich jak dziś w grze (#2262). Niczego nie podkreślamy ani nie powiększamy.
- Warstwa podstawowa należy do ciała: matowy, kryjący materiał, góra granatowa z czarną taśmą, dół śliwkowo-granatowy z czarnym pasem. Krój według arkuszy `/root/wzor-seki/bielizna/` (tylko oglądaj). Nic nie prześwituje, pod materiałem nie modelujemy żadnych szczegółów anatomii, także w siatce i w teksturach.
- Arkusz: wyprostowana, neutralna postawa, te same zwykłe widoki ortograficzne całej postaci co dotąd. Bez osobnych ujęć, zbliżeń, póz i animacji. Tkanki miękkie jak pod ubraniem.
- Warstwę ma wyłącznie Seki. Żadna inna postać, a zwłaszcza dziecko, nie ma jej w plikach ani w kodzie: pilnuje tego test.
- Arkuszy wzoru ani ich przeróbek nie kopiuj do repo, worktree, S, PR-a ani na GitHub. Obrazy tego etapu zapisuj w `/root/wzor-seki/e14a/`.

## Zakres
1. Ciało w jednej siatce bez dziur: tors, ramiona, nogi i stopy. Blizny, wszczepy i proteza jak dziś.
2. Warstwa podstawowa jako osobny materiał tej siatki albo cienka siatka na niej, z kolejnością 0 w karcie.
3. Podział trójkątów ciała na strefy z planu (ok. 24), zapisany w pliku, bez użycia w grze.
4. Gra dalej ładuje dzisiejszy strój: trójkąty ciała pod ubraniem nie trafiają do rysowanej siatki, obraz identyczny, liczba rysowanych trójkątów i wywołań bez zmian.
5. Pomiar: rozmiar pliku, pamięć modeli (limit 300 MiB), trójkąty w pliku i na ekranie, wariant KTX2.

## Przyjęcie
Zero dziur i brzegów w siatce ciała poza szyją i protezą; w chodzie, biegu, kucaniu i siadzie warstwa podstawowa nie przebija się z ciałem ponad 1 mm; obraz Seki w stroju bez różnic; testy `seki-trousers`, `garment-assets`, `upper-fit`, `arm-lean`, `ktx2-models` zielone bez luzowania. Arkusz ogląda i przyjmuje użytkownik.

## Budowa
`python3 -I tools/blender/characters/seki/build.py --out X.vrm` (ok. 38 s). `pnpm -s wypiek:ktx2 <plik>` nadpisuje `ktx2/raport.json` tylko swoim wpisem: scal go z raportem z main. Kolizje: C4 zmienia `npr/*`, E14j ruch rąk; nie dotykaj ich. Jedna przeglądarka naraz.
