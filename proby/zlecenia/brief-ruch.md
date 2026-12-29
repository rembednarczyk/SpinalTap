# Pełny ruch kości z animacji: pomiar i próba na Seki (G-2252)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/ruch, gałąź feat/pelny-ruch-szkieletu (z origin/main 8e16b4f49). Praca LEKKA: jedna przeglądarka naraz, przez seki-heavy.

## Zgoda użytkownika (29.12, „Tak”)
Pomiar strat, próba na Seki (pełny ruch dłoni, obojczyków, kręgosłupa i stóp w pięciu ruchach: chód, bieg, cios, przewrót, wstawanie) i płaska dłoń przy wstawaniu. Film: oryginał | dziś | nowe. Reszta obsady i włączenie w grze dopiero, gdy film spodoba się użytkownikowi. Dlatego wszystko stoi za przełącznikiem domyślnie WYŁĄCZONYM; bez niego gra jest bajt w bajt jak dziś (test).

## Co wiadomo (sprawdź, zanim oprzesz na tym kod)
- Modele vrm mają 54 kości: obojczyki, spine/chest/upperChest, neck, toes, 30 palców. Kości nie dorabiasz.
- Klip (`clips/body-clip.ts`, `tools/animations/src/{import,body-math}.ts`) trzyma: obrót klatki, głowy, KIERUNKI ramienia, przedramienia i dłoni, punkty nóg. `armTurns` w `clips/pose-lay.ts` składa z kierunków najkrótszy obrót, więc ginie obrót kości wokół własnej osi (nawrócenie dłoni i przedramienia). `model-rig.ts` nie rusza obojczyków (ramię wisi od `rig.chest`), stopy trzyma na goleni (`toes-up.ts`), palców stóp nie rusza; kręgosłup dostaje stałe udziały obrotu klatki (`spine-bend.ts`).
- Obliczenie na 31 plikach (S/straty.mjs, powtarzalne: `node S/straty.mjs`): dłoń mediana 21, p90 74, najwyżej 134 stopnie; obojczyk 14/25/46; palce stóp 4/17/63. To odtworzenie wzorów poza grą, nie pomiar w grze: część mediany to stałe przesunięcie pozy wyjściowej.
- S/dlon-wst.mjs: w `Getting Up.fbx` lewa dłoń przy podparciu jest już w ORYGINALE 75-78 stopni od płaskiej (prawa 38-48), nadgarstek 14-19 cm nad ziemią. W `Stand Up.fbx` leżące dłonie: oryginał 41-65, u nas 84-90.
- Pliki: /root/mixamo/{Female Locomotion Pack,Action Adventure Pack,Action Adventure Pack (1),combat,wybudzenie}. Ciosy: Punching, Cross Punch. Reszty paczek nie ma lokalnie; `import.ts --only` zostawia inne klipy. Brak pliku zgłaszasz, nie szukasz go. Pliki FBX, klatki i modele Mixamo (X Bot) nie idą do repozytorium.

