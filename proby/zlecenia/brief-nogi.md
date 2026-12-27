# Paczka nóg po G-2057: G-2070, G-2071, G-2072, G-2073, G-2074, G-2075, G-2076, G-2077, G-2081, G-2083 (do oceny: G-2080, G-2082)
Zasady: S/brief-rules.md, gdzie S = /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad. Wpisy: `python3 -I tools/rejestry/rej.py show G-NNNN` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt, rejestru nie edytuj).
Worktree: /home/user/SpinalTap/.claude/worktrees/nogi, gałąź fix/nogi-na-ziemi, załóż z origin/main po scaleniu paczki rąk (PR z fix/rece-w-ciele). Gdy jej jeszcze nie ma w main, załóż z tej gałęzi i scal origin/main przed bramkami. Najpierw `pnpm install --offline --frozen-lockfile`.
Poprzednia paczka: S/pr-stopy.md, S/brief-stopy.md. Gotowe przyrządy do pomiaru na wierzchołkach butów: S/v3-stopy-*.{sh,py,json} (skopiuj, oryginałów nie zmieniaj). Kod: packages/engine/src/renderer/clips, ground.ts, character-poses.ts, character-animation.ts, melee-poses.ts, activity-poses.ts.

## Cel
But stoi na ziemi, gdy postać na nim stoi, a noga i głowa nie przeskakują. Osobny commit i test na każdy glitch, najpierw test, który pada. Każdą liczbę z rejestru zmierz najpierw sam na bazie: wpisy pochodzą sprzed G-2011 i paczki rąk.
1. **G-2070 (najważniejsze, widać w każdym biegu):** zatrzymanie z biegu i ruszenie do sprintu bez skoku kostki i nadgarstka. Granica 15 cm na klatkę przy 60 kl./s, jak w naszych testach płynności. Wzorzec: `easeFromHere` z zaczepki osiłka (4b2b2). Postać nie może przy tym ślizgać się stopą po ziemi.
2. **G-2077** chód: but, na którym postać stoi, najwyżej 2 cm nad ziemią i 2 cm w niej, także na schodach i pochyłości. Tylny but w klęku z karabinem tak samo.
3. **G-2073** palenie, telefon, rozmowa, picie, sprzedaż: jak w pkt 2.
4. **G-2074** i **G-2075** strzelec i ranny za niską osłoną: głowa i stopa bez skoku ponad 15 cm na klatkę. Samo trafienie dalej ma być czytelne.
5. **G-2072** stanie i wstawanie z pałką: jak w pkt 2.
6. **G-2071** cios pięścią i kopnięcie: ustal, czy to błąd przejścia, czy szybkość ciosu. Sam cios może być szybszy niż granica; wejście w cios i powrót nie. Czas i zasięg ciosu w symulacji bez zmian. Osiłek w skanerze: gest trwa tyle, ile postój, o ile obraz może wziąć zwolniony czas z istniejącego stanu; gdy wymaga to nowego portu, opisz i zostaw.
7. **G-2076** chwyt i pobudka: `looseToes` jak w innych pozach.
8. **G-2081** goleń Kaito w klęku z karabinem.
9. **G-2083** koszt klęku najwyżej +2% względem stanu sprzed paczki G-2057 oraz trzy wymienione tam luki w testach.
Do oceny, bez obowiązku naprawy: **G-2080** (kostka 61 stopni) i **G-2082** (kolano wysokiego Kaito). Podaj obraz z 3 m i jedno zdanie, czy razi; gdy nie razi, zaproponuj zamknięcie z powodem.

