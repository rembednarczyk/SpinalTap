Naprawia: G-2104, G-1399, G-2092, G-2093, G-2094, G-2095, G-2096, G-2097, G-2098

Ręka, która niczego celowo nie dotyka, wisi przy ciele i nie wchodzi w ciało ani w ubranie. Kąt ramienia zależy od miejsca w kroku, a nie od najszerszego miejsca całego cyklu. Dłonie siedzących leżą na udach.

## Przyczyny i zmiany
- **G-2104** (ręce za daleko od ciała): jeden kąt na cały krok musiał minąć najszersze miejsce. `arm-clear.ts` ustawia rękę w każdej klatce według odległości od ciała, które stoi teraz (`body-now.ts`). Przy ruszaniu i stawaniu ręka przechodzi sprzed biodra płynnie.
- **G-2104, zwykły bieg 3,5 m/s** (podstawowe tempo Seki): nogi biegły z klipu już od 2 m/s, a ręce machały proste jak w chodzie. Mają teraz pozę truchtu (`jogArm`, `jogOf` w `arm-room.ts`): ramię w tył, łokieć zgięty 69 do 85 stopni, dłoń przy pasie. Przejście do niej i z niej trwa 0,3 s. Reguła działa od 2 do 5,5 m/s. Ręka z bronią zostaje przy broni.
- **G-2104, ranny idzie**: ręka omijała udo chorej nogi z zapasem trzymanym przez cały krok. Teraz odsuwa się i wraca szybciej (`LIMPS`).
- **G-2092, G-2093** (znak): ogłuszenie i skok skręcały ręce do ciała. Pozy podają „o ile od ciała”, a znak stawia jedna funkcja `outBy`. Przy wybiciu ręka wychodzi ze zwisu przez cztery klatki.
- **G-2094** (daleki tłum): telefon, picie i zamiatanie miały ręce w tułowiu.
- **G-2095** (sprint z przodu): dłoń z przodu wymachu idzie do osi, nie na zewnątrz.
- **G-2096** (telefon do chodu): ręce schodzą 1,6 s, wolniej niż reszta pozy.
- **G-2097, ranny stoi**: dwa z trzech klipów zginają się do kolan i machają rękami przez brzuch i uda. Ręce biorą teraz ze spokojnego klipu, dodatkowy skłon jest o połowę mniejszy, a w spodniach obie dłonie opierają się o uda (`hands-on-thighs.ts`). Gdy ranny staje z chodu, dłoń omija udo w drodze na nie (było do 41 mm w nodze przez 8 do 20 klatek, jest do 6 mm przez jedną).
- **G-2097, siad**: dłonie leżą na udach (`restHands`), wcześniej wisiały 9 do 13 cm nad nimi.
- **G-2097, papieros**: klip był ucięty tak, że na szwie pętli lewa dłoń spadała z biodra w trzech klatkach. Koniec klipu przechodzi łagodnie w jego początek.
- **G-2098** (kurtka założona w grze): kąt liczony raz po założeniu ubrania, z grubością mankietu.
- **G-1399** (torba i skrzynka): torba wisi z prawej pięści obok nogi, skrzynka leży poziomo między dłońmi (`carried-load.ts`).
- Ręka obraca się z ciała 1,5 rad/s i trzykrotnością brakującej drogi na sekundę. Wcześniejsze 6 rad/s dawało do 12 cm w klatce.
- `spring-bones.ts`: to samo liczone bez nowych obiektów w klatce (`spring-bones-same.test.ts`).

## Pomiary, main i po
Dłoń i przedramię: najgłębiej w ciele. Skok: najwięcej, ile nadgarstek przechodzi w klatce przy 30 kl./s.

**Ranny stoi, cały cykl klipu (181 klatek, ziarno 1), lewa / prawa, mm**

