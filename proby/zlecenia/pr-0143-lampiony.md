Lampiony na deptaku odbijają się w mokrym bruku także wtedy, gdy kamera patrzy w dół, a w dzień widać ich kolor. Kable nie zasłaniają już postaci z muralu i nie zahaczają o szyld NEON KOI (ADR-0143, G-2152, G-2223, G-2214). Zmiana jest za `?look=full` i `?look=full,elewacje`.

## Co widać
- **Mokry bruk:** przy pochyleniu 14-30 stopni zamiast gładkiego fioletu są pionowe smugi w pięciu barwach lampionów. Skośne jasne strzępy z lewej zniknęły.
- **Kable:** mural patronki z 15 m ma odsłoniętą twarz, szyję i dłoń, losowy kabel omija szyld NEON KOI, a najniższe kable przy x 352-360 wiszą wyżej.
- **Dzień:** szkło jest jaśniejsze, turkus i fiolet najbardziej.
- **Jakość `low`:** bruk bez smug, program bez zmian.

## Dowód
- Testy zmiany padają na plikach z main i przechodzą z nią (`pnpm dowod`).
- Mutacje `docs/mutacje/adr0143-lampiony.json` z progami i liniami: 103 z 106 wykryte. Trzy pozostałe to gęstość próbkowania długości kabla (`MEASURED`) i `<=` zamiast `<` przy ostatnim lampionie; nie zmieniają obrazu.
- Kabli jest nadal 48, lampionów 641, więc trójkąty bez zmian.
- Migawka `nadbudowy-2077` jest nowa, bo lampiony wiszą w innych miejscach (4,1% pikseli). Obejrzana.

KOSZT

## Znane braki
- Z x 300 napis CEBULARZ jest czytelny, ale kabel nadal przecina litery L i A: żaden z ok. 45 sprawdzonych układów nie mieścił się w testach.
- Lampion na tle nieba w dzień jest nadal ciemniejszy od nieba (luminancja 75 wobec 107; na main 36).
- Mrugające piksele w kadrze `mega`: main 1,150%, po zmianie 1,160%. Granica 0,40% jest przekroczona już na main.
- Nie sprawdzono na prawdziwym telefonie ani na karcie graficznej.