## Zrób
1. **Pomiar najpierw.** Narzędzie w tools/animations (`--porownaj`), które dla klipu liczy po klatkach kąt między kością oryginału a kością modelu w PRAWDZIWYM rendererze gry (silnik bez obrazu, jak `whole-figure.test.ts`), dla każdej kości osobno: obojczyk, ramię, przedramię, dłoń, trzy kręgi, szyja, głowa, udo, goleń, stopa, palce stóp. Porównuj obroty względem pozy wyjściowej, w układzie postaci, po zdjęciu stałej różnicy między pozą wyjściową Mixamo i VRM (opisz jak). Wynik: tabela klip × kość, dziś i nowe. To jest podstawa stałego testu; test w CI nie ma plików FBX, więc porównuje model z zapisaną tabelą obrotów, a zgodność tabeli z FBX sprawdza import.
2. **Zapis i odtworzenie.** Do klipu dochodzą pełne obroty kości (zaproponuj zwarty zapis; dziś body-clips.generated.ts ma 1,33 MB, podaj przyrost i ile dałoby 131 klipów). Standardowy retarget: obrót względem pozy wyjściowej, przeniesiony na pozę wyjściową modelu, z poprawką T/A. Nawrócenie dłoni rozkłada się na przedramię, nadgarstek nie skręca skóry jak cukierek. Obojczyk rusza barkiem razem z ramieniem; `reach` broni i `arm-room` muszą dostać prawdziwe miejsce barku. Wzorzec i nazwy z istniejących bibliotek (Unity Humanoid, UE IK Retargeter) podaj w dwóch zdaniach.
3. **Dosunięcie.** Pełne kąty na innych proporcjach nie trafiają w ziemię: stopy zostają na gruncie jak dziś (bez ślizgu większego niż dziś), a dłoń, która niesie ciężar, leży płasko.
4. **Płaska dłoń przy wstawaniu** (`gettingUp`, `standUp`, G-2252): dłoń na ziemi pod obciążeniem do 15 stopni od gruntu, nadgarstek do 90 stopni, palce lekko ugięte i rozłożone, wejście i zejście bez skoku; gdy przedramię nie pozwala, łokieć odchodzi, a dłoń zostaje. Najgłębsza dłoń do 1,5 cm w ziemi (dziś prawa przy zwykłym wstawaniu 4,5).
5. **Przełącznik** `?ruch=pelny` w `packages/app/src/boot-params.ts`, tylko Seki i tylko te ruchy. Przejścia między ruchem nowym i starym (np. chód → postój) bez skoku kości.
6. **Film** S/ruch/film{N}.mp4, 1280×720: trzy kolumny z podpisami „oryginał”, „dziś”, „nowe”, ta sama kamera, ta sama chwila klipu; chód i bieg z boku i z tyłu, cios, przewrót, wstawanie po ogłuszeniu i po powaleniu z boku i z bliska na dłonie. Oryginał: X Bot.fbx z klipem (three w przeglądarce albo Blender), dziś i nowe z prawdziwego renderera. Do tego pasek S/ruch/ark{N}.png do 1600 px. Obejrzyj film klatka po klatce, zanim oddasz: z nieruchomych kadrów ruchu nie ocenisz.
7. Zmierz bez obrazu: Kaito (mężczyzna) i nowy Mori, jeśli jest już w main: czy to samo działa bez zmian w kodzie. Tylko liczby.

## Czego pilnować
- Ubrania: rękaw, kurtka na barku i plecak przy ruchu obojczyka; ile mm ręki w ubraniu dziś i po zmianie.
- Ruch kobiety i mężczyzny bierze różne klipy; ranni, pijani, broń w ręku, osłona i czynności zostają jak dziś.
- Koszt klatki na postać (µs, `perf_hooks`, dziś | nowe) i pamięć klipów.
- Nie strój kątów ręcznie pod wygląd: miarą jest oryginał. Gdzie wierny ruch wygląda gorzej na naszej postaci, pokaż to w filmie i nazwij.
- Bez ADR-u, bramek i mutacji w etapie Obraz.

## Kolizje
reka2 (`clips/hands-over-ground.ts`, śmierci) i mori-gra pracują równolegle: ich plików nie zmieniasz, swoje rzeczy dajesz do nowych plików. Ciosy (G-2116) czekają na wynik tej próby. Limit 500 linii na plik: `model-rig.ts` jest duży, nowe rzeczy obok.