| postać | dłoń main | dłoń po | przedramię main | przedramię po | skok main | skok po |
|---|---|---|---|---|---|---|
| Kaito | 69 / 67 | 3 / 0 | 64 / 67 | 0 / 0 | 58 / 48 | 39 / 42 |
| Tetsu | 67 / 65 | 2 / 0 | 66 / 65 | 0 / 0 | 57 / 48 | 42 / 41 |
| Kurosawa | 64 / 61 | 1 / 0 | 66 / 72 | 4 / 30 | 56 / 49 | 41 / 40 |
| Hana | 34 / 97 | 0 / 0 | 31 / 55 | 0 / 0 | 51 / 44 | 38 / 34 |
| Seki | 10 / 48 | 0 / 0 | 17 / 55 | 1 / 2 | 52 / 43 | 35 / 39 |
| Mei | 17 / 48 | 0 / 0 | 21 / 52 | 0 / 2 | 49 / 41 | 36 / 34 |

Trzeci klip (ziarno 7): dłoń 0 mm u wszystkich (main do 49), skok 32 do 68 (main 66 do 110). Klip spokojny (ziarno 2): 0 mm, skok do 24 (main do 13).

**Zwykły bieg 3,5 m/s i chód rannego 1,4 m/s, lewa / prawa**

Odstęp to średnia odległość dłoni od ciała i ubrania, w mm. „W ciele” to najgłębsze miejsce, w mm.

| postać | bieg main | bieg po | chód 1,4 po | ranny idzie, odstęp main | odstęp po | w ciele main | w ciele po |
|---|---|---|---|---|---|---|---|
| Seki | 73 / b.d. | 22 / 24 | 26 / 28 | 27 / b.d. | 31 / 31 | 31 / 0 | 3 / 0 |
| Mei | 69 / 74 | 25 / 23 | 24 / 26 | 22 / 27 | 30 / 30 | 33 / 9 | 6 / 0 |
| Hina | 53 / 57 | 19 / 18 | 18 / 20 | 17 / 21 | 23 / 23 | 25 / 6 | 4 / 0 |
| Hana | 57 / 65 | 26 / 22 | 28 / 21 | 20 / 44 | 51 / 37 | 58 / 54 | 0 / 5 |
| Ume | 49 / 68 | 15 / 21 | 27 / 26 | 72 / 37 | 55 / 27 | 0 / 0 | 0 / 0 |
| Tetsu | 88 / 93 | 18 / 20 | 25 / 20 | 80 / 36 | 58 / 32 | 18 / 6 | 6 / 0 |
| Kaito | 78 / 81 | 17 / 19 | 23 / 19 | 71 / 34 | 51 / 30 | 26 / 13 | 0 / 0 |
| Kurosawa | 105 / 110 | 17 / 20 | 32 / 26 | 62 / 72 | 73 / 36 | 18 / 0 | 0 / 0 |

- W biegu dłoń jest 0 mm w ciele, a skok nadgarstka to 17 do 30 mm na klatkę (main 29 do 80).
- Ranni mają ręce szerzej niż na main tylko tam, gdzie main ma dłoń w ubraniu. Średni kąt ramienia widziany z przodu, lewa: Hana i Kurosawa 29 stopni (main 21), Hina i Mei 24 (21), Seki 23 (21). Klip przechyla tułów w bok od chorej nogi, a jej udo wypycha spódnicę.
- Prawa ręka Seki na main ma pistolet w dłoni w tym pomiarze, więc nie ma z czym jej porównać.
- Ranna Hana ma prawą dłoń do 17 mm w spódnicy przez jedną klatkę innego miejsca cyklu (main 54).
- Zatrzymanie z biegu: nadgarstek do 97 mm w klatce u Kaito, Tetsu i Kurosawy, 51 do 66 u pozostałych. Przed tą zmianą 80 u Seki, 74 u Hany.