## Warunki
- Symulacja, hashe, zapis, zasięgi ciosów i wysokość oczu bez zmian. Dłonie i ramiona z G-2011 i paczki rąk nie wchodzą głębiej w ciało (te same przyrządy, te same liczby).
- Koszt pozowania najwyżej +2% (mediana z par, w Node).
- Progi w obie strony (but w ziemi i nad ziemią), lewa i prawa noga osobno, osiem postaci obsady i Seki, 30 i 60 kl./s. Mutacje: docs/mutacje/nogi-na-ziemi.json. Poprzednie kontrole kilka razy znalazły próg pilnowany tylko z jednej strony albo dla jednej nogi: sprawdź to sam przed oddaniem.
- Arkusz przed i po w S/pm/nogi/ z 3 m i z boku na wysokości butów: chód, palenie, telefon, klęk, pałka, chwyt; zatrzymanie z biegu jako pasek ośmiu kolejnych klatek. Obejrzyj go.
- Migawki z e2e/models.spec.ts odśwież w osobnym commicie po obejrzeniu, tylko gdy różnica pochodzi z nóg. Lokalnie najwyżej ten jeden spec.
- Changelog: jedna albo dwie linie dla gracza. Opis PR: S/pr-nogi.md, pierwsza linia „Naprawia: ” z numerami zamkniętych glitchy, bez linii z tytułem; stopka jak w S/pr-g2011.md.

## Kolizje
Nie ruszaj plików mroku, farby, nadbudów (packages/engine/src/npr, renderer/mapcity), tools/blender ani packages/sim. Ręce należą do paczki rąk: nie zmieniaj ich wartości.

Dopisek 26.12: przejście ze sprintu do biegu (łokieć 60→17→60 stopni, nadgarstek 366-524 mm w klatce) należy do punktu 1; próbna łatka /tmp/claude-0/s/999399459739/scratchpad/v4-sprint-bieg.patch.

