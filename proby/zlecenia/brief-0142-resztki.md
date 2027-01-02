# ADR-0142, drobne wady nowego cieniowania postaci
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. ADR: docs/adr/0142-cieniowanie-arkuszowe-postaci.md (wygląd przyjął użytkownik: „Tak, cieniowanie odpowiada”). Narzędzia zdjęć: `pnpm podglad` (S/podglad-zywo.md) i `pnpm -s podglad:postac`.

## Cel
Nowe cieniowanie jest w grze (#2271). Ta porcja usuwa drobne błędy obrazu, które wyszły w ocenach. Kolory, próg światła, kontur z odległością i koszt zostają takie, jakie są.

## Lista (sprawdź na dzisiejszym main, czy wada jeszcze jest; gdy nie, napisz i pomiń)
1. Kreski konturu w szczelinach włosów Kaito i czarne strzępy za uchem.
2. Przerywana linia na brzegu szelek Ume.
3. Białe światło z tyłu na Mei i na brązowowłosej dziewczynie z tłumu: rant zamiast miękkiej krawędzi.
4. Kropkowane włosy Hany z ok. 3 m.
5. Cienkie cienie, które migają na twarzach w ruchu (rzęsy, oprawki, kosmyki).
6. Jasna plama na czole Moriego.
7. Plamy w tłumie z brzegami siatki zamiast gładkiej granicy światła.
8. G-2388: test, który pilnuje wielkości kroku pracy nad plikiem postaci (`PER_STEP` w `fringe-shade.ts` i `head-form.ts`).
9. G-2387: lalka w ekwipunku liczy plik tymi samymi krokami co ulica; do końca liczenia widać poprzednią postać albo puste tło, nigdy pół postaci.

Każdy punkt: przyczyna, poprawka, zdjęcie przed i po. Gdy naprawa jednego wymaga zmiany przyjętego wyglądu albo przebudowy, zostaw go i opisz w jednym zdaniu. Modeli i tekstur nie przerabiaj, pochylonych głów (poza) nie ruszaj.

## Przyjęcie
Wada znika z 2, 3 i 5 m, w słońcu i nocą pod neonem, na `low` i `high`; poza miejscami wad obraz postaci różni się najwyżej o 1/255; wywołania na Rynku do 364, koszt klatki w granicach 1 %; w ruchu (krótki film 3 s, chód Kaito, Mei i Hany) nic nie miga mocniej niż dziś.

## Kadry
Arkusz przed | po, wiersz na każdą wadę (zbliżenie głowy i barków w zwykłej postawie) i jeden rząd całej obsady.

## Kolizje i maszyna
Równolegle: #2273 (`npr/fewer-pixels.ts`, `grading.ts`, `line-art.ts`, `stage.ts`), ciało Seki (`seki.vrm`, generator), kucanie (`clips/*`). Omijaj te pliki. Jedna przeglądarka naraz, VITEST_MAX_WORKERS=1, dysku ok. 3,5 GB: `dist` i klatki usuwaj po sobie.