Przejścia rannego, najwięcej skoku w klatce, main i po, mm: siada (Tetsu i Kurosawa) 118 do 145 i 96 do 115; cios (Tetsu i Kurosawa) 211 do 310 i 158 do 214, dłoń w ciele do 73 i do 46; cios, Seki i Mei: dłoń w ciele przez 3 klatki zamiast 15, ale u Seki najgłębiej 92 zamiast 68; skok (cztery postacie) 149 do 420 i 124 do 256.

**Reszta**

| miara | main | po |
|---|---|---|
| siad, dłoń nad udem | 9 do 13 cm | Kaito i Kurosawa 5 do 8 mm, Tetsu 10, Hana 18, Mei 33, Seki 36 |
| siad, przedramię Kurosawy w bluzie | 50 mm | 0 mm |
| papieros, skok na szwie pętli, lewa | 27 do 47 mm (nasza poprzednia wersja 98 do 125) | 18 do 33 mm |
| wybicie, skok | 154 do 228 mm | 82 do 180 mm |
| średnia odległość dłoni w chodzie | 35 do 87 mm | 14 do 30 mm |
| ogłuszenie, dłoń w ciele | 68 do 168 mm | do 11 mm |
| czas procesora na pozowanie, 5 par w Node, zmierzone przed ostatnimi uproszczeniami | 100% | chód 70%, siad 80%, ranny 78% |

## Odstępstwa: gdzie skok nadgarstka urósł
Najwięcej z ośmiu chwil startu, lewa / prawa, mm. Ręka omija nogę albo ubranie, w które na main wchodziła, więc w tych miejscach rusza się szybciej.

| ruch | skok main | skok po | dłoń w ciele main | po |
|---|---|---|---|---|
| chód, Seki lewa | 18 | 40 | 0 | 0 |
| chód, inni | 8 do 20 | 15 do 31 | 0 | 0 |
| krok w lewo | 7 do 20 | 8 do 46 | do 35 | 0 |
| krok w prawo | 7 do 20 | 8 do 47 | do 36 | 0 |
| ranny idzie, jedna chwila startu | 9 do 42 | 18 do 60 | do 58 | do 6 |
| kucanie, lewa: Tetsu, Kaito, Kurosawa | 19, 10, 18 | 35, 34, 41 | | Kurosawa 5 |
| kucanie i chwila po nim, pomiar drugiej kontroli: Tetsu, Kurosawa | 93, 109 | 140, 152 | | |
| torba w chodzie, lewa | 12 do 20 | 25 do 40 | do 42 | 0 |
| torba w chodzie, prawa | 24 do 40 | 13 do 19 | | |
| skrzynka odłożona, prawa | 31 do 50 | 29 do 79 | 0 | Hana 22, Kaito 7, Tetsu 4 |
| skrzynka odłożona, lewa | 82 do 124 | 70 do 95 | | |
| wstawanie z siadu | 37 do 98 | 60 do 104 | Hana 61 | 3 |
| siadanie | 50 do 109 | 62 do 108 | 0 | Hana 17 |
| obrót, Hana | 31 do 48 | 44 do 72 | 53 | 28 |
| tablet, Kurosawa i Hana prawa | 11 do 12 | 24 do 26 | 0 | 0 |

Zatrzymanie, telefon do chodu, odłożenie torby i wybicie mają skoki mniejsze niż na main albo równe (najwyżej 3 mm więcej).