## Dopisek 27.12, 06:40 (ma pierwszeństwo przed wszystkim wyżej)
- Ręce są w main (#2114). Worktree `nogi` już stoi na ca94e2a44, zależności zainstalowane.
- Równolegle trwa próba tułowia i rąk z jednego klipu (worktree `tulow`). Jeśli użytkownik ją wybierze, zastąpi kod wolnych rąk. Dlatego ta porcja to NOGI, GŁOWA, TRAFIENIA i CIOSY: kostka, stopa, głowa, tułów przy trafieniu oraz broń i cios. Skoku nadgarstka i łokcia wolnej ręki przy zatrzymaniu i przy przejściu sprint–bieg nie naprawiasz osobną poprawką kąta; zapisz jego liczbę przed i po. Jeśli wspólne wygładzenie całej pozy (`easeFromHere`) zmniejszy go przy okazji, dobrze. Łatki v4-sprint-bieg.patch nie wprowadzaj, może posłużyć do pomiaru. Plików `arm-clear.ts`, `arm-room.ts`, `body-now.ts`, `body-room.ts` nie zmieniaj.
- Przyrządy v3-stopy-* przepadły z poprzednim kontenerem. Mierz wierzchołki butów na `tools/character-preview/src/measure/surface.ts` i `packages/engine/test/{arm-scene,finger-measure,game-models}.ts` (`scene.warm` w `beforeAll` z limitem 20 s). Test, który nie pyta o rozmiar postaci, może użyć `skipSkinnedBounds` z `game-models.ts`, gdy wejdzie #2119.
- Film i paski rób na arenie mechanik: `pnpm podglad --arena stop chod cios oslona oslona-ranny --out <katalog>` (S/podglad-zywo.md). Każde ujęcie przed i po, z 3 m i z boku na wysokości butów, zwolnione cztery razy tam, gdzie widać przeskok. „Przed” weź z tego samego commita bazowego. Zatrzymanie z biegu i trafienia także jako pasek ośmiu kolejnych klatek.
- Płynność nie może zabrać czytelności: trafienie i cios mają być wyraźne, a czas ciosu i jego zasięg w symulacji bez zmian. Zasięg ciosów (G-2116) to osobna paczka po tej.
- Obok pracuje jedna ciężka praca z przeglądarką. Najwyżej jeden własny przebieg przeglądarki naraz, bez typecheck równolegle z testami.
- Otwarte PR-y i prace: #2119 (sceny, sim i dwa testy modeli), radiowóz (sim), panel Breach (ui), tułów (engine/renderer: retarget i shader ubrania), światło na bruku (engine/npr, wstrzymane). Jeśli dotkniesz `clips/*` albo `character-animation.ts` w miejscu, które zmienia też `tulow`, napisz to w raporcie.

## Dopisek 27.12 dla nogi-2 (z przyjętej 3. oceny nogi-1)
Drobne, wejdą razem z nogi-2: śmierć w zachwianiu, prawa stopa sunie 55-60 cm po ziemi w 9 klatkach (unieść kostkę do 10-12 cm albo skrócić drogę do 25 cm) i biodra zwalniają do 2,4 cm na klatkę ok. klatki 97 (co najmniej 4,5); drugie trafienie za niską osłoną, głowa rusza w tył po 4 klatkach (najwyżej 2).

## Dopisek 27.12, 12:55 (decyzje orkiestratora do nogi-1)
- **Koszt:** +10,8 % w tłumie, w którym każdy zmienia ruch albo obrywa dwa razy na sekundę, jest dopuszczony, bo zwykłe pozowanie jest tańsze (-0,9 %). Wpisz do PR obie liczby oraz klęk z pałką (24,1 / 31,3 µs na postać). Nie optymalizuj dalej.
- **Obraz zmieniony po przyjęciu:** f99d9cb43 (zatrzymanie w połowie zamachu), d16340bbd (słabsze trafienie w zachwianiu), 4fda9eadd (biodra przy zatrzymaniu) i wszystko, co zmienisz po kontroli kodu. Po ostatniej poprawce zrób krótki film przed i po tylko tych scen: S/pm/nogi1/film-po-kontroli.mp4 (4x wolniej, najwyżej 25 s, obie strony obok siebie) razem z wejściem rannego za niską osłonę i ciosem Seki zaczętym w klatce zatrzymania. PR czeka na jego ocenę.

## Dopisek 27.12, 14:30 (orkiestrator)
Film po kontroli obejrzany: zatrzymanie w pół zamachu, cios w klatce zatrzymania, wejście rannego, słabsze trafienie i biodra przyjęte jako obraz. Koszt +13,4 % w skrajnym tłumie ciągłych zmian przyjęty (zwykłe pozowanie bez zmian), ma stać w opisie PR razem z klęczącymi z pałką. „Znane” z opisu PR zostają na porcję nogi-2 i ciosy, nie blokują.

# Runda domykająca 27.12, 14:45 (ma pierwszeństwo przed resztą briefu)
Druga kontrola kodu (journal wf_31aa6e1e-e52, ostatni wynik; sondy S/v-nogi2-*.test.ts, tabele S/v-nogi2-*.txt) odrzuciła trzy rzeczy. Obraz jest przyjęty: nie zmieniaj ruchu tam, gdzie kontrola go potwierdziła (nagłe zatrzymanie, bieg i sprint, osłona, upadki). Robisz tylko to:
1. **G-2070, puszczana gałka pada.** Prędkość spada w 3-8 klatek (np. 5,95, 4,52, 2,72, 0,93, 0), a kostka przeskakuje do 43-51 cm. Postać ma dojść do stania krokami tak samo jak przy nagłym zatrzymaniu: kostka i głowa najwyżej 15 cm na klatkę dla sprintu puszczonego w 4 i 8 klatek i biegu w 3 i 5, wszystkie fazy, Seki i mężczyzna. Podejrzenie kontroli (niepotwierdzone): próg `GAIT` nie widzi ostatniego małego spadku, a trwające przejście blokuje nowe (`!s.cut`). Najpierw potwierdź przyczynę. Zwykłe zwalnianie do chodu (gałka zostaje wychylona) nie może dostać kroku zatrzymania. Test na figurze i jeden pełną drogą gry (S/v-nogi2-arena.test.ts jest wzorem).
2. **G-2071, cios zaczęty w klatce zatrzymania z chodu w kucki**: jak na main (kostka do 74 cm). Jeśli warunek `squat` da się zdjąć albo zawęzić małą zmianą bez pogorszenia klęku, popraw i przetestuj. Jeśli nie, zostaw i wpisz do „Znane” z liczbami; wtedy G-2071 zostaje „częściowo” i nie stoi w „Naprawia:”.
3. **Cztery warunki bez testu** (`!low` przy `throughTo`; druga stopa z przodu; `if (cut.arms) return layOver`; `swings` bez `!rig.fists` i `!sw.move`): test i mutacja na każdy; pięści, mocny cios i kopnięcie w teście zatrzymania w pół zamachu.
4. **Opis PR**: popraw zdania wskazane przez kontrolę (także nadgarstki 51,5 i 68,3, kopnięcie i trzeci cios pięścią do 22,6 cm, głowa 16,2, iloraz median kosztu +17,3 % i rozrzut par). Koszt tłumu dopuszczony przez orkiestratora 27.12: do +17 % w tej skrajnej scenie, bo zwykłe pozowanie bez zmian. Zmierz go raz po poprawkach, 12 par.
Potem: scal origin/main, bramki raz, mutacje `--ci --po` poprzednie wyniki, `pnpm dowod` dla nowych testów. To ostatnia runda: co zostanie, opisz w „Znane” z liczbą main / teraz, bez dalszego strojenia. Mały film nie jest potrzebny, chyba że zmienia się ruch oceniony wcześniej.

## Próba ostatnia 27.12, 16:55 (ma pierwszeństwo przed wszystkim wyżej)
Stan: HEAD 5382cbc48. Kontrola nie przyjęła wyłącznie jednego: Seki puszcza gałkę w biegu i po 5-16 klatkach wychyla ją znowu w 3-8 klatek, wtedy kolano przeskakuje o 20-44 cm w klatce (main 11-17). Przyczyna sprawdzona: `body-pose.ts:375` ustawia postawę od razu, gdy `stopsNow` jest prawdą, a `stopsNow` trzyma się przez `!!s.cut?.steps` także wtedy, gdy postać już rusza poniżej 0,9 m/s.
1. Poprawka sprawdzona przez kontrolę: w `stopsNow` (`cut-blow.ts:259`) dodatkowy warunek `speed <= s.speed + 1e-3`. Wprowadź ją; inną tylko wtedy, gdy ta zawiedzie w pomiarze. Nic więcej w ruchu nie zmieniaj.
2. Testy: puszczenie w 4 klatki, przerwa 7 i 12, wychylenie w 4 i 8, pięści i pałka, 42 fazy, Seki (`it.each`, lokalnie do 3 s na przypadek): żaden staw nóg ani głowa ponad 15 cm i nie gorzej niż na main o więcej niż 1 cm tam, gdzie main ma ponad 15; jeden przypadek całą drogą gry w `stick-let-go-session`. Mutacja zdejmująca nowy warunek pada, dopisana do docs/mutacje/nogi-bez-przeskokow.json, `--ci` całej listy.
3. Tabela main / teraz dla siatki: przerwa 3, 5, 7, 9, 12, 16, 25; wychylenie 3, 4, 8; bez broni, pięści, pałka; Seki i mężczyzna. Gotowe sondy kontroli: S/v-nogi3-znow.test.ts, S/v-nogi3-gra.test.ts. Dopisz wiersz do opisu PR i zdanie do „Znane” o tym, co zostaje (także drgająca prędkość wokół 0,9 m/s do 21,9 cm, main 23,8, i dłuższy ślizg buta przy szybkim zatrzymaj-ruszaj: bez broni do 127 cm, main 28; z pałką do 179, main 62).
4. Sprawdź, czy ta poprawka nie skraca tego ślizgu albo go nie wydłuża; podaj liczby.
5. G-2071 zostaje w „Naprawia:” (decyzja orkiestratora), resztki ciosu w klatce zatrzymania dostaną nowy wpis.
6. Scal origin/main, bramki raz, opis PR i ADR-0125 zgodne z wynikiem. Bez kolejnej rundy: jeśli warunek z pkt 1 nie wystarcza, napisz to wprost z liczbami. Orkiestrator wycofa wtedy samą obsługę puszczanej gałki (77ff8c679, e4ce49444), a reszta wejdzie.
