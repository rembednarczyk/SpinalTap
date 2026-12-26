# Paczka rąk po G-2011: G-2104, G-1399, G-2092, G-2093, G-2094, G-2095, G-2096, G-2097, G-2098
Zasady: S/brief-rules.md, gdzie S = /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad. Wpisy: `python3 -I tools/rejestry/rej.py show G-NNNN` w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (tylko odczyt, rejestru nie edytuj).
Worktree: /home/user/SpinalTap/.claude/worktrees/rece, gałąź fix/rece-w-ciele, załóż z fix/g2011-dlonie (PR #2080 jest w CI; tam jest arm-room.ts i przyrząd packages/engine/test/arm-clearance.ts). Najpierw `pnpm install --offline --frozen-lockfile`. Gdy #2080 wejdzie do main (squash), scal origin/main przed bramkami; przy konflikcie w plikach z #2080 bierz stronę main i nałóż własną zmianę.

## Cel
Ręka, która niczego nie dotyka celowo, nie wchodzi w ciało ani ubranie w żadnej z poz poniżej, a ruch dalej jest naturalny. Osobny commit i test na każdy glitch, najpierw test, który pada.
0. **G-2104 ręce za daleko od ciała** (najważniejsze, uwaga użytkownika z gry, 25.12). G-2011 usunął przenikanie jednym kątem na cały krok, z najgorszego miejsca zamachu i z 5 cm zapasu: 17-21° w staniu i chodzie w spódnicy, 22° w biegu. Teraz ręka ma wisieć swobodnie przy ciele:
   - kąt zależny od miejsca w kroku (tyle, ile trzeba tu i teraz, płynnie), w staniu osobny, najmniejszy;
   - ramię odchylone mało, a przedramię i nadgarstek wracają w stronę uda, z lekkim zgięciem łokcia, jak u człowieka; dłoń może być lekko przed biodrem, gdzie ciało jest węższe;
   - cel: dłoń 0 mm w ubraniu, średnio najwyżej 3 cm od niego w staniu i chodzie, w najdalszym miejscu kroku najwyżej 6 cm; ramię w staniu do ok. 10°, a gdy szeroka spódnica na to nie pozwala, podaj postać, liczbę i powód. Lekkie dotknięcie luźnej tkaniny do 5 mm jest lepsze niż ręka odstawiona o dłoń;
   - to samo w `idle`, rozmowie i dalekim tłumie, żeby postać nie zmieniała sylwetki z odległością;
   - progi NEAR, STILL, STILL_HOODIE w arm-room.test.ts zaostrz do nowych wartości; to jedyne miejsce, gdzie liczby z G-2011 się zmieniają.
   Arkusz S/pm/rece2/rece-przy-ciele.png dla użytkownika: przed G-2011, dziś, po; Seki, Mei, Hana, Ume, Tetsu, Kaito, Kurosawa; stanie, chód, bieg; przód i tył z 3 m.
1. **G-1399 torba i skrzynia** (widoczne z 3 m): torba wisi z dłoni (uchwyt w palcach, także Kaito i Kurosawa), obok nogi, bez przechodzenia przez spódnicę i nogi w staniu i w chodzie; dłoń poza ubraniem. Skrzynia poziomo, dłonie na jej bokach, nogi jej nie przebijają. `activity-props.ts` (`holdLoad`), `activity-poses.ts`, `clips/activity-clips.ts` (`layCarryClip`). Osiem postaci obsady; ręka z parasolem dalej go trzyma.
2. **G-2092 ogłuszenie** i **G-2093 skok:** odwrócony znak. Sprawdź przy tym wszystkie pozostałe wpisy `z` ramion w character-poses.ts, character-animation.ts, melee-poses.ts, activity-poses.ts i crowd-pose.ts: tabela plik, wartość, kierunek, czy zgodny z komentarzem. Ten sam błąd wyszedł już cztery razy, więc zaproponuj zabezpieczenie (np. jedna funkcja „na zewnątrz o kąt” dla obu rąk zamiast ręcznych znaków) i wprowadź je tam, gdzie to mała zmiana.
3. **G-2097** ranny w staniu i chodzie, chód w kucki, krok w bok, obrót, siad, palenie, tablet, picie, skrzynka: dłoń 0 mm, przedramię do 5 mm po dociśnięciu luźnego rękawa. Ręka przyciśnięta do rany albo leżąca na kolanach dotyka celowo: granica do 10 mm. Czego się nie da bez brzydkiej pozy, zostaw z liczbą i obrazem.
4. **G-2096** telefon do chodu: skok dłoni najwyżej jak w zwykłym chodzie, przedramię poza tułowiem.
5. **G-2095** sprint z przodu: ręka idąca do przodu nie odchyla się na zewnątrz łokcia, a dalej omija udo i spódnicę. Trucht i chód bez zmian.
6. **G-2094** daleki tłum: telefon, picie, zamiatanie.
7. **G-2098** ubranie założone w grze: kąt przeliczany raz po przebraniu, nie w klatce; wszystkie kurtki ze sklepu.

## Warunki
- Chód, trucht, stanie i `idle` zmieniają się tylko według punktu 0; przenikanie dłoni zostaje 0 mm. Bez zmian w symulacji, hashach i zapisie. Plików pomocniczych zz-* i zz-src-base z commitu wip nie zostawiaj w PR. Skoki nadgarstka w klatce nigdzie nie rosną; samego G-2070 nie naprawiaj.
- Koszt pozowania najwyżej +2% (mediana z par, w Node).
- Każdy próg w obie strony (także: dłoń nie za daleko od ciała), obie ręce osobno, mutacje docs/mutacje/rece-w-ciele.json. Kontrole G-2011 trzy razy znalazły próg pilnowany tylko z jednej strony albo tylko dla jednej ręki: sprawdź to sam przed oddaniem.
- Arkusz przed i po w S/pm/rece2/: torba, skrzynia, ogłuszenie, skok, ranny, siad, palenie, sprint z przodu; po 8 postaci tam, gdzie poza ich dotyczy, z 3 m. Obejrzyj go.
- Migawki `rynek-*` i inne z e2e/models.spec.ts: odśwież w osobnym commicie po obejrzeniu, tylko gdy różnica pochodzi z rąk albo torby. Najwyżej ten jeden spec lokalnie.
- Changelog: jedna albo dwie linie dla gracza. Opis PR: S/pr-rece2.md, pierwsza linia „Naprawia: ” z numerami zamkniętych glitchy, bez linii z tytułem; stopka jak w S/pr-g2011.md.

## Kolizje
W toku: worktree mrok (światło, npr), zwolniony (sim, auta), gen-material (tools/blender). Nie ruszaj ich plików. Nogi i stopy (G-2070 do G-2083) to następna paczka: nie naprawiaj i nie pogarszaj.

## Wznowienie
Praca wstrzymana 25.12 07:50, stan jest w commicie „wip(engine): paczka rąk, stan przy wstrzymaniu” na gałęzi fix/rece-w-ciele. Zacznij od jego przeglądu.

## Zakres rundy 3 (26.12 ok. 16:45, decyzja użytkownika; ma pierwszeństwo przed punktami wyżej, dotyczy autora i obu kontroli)
Użytkownik obejrzał film i zgodził się na JEDNĄ dodatkową poprawkę, tylko na dwa ruchy:
1. **Zwykły bieg 3,5 m/s** (najczęstszy ruch Seki): ręce wiszą najwyżej tak daleko od ciała jak w chodzie 1,4 m/s po zmianie (dziś 67/70 mm u Mei wobec 24/26 mm w chodzie). Wskazówka: nogi biegną z klipu już od 2 do 4 m/s (`leg-pose.ts` WALK/RUN), a ręce i pochylenie przechodzą w bieg dopiero od 5 do 6,6 m/s (`character-animation.ts` RUN_FROM/RUN_FULL), więc przy 3,5 m/s nogi biegną, a ręce machają jak w chodzie.
2. **Chód rannych**: ręce nie szerzej, niż trzeba, żeby dłonie i przedramiona nie wchodziły w ciało ani ubranie. Punkt odniesienia to main (Hana 20/44 mm, kąt 21/16 stopni); szerzej wolno tylko tam, gdzie main ma dłoń w ciele, z liczbą dla każdej postaci.
Punkt 5 briefu („trucht i chód bez zmian”) przestaje obowiązywać dla truchtu. Stanie, chód 1,4, sprint, torba, skrzynia, ogłuszenie, skok, kucanie, krok w bok, siad, palenie i telefon są PRZYJĘTE: nie zmieniaj ich i nie oceniaj od nowa, sprawdź tylko, że się nie zmieniły.
Popraw też to, co blokuje kontrola kodu 2, oraz zdania w opisie PR niezgodne z pomiarem.
**Tułów w chodzie i biegu to osobny etap po tej paczce** (tułów i ręce z klipów Mixamo). Nie ruszaj tu tułowia, a zmianę rąk w biegu zrób małą, bo ten etap ją zastąpi.
Dowód: ten sam film co dla użytkownika. Skrypt S/rece-film/film-rece.ts (kopiujesz do tools/character-preview/src, nie commitujesz), klatki wersji „dziś” są w S/rece-film/klatki-przed, wersja z rundy 2 w S/rece-film/klatki-po; nowe zapisz do S/rece-film/klatki-r3 (ruchy: biegnie,ranna-idzie; potem idzie,sprint jako kontrola).

## Dopisek 26.12, 20:45 (poprawka rannych, ma pierwszeństwo)
Kontrola kodu przyjęła całą paczkę (G-1399, G-2092 do G-2098, G-2104). Do poprawki rannych dołóż, bez zmiany zachowania:
1. Testy z /tmp/claude-0/s/999399459739/scratchpad/v4-testy.patch (nakłada się na a721d588d): trzej strażnicy truchtu, dziś ich mutacje przechodzą. Osobny commit.
2. Opis PR: prawa ręka rannej Seki w chodzie 35 mm (main 31, 0 mm w ciele), bez zdania, że ręce są szerzej tylko tam, gdzie main ma dłoń w ubraniu. Dopisz Hanę przy stawaniu z chodu: prawa dłoń do 36 mm w spódnicy przez 1-3 klatki (main do 80 przez 21 klatek).
3. Łatki v4-sprint-bieg.patch nie nakładaj: przejście ze sprintu do biegu należy do paczki nóg (G-2070).