Inne odstępstwa:
- Ranny w miejscu: prawe przedramię Kurosawy 25 do 30 mm w przodzie własnej bluzy w najgłębszym skłonie, prawe przedramię Hany 39 mm w spódnicy przez jedną klatkę trzeciego klipu, dłoń Ume przy kolanie do 18 mm przez jedną klatkę (main 31 mm przez 11 klatek).
- Wstawanie: dłoń Hany w sztywnej spódnicy do 32 mm przez trzy klatki, zależnie od chwili (main 72 mm przez sześć); przedramię Kurosawy 22 mm (main 51).
- Siadanie: przedramię Hany 26 mm (main 54).
- Ranny siada i wstaje: skok do 147 mm (main do 119), dłoń w ciele Hana 26 mm, reszta do 2 (main do 90), przedramię Hany 32 i Kurosawy 28 mm (main 68 i 55).
- Ręce w zwykłym biegu zmieniły się (brief paczki zakładał trucht bez zmian, zakres rozszerzono 26.12). Chód 1,4 m/s, sprint 5,95 m/s, stanie, siad, torba, skrzynka, kucanie, krok w bok, papieros i telefon są takie same jak przed tą poprawką (8 postaci, ta sama sonda). Po G-2097 zmieniło się wstawanie i chwila, gdy ktoś zostaje ranny: dłoń Hany 0 zamiast 24 mm w ciele, przedramię Kurosawy 0 zamiast 23. Tułów w chodzie i biegu to osobny etap.
- Siad Ume: jedna dłoń nad udem, druga niżej z boku, średnio 42 i 45 mm nad ubraniem.
- Najdalsze miejsce kroku: cel 60 mm, Tetsu i Kaito mają 62 do 67, Kurosawa 68.
- Ramię w staniu: cel ok. 10°. Lewe jest szersze (do 26° u Hany), bo odstawiona lewa noga klipu wypycha spódnicę albo bluzę.

## Tabela znaków kąta ręki
„Od ciała” to dodatnia wartość w `outBy`. Na osi z rigu lewa ręka od ciała ma znak ujemny, prawa dodatni.

| plik, poza | wartość (rad) | kierunek na main | teraz | zgodne z komentarzem |
|---|---|---|---|---|
| `character-animation.ts`, chód i bieg | kąt z ubrania | od ciała | od ciała | tak |
| `character-animation.ts`, skok, obie | 0,35 | do ciała | od ciała | tak, **odwrócone** (G-2093) |
| `character-animation.ts`, śmierć, obie | 0,9 | do ciała | od ciała | bez komentarza, **odwrócone**; w grze zakrywa to klip upadku, więc gracz różnicy nie widzi |
| `character-poses.ts`, ogłuszenie, obie | 0,5 | do ciała | od ciała | tak („the arms fly out”), **odwrócone** (G-2092) |
| `character-poses.ts`, przeładowanie, lewa | -0,5 | do ciała | do ciała | tak, celowo: po magazynek przed piersią |
| `character-poses.ts`, podparcie pistoletu, lewa | -0,42 | do ciała | do ciała | tak, celowo: pod pistolet |
| `character-poses.ts`, broń nisko i przy piersi, prawa | -0,12 do -0,24 i -0,18 | do ciała | do ciała | tak, celowo |
| `melee-poses.ts`, zasłona, lewa | 0,45 | od ciała | od ciała | tak |
| `melee-poses.ts`, cios, lewa | 0,35 | do ciała | od ciała | tak („swings out for balance”), **odwrócone** |
| `melee-poses.ts`, `SwingPose`, prawa | -1,2 do 0,9 | surowy znak | bez zmian | tak, cios idzie w poprzek ciała |
| `activity-poses.ts`, czynności | pola `armLOut`, `armROut` | surowy znak | od ciała dodatnie | tak; telefon, picie i zamiatanie poprawione (G-2094) |
| `crowd-pose.ts`, tłum | jak czynności | surowy znak | przez `outBy` | tak |
| `grab-pose.ts`, trzymający, L -0,3, P 0,6 | surowe | od ciała | bez zmian | bez komentarza o kierunku |
| `knockout-pose.ts`, na kolanach, L -0,12, P 0,12 | surowe | od ciała | bez zmian | tak |
| `knockout-pose.ts`, na brzuchu, L -0,35, P 1,9 | surowe | od ciała | bez zmian | bez komentarza o kierunku |
| `knockout-pose.ts`, na ramieniu, L 0,15, P -0,1 | surowe | do ciała | bez zmian | bez komentarza o kierunku |

