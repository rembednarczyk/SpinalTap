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

## Runda 2 (02.01, po przyjęciu obrazu 9, 7, 8, 10, 7,5) i domknięcie
Układ, kolory i krycie są dobre. Użytkownik chciał warstwy takiej jak na arkuszach, więc przed pokazaniem mu arkusza popraw krój:
1. Dół: dolny brzeg materiału z przodu 25-30 mm niżej (środek ok. 100 mm wysokości), z tyłu 20-25 mm niżej (ok. 147 mm). Górny pas najwyżej 10 mm od dzisiejszego miejsca.
2. Taśmy na plecach proste, stałej szerokości 12-15 mm, schodzące się w kanciastą ramę nad poziomą taśmą, jak na arkuszu rysunkowym. Paski na biodrach z załamaniem przy pasie.
3. Brzegi materiału gładkie (odchyłka od łuku do 2 mm).
4. Kolana: dwa krótkie łuki kreski albo nic zamiast rozmytej poziomej plamy. Obwodów, sylwetki, twarzy, włosów i wszczepów nie zmieniaj; prześwitu między udami nie ruszaj, jeśli wymaga zmiany obwodów albo osi nóg.
Zasady wyglądu z góry briefu obowiązują bez zmian: te same zwykłe widoki całej postaci, bez zbliżeń.
Nowy arkusz `/root/wzor-seki/e14a/ark2.png` (wzór | po) dla użytkownika. Bez jego zgody PR nie wchodzi.

Domknięcie:
- pomiar z sekcji „Przyjęcie”: chód, bieg, kucanie i siad, warstwa względem ciała do 1 mm (gdy to ten sam materiał jednej siatki, pokaż, że przebić nie może, i zmierz rozciąganie brzegów); ile ciało wystaje przez kurtkę i spodnie w tych pozach, jako liczby dla E14c, bez naprawy;
- licencja: stopy pochodzą z `mori.vrm` (VRoid Hub 1.0), ciało z `base-female.vrm` (CC0). Sprawdź w metadanych VRM i w `packages/app/public/models/README.md`, że warunki pozwalają na przeróbkę i łączenie, popraw wpis `seki.vrm` w `packages/ui/src/credits/credits.ts`; gdy warunki nie pozwalają, weź stopy z pliku CC0;
- test, że warstwę ma tylko Seki (także w kodzie i danych), test stref (suma stref = całe ciało, bez powtórzeń), test, że gra nie rysuje siatki ciała i nie wysyła jej do karty;
- wiersz E14a w ADR-0132 i w `docs/plany/warstwy-ubran.md`, karta postaci, raport KTX2 scalony z main, wlanie origin/main (jest już #2271, nowe cieniowanie: sprawdź, że `filedNormalsOf` i praca głowy nie liczą nowej siatki).