## Dopisek 29.12, 17:30: ZGODA UŻYTKOWNIKA na wdrożenie (ma pierwszeństwo przed tekstem wyżej)
Użytkownik po filmie S/ruch/film2.mp4: „Tak, zgoda na obydwa: pełny ruch z poprawkami i lżejsza kreska”. Główna gałąź jest scalona (dłonie zabitych #2196, `poseDown(rig)` bez czasu). Ta porcja, id ruch-seki:
1. **Trzy poprawki obrazu:**
   - wstawanie po ogłuszeniu, 0,6-1,4 s: łokieć w podparciu zgięty co najmniej 20-25 stopni, biodra najwyżej 6 cm i głowa najwyżej 10 cm niżej niż w oryginale; nadgarstek przez cały czas do 90 stopni, łokieć odchodzi na bok;
   - wstawanie po powaleniu, 1,6-2,7 s: oparta dłoń przesuwa się najwyżej 5 cm przy pełnym obciążeniu (albo krótkie oderwanie i drugie postawienie), stoi ok. 10 cm bliżej biodra od połowy podparcia;
   - wyjście z przewrotu: wstawanie rozłożone na 3-4 klatki więcej, głowa najwyżej ok. 25 px na klatkę filmu, jak dziś.
   Drobne, tylko gdy bez ryzyka: opuszki w przewrocie do 1 cm nad ziemią, zgięcie noska buta przy odbiciu 20-25 stopni, palce ręki idącej do przodu ugięte o 10-15 stopni więcej, szczelina rękawa przy barku.
2. **Włączenie u Seki na stałe** dla ruchów z próby (chód, bieg, ciosy, przewrót, oba wstawania). `?ruch=dawny` przywraca stary ruch do porównań i zniknie razem z porcją obsady. Inne postacie i pozostałe ruchy Seki bajt w bajt jak na main (test).
3. **Przejścia w prawdziwej grze:** chód-postój, bieg-postój, bieg-przewrót-bieg, cios w biegu i na postoju, powalenie-wstanie-chód, wsiadanie do auta, kucanie, wyjęcie i schowanie broni, plecak na plecach. Żadna kość bez skoku większego niż dziś (pomiar cm i stopni na klatkę przy 30 i 60 kl./s). Kadry i krótki film z gry obok filmu trzech kolumn.
4. **Stały test wierności:** kąt kości w silniku do zapisanej tabeli obrotów klipu, próg na ruch i kość z zapasem najwyżej 2 stopni nad zmierzonym; zgodność tabeli z FBX sprawdza import. Do tego dłoń przy wstawaniu do 15 stopni od gruntu i do 1,5 cm w ziemi, poślizg, nadgarstek.
5. **Domknięcie:** `model-rig.ts` ma 533 linie, limit 500 (na main 503 z zapadką): nowe rzeczy poza nim. Zasięg ciosu w symulacji bez zmian; zmierz, o ile dalej sięga teraz pięść i czy trafia w ciało przy najmniejszej i największej odległości ciosu (dane do G-2116). Migawki e2e, które się zmienią, obejrzyj i wymień. Koszt µs na postać i rozmiar klipów. ADR: osobny wpis „pełny ruch” w ADR-0090 jest w archiwum, więc dopisz tam, gdzie wskazuje `docs/adr` dla animacji, albo krótki nowy ADR; użyj `docs/agenci-kroki/wzorce.md`.
6. **Dane dla porcji obsady (tylko liczby):** Kaito, Ume, dowolny przechodzień, nowy Mori (worktree mori-gra ma jego plik, jeśli nie ma go w main): te same ruchy, odchylenie kości i dłonie w ziemi, bez zmian w kodzie.
Filmy i paski tej porcji idą do S/ruch/seki/ (film1.mp4, ark1.png i dalej). Poprzednie w S/ruch/ zostają: film2.mp4 to wersja, którą przyjął użytkownik; w pasku pokaż też kolumnę z niej dla trzech poprawek.
Kolizje teraz: `mori-gra` (pose-room, character-activities, ground), `klatki` (budowa postaci: buildCivilian, skinCharacter, podgląd menu), `malunek-nadbudow` (npr).

## Dopisane 29.12 22:25: czerwone testy z CI PR #2211 (sha 9550e0545), do naprawy w tej zmianie
Logi: S/ruch/seki/ruch-ci-*.log. `test:related` ich nie wybrał: dopisz pominięte zależności w `tools/test-related/data/far.json`, żeby następnym razem padły lokalnie. Progów nie zmieniasz i testów nie rozluźniasz.
1. `arm-load.test.ts`, sześć przypadków (kamizelka kuloodporna, kurtka Hebi, kurtka Seki, trzy stroje Tessena): w chodzie 1,4 m/s ręka wchodzi w kurtkę do 2,9 cm przy progu 1,2 cm.
2. `arm-clip.test.ts`: w chodzie dłoń Seki 1,0 cm w ciele, próg 0.
3. `arm-jog.test.ts`: trucht 3,5 m/s, odległość 3,7 cm przy progu 3,4.
4. `vest-plate-model.test.ts`: w biegu 2 wierzchołki przechodzą przez kamizelkę o 0,2 cm.
5. `lying-jump.test.ts` (G-2237): po 0,6 s wstawania 0,625 zamiast 0,607, próg 0,0005.
Kierunek: decyzja użytkownika 27.12 „ręce naturalnie, ubranie ustępuje” (kości luzu ubrania, `renderer/cloth-room.ts`, `pose-room.ts`): najpierw sprawdź, czy ustępowanie w ogóle liczy się dla pełnego ruchu, bo te testy przechodziły dla dawnego chodu. Rąk nie odsuwaj na stałe od ciała. Dla 5 ustal, czy zmienił się sam pomiar (nowy klip wstawania), czy ciągłość ruchu; w pierwszym wypadku opisz to z liczbą, zanim ruszysz oczekiwanie.
Po poprawce puść lokalnie całe grupy `arm-*`, `lying-*`, `vest-*`, `*-clip*`, `model-*` (po kawałku, przez seki-heavy) i sprawdź film chodu w kurtce i w kamizelce: ruch przyjęty w obrazie ma się nie zmienić.
