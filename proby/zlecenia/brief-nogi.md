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