`joint-pose.ts` przepisuje surowe wartości z `grab-pose.ts` i `knockout-pose.ts`.

## Testy
Nowe: `arm-jog` (bieg 3,5 m/s, przejścia, broń i przeładowanie w biegu, chód i bieg rannych), `arm-close`, `arm-poses`, `arm-flung`, `arm-load`, `arm-body`, `arm-rest` (cały klip rannego dla trzech klipów, siad, wstawanie, szew palenia), `arm-signs` (znaki przy przeładowaniu, podparciu, ciosie i śmierci). Zgięte plecy Ume ze skrzynką mają własny test. Na kodzie sprzed tej rundy pada 32 z 75 ówczesnych testów `arm-rest` i `arm-poses`.

Test wybicia w tej gałęzi zmieniony: wymagał otwarcia rąk w jednej klatce, a to był właśnie skok 21 do 35 cm. Teraz mierzy drogę przez cztery klatki, oba znaki i skok nadgarstka.

Zmienione oczekiwania istniejących testów: `arm-lean` (prawa dłoń przy 7 m/s ponad 1° zamiast 2°, skutek G-2095), `activities` (dłuższe czekanie, bo ręce schodzą 1,6 s), `carry-activity` (torba w prawej pięści), `spring-bones-same` (mniej odczytów macierzy), `character-inspect` (siatka sprawdzana w skoku z tym samym progiem 0,98), `characters` (nazywał chodem 4,2 m/s i wymagał tam łokcia poniżej 0,7 rad; ten sam próg pilnuje teraz chodu 1,4 m/s, a przy 4,2 m/s łokieć ma być zgięty ponad 1,2 rad).

Mutacje: 191 w `docs/mutacje/rece-w-ciele.json`. Ostatnie 43 (bieg i chód rannych) padają wszystkie. Z wcześniejszych 148 pada 141, a 7 przechodzi i ma to wpisane jako oczekiwanie z powodem w nazwie (`CUFF` dwa razy, `OVER_JOINT` dwa razy, `HIGH` 0,3, `FIRST_STEPS` 36, `SWEEPS` 1: różnica do 3 mm). `OF_HAND` 12 pada wyjątkiem, a nie progiem: dłoń nie ma wtedy żadnego punktu pomiaru. Mutacje szły własnym skryptem (vitest z `--bail 1`), nie przez `pnpm mutate`. Po ostatniej poprawce z tych 148 powtórzone są tylko dwie, których tekst się zmienił.

Czego nie pokazują testy lokalne: pierwszy test `e2e/models.spec.ts` („placeholder VRoid cast…”) nie zmieścił się w limicie czasu w żadnym z czterech lokalnych przebiegów tej gałęzi. Na czystym main, jeden przebieg na tej samej maszynie, też nie. Rozstrzyga CI. Test z migawkami Rynku przeszedł lokalnie z odświeżeniem `rynek-marsz`.

## Znaleziska poboczne, nienaprawiane
- Podgląd postaci w menu (`preview-stage.ts`) nie woła `clearArms`.
- Przeładowanie długiej broni trzyma lewą dłoń w ciele, tak samo na main: Seki 80 do 90 mm, gangster 39 mm.
- Przewrót ma prawą dłoń 35 do 50 mm w ciele (main 37 do 49), a śmierć Seki lewą 56 mm (main 125).
- Dalecy siedzący (`crowd-pose.ts`) mają ręce ze starej pozy; różnicy przy przejściu z bliska nie porównywałem.
- Tetsu, Kaito i Kurosawa w części cyklu stania mocno schylają głowę i plecy. Kąty głowy, tułowia i nóg są identyczne z main.

Migawki `rynek-twarz` i `rynek-marsz` odświeżone w osobnych commitach: zmieniły się tylko ramiona i dłonie Seki oraz cień ręki na nodze. `rynek-marsz` ma teraz ręce z biegu.

Symulacja, zapis i złote hashe bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
