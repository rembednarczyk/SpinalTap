# ADR-0079 E3h / K2: mniej pikseli z wyostrzaniem, próba do zdjęć
Najpierw `brief-rules.md` (ten sam katalog), ADR-0079 (wiersze E3e, E3h i ósmy pomiar), `docs/plany/odchudzanie-miasta.md` K2.
## Cel
Użytkownik ma zobaczyć na zdjęciach, co traci obraz przy mniejszej liczbie pikseli, i zdecydować. Ta porcja niczego nie włącza: domyślny obraz gry ma być taki sam co do piksela.
## Dziś
- `engine/src/renderer/stage.ts` `setRenderResolution(0,5..1)` zmniejsza całe płótno, resztę powiększa przeglądarka (dwuliniowo). Na `low` wyostrzania nie ma (`quality.ts` `sharpen: 0`), na `high` jest `edgeAmount 0.25` po FXAA.
- HUD jest w DOM, więc zostaje ostry niezależnie od wyniku.
- Pomiar na telefonie: Rynek z pełnym wyglądem 48,7 ms, cel 33. Światło neonów 8,2 ms i tusz 3,3 ms zależą od liczby pikseli.
## Zakres
1. Parametr `?piksele=<udział>[,<sposób>]` w `boot-params.ts`; udział 1, 0,85, 0,7, 0,6; sposób `zwykle` (jak dziś), `ostro` (wyostrzanie świadome kontrastu na małym obrazie), `skala` (ostatni przebieg powiększa obraz z wykrywaniem krawędzi i wyostrza, płótno w pełnej rozdzielczości). Sposób, który na telefonie kosztuje więcej, niż oddaje, odrzuć i napisz dlaczego.
2. Shader własny albo na wzór AMD FSR 1 (MIT: wtedy wpis w `packages/ui/src/credits/credits.ts` i nota w pliku). Bez nowych zależności.
3. Kreska tuszu, napisy na szyldach i cienkie kable to miejsca, gdzie strata wyjdzie pierwsza: dobierz siłę tak, żeby nie robiła białych obwódek wokół tuszu i nie migotała w ruchu.
4. Parametr działa razem z `?koszt=moc`, a wynik pomiaru podaje udział i sposób.
## Zdjęcia (na GitHubie, narzędzie `tools/zdjecia`, `--ci`)
Deptak nocą, Rynek nocą w deszczu, Rynek w południe, twarz Seki z 3 m, jazda Krakowskim; `quality=low&look=full` w rozmiarze telefonu 2400x1080 px fizycznych (900x405 CSS, skala jak w telefonie) i jeden kadr `high` 1600x900. Każdy w wersjach: 1, 0,85, 0,7, 0,6 najlepszym sposobem oraz 0,7 `zwykle`. Do tego wycinki 3x: szyld, kable, twarz. Plansza z podpisami „udział pikseli, sposób” i film 5 s chodu po deptaku dla 1 i 0,7 (migotanie).
## Dowód
- bez parametru obraz identyczny co do piksela i ta sama liczba przebiegów (test);
- czas klatki na tej maszynie tylko jako względny; koszt przebiegu na telefonie oszacuj operacjami na piksel i napisz, że to szacunek;
- w kłamstwa o zysku nie wchodzimy: ms na telefonie zmierzy użytkownik adresem podanym w raporcie.
## Kolizje
Cieniowanie C4 zmienia `boot-params.ts`; tusz i mgła mają własne bufory liczone od rozmiaru obrazu (`ink-reach-pass.ts`, `mist-tiles-pass.ts`): sprawdź je przy każdym udziale.
