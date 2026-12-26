# Zlecenie: kreska bez drugiego rysowania miasta, próba (odchudzanie karty K1, razem z K3)

Najpierw S/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). Worktree /home/user/SpinalTap/.claude/worktrees/karta, gałąź perf/kreska-karta, baza origin/main (dokumenty z pomiarem są już w main). Plan: `docs/plany/odchudzanie-miasta.md` („Wynik 0b”, etap 5, rezerwa 8), pomiar: ADR-0079 „Czwarty pomiar”. Glitch G-2103.

## Po co
Na telefonie użytkownika klatkę trzyma karta (31,5 ms). Kreska z buforem geometrii kosztuje 6,4 ms, tyle co połowa pikseli: `LineArt` (`npr/line-art.ts`) każe Babylonowi (9.32) narysować miasto drugi raz do bufora głębokości i normalnych. 5,29 → 2,75 mln trójkątów, 368 → 240 wywołań. 6,4 ms to górna granica: jest w niej też sam przebieg kreski i cień kontaktowy.

## Warunek nadrzędny
Kreska i cień kontaktowy wyglądają tak samo, dziś i pod `?look=full` (tam kreska jest malowana: `painted-ink.ts`, znaczniki światła w alfie obrazu). Różnica widoczna w obrazie wraca do użytkownika, nikt jej sam nie przyjmuje.

## Etap A: próba i wybór drogi (bez wdrożenia, najwyżej pół dnia)
Policz najpierw, z czego składa się koszt: trójkąty bufora według rodzaju (ściany, meble uliczne, postacie, auta, reszta) i według odległości (do 25, 70, dalej). Rynek 20:00, kadr z pomiaru (`rynek-modele`), Krakowskie, dach.
Drogi do porównania:
1. **Meble w kaflach 64 m** (K3) z pomijaniem poza kadrem: mniej trójkątów w OBU przebiegach, obraz bez zmian z założenia. Bez mebli trójkątów jest 2,13 zamiast 5,19 mln.
2. **Meble dalej niż zasięg kreski poza buforem.** Kreska gaśnie na 70 m i porównuje sąsiada do 74,9 m; próba kreski malowanej sięga dalej, sprawdź jej zasięg. UWAGA: etap 5 pokazał, że pominięta siatka zmienia piksele na krawędziach (bufor ma tam 0, jak niebo). Opisz, czy dla mebli stojących na tle ścian jest inaczej.
3. **Głębokość i normalne z tego samego przebiegu co obraz** (kilka celów naraz, WebGL2). Największy możliwy zysk. Zagrożenia do sprawdzenia w kodzie przed pisaniem: wielopróbkowanie obrazu (`npr/msaa.ts`) uśrednia głębokość i normalne na krawędziach, czyli tam, gdzie powstaje kreska; każdy materiał miasta (`toon-shader.ts` i inne wypisujące `gl_FragColor`) musi pisać drugi cel; przezroczyste siatki i `GlowLayer`; kompilacja przy starcie (`pass-warmup.ts`); przepustowość pamięci na karcie kafelkowej telefonu.
4. **Głębokość z obrazu, normalne policzone z głębokości.** Mniej pamięci niż 3; ryzyko: inne kreski na łagodnych załamaniach.
Dokumentację Babylona 9.32 czytaj w `node_modules`, nie z pamięci.

Oddajesz: tabelę (trójkąty i wywołania przed i po na trzech kadrach, piksele ponad próg 0,2, ryzyko, rozmiar pracy) i jedną rekomendację. Droga, która nie da się zmierzyć bez karty, ma dostać wariant w `?koszt=karta` (`packages/app/src/city-cost*.ts`, `engine/src/renderer/trial/city-cost.ts`), żeby telefon rozstrzygnął.

## Etap B: wdrożenie wybranej drogi
Osobne zlecenie po obejrzeniu A przez orkiestratora. Limity w `tools/perf-budgets.json` wtedy schodzą w dół.

## Kolizje
Nie ruszasz: `wall-paint.ts`, `paint-pass.ts` (farba), `drones/*`, lampionów w `mapcity/superstructure/*`, `character-animation.ts`, `sheet-*.ts`. Tłum, liczba ludzi i mebli bez zmian. Złoty hash bez zmian (zmiana tylko w engine i app).

## Czego nie wolno obiecać
Zysku w milisekundach na telefonie. Maszyna nie ma karty: podajesz trójkąty, wywołania i piksele.
