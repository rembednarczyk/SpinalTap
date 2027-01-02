Lampiony na deptaku odbijają się w mokrym bruku także wtedy, gdy kamera patrzy w dół, a w dzień widać ich kolor. Kable nie zasłaniają już postaci z muralu i nie zahaczają o szyld NEON KOI (ADR-0143, G-2152, G-2223, G-2214). Zmiana jest za `?look=full` i `?look=full,elewacje`; bez parametru inaczej wisi tylko losowy kabel przy szyldzie NEON KOI.

## Co widać
- **Mokry bruk:** przy pochyleniu 14-30 stopni zamiast gładkiego fioletu są pionowe smugi w pięciu barwach lampionów. Skośne jasne strzępy z lewej zniknęły.
- **Tylko pod lampionami:** smugi są tam, gdzie nad ulicą wiszą lampiony albo kurtyny neonów. Rynek i brama Muzeum Historii Miasta Lublina wyglądają jak na main. Gdy kamera patrzy w dół stromiej niż 30 stopni, smugi gasną, od 42 ich nie ma.
- **Kable:** mural patronki z 15 m ma odsłoniętą twarz, szyję i dłoń, losowy kabel omija szyld NEON KOI, a najniższe kable przy x 352-360 wiszą wyżej.
- **Dzień:** szkło jest jaśniejsze, turkus i fiolet najbardziej.
- **Jakość `low`:** bruk bez smug, program bez zmian.

## Dowód
- Testy zmiany padają na plikach z main i przechodzą z nią (`pnpm dowod`).
- Mutacje `docs/mutacje/adr0143-lampiony.json`: @@MUT@@
- Kabli jest nadal 48, lampionów 641, więc trójkąty bez zmian.
- Migawka `nadbudowy-2077` jest nowa, bo lampiony wiszą w innych miejscach (4,1% pikseli). Obejrzana.

## Koszt
Czas procesora na klatkę (SwiftShader). `high`: kadr `mega` +0,1% i pochylenie 22 stopnie od -0,2% do +1,2% względem main. @@KOSZT@@ `low`: od -0,1% do +1,0%. Rozrzut samego pomiaru to 1-5%, więc limitu 0,5% nie da się potwierdzić.

## Znane braki
- Z x 300 napis CEBULARZ jest czytelny, ale kabel nadal przecina litery L i A: żaden z ok. 45 sprawdzonych układów nie mieścił się w testach.
- Lampion na tle nieba w dzień jest nadal ciemniejszy od nieba (luminancja 75 wobec 107; na main 36).
- Mrugające piksele w kadrze `mega`: main 1,150%, po zmianie 1,160%. Granica 0,40% jest przekroczona już na main.
- Nie sprawdzono na prawdziwym telefonie ani na karcie graficznej.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
