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
