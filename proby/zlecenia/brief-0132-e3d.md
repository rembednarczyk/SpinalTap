# ADR-0132 E3d: ruch tkanek miękkich dorosłych ciał
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Źródło: `docs/adr/0132-…md`, sekcja „Ruch ciała i ubrań” (wiersze 141-148), warunki przyjęcia w wierszu „E3f … E3d”. Worktree /home/user/SpinalTap/.claude/worktrees/tkanki, gałąź feat/adr0132-e3d-tkanki z origin/main. Praca CIĘŻKA (jedno miejsce generatora). NAJPIERW obraz, domknięcie raz po przyjęciu.

## Granice (bezwzględne)
- **Tylko dorośli.** Karta z wiekiem poniżej 18 lat nie dostaje tych kości ani sprężyn i jest odrzucana przez `karta.py` (`TYLKO_DOROSLI`); dzieci w grze stoją na plikach dorosłych, więc wyłączenie z E0 zostaje i pilnuje go test z prawdziwą obsadą.
- Ruch mały i ciężki, taki jak u ubranego człowieka w biegu; w staniu i rozmowie poniżej 1 mm. Bez przesady i bez suwaka.
- Arkusze i filmy: cała postać w zwykłym ubraniu, z 3 i 10 m, z boku i z przodu, bez zbliżeń na części ciała i bez póz. Miary czytasz z liczb.
- Tylko obraz: `sim`, zapis i złoty hash bez zmian.

## Zakres
1. `tools/blender/characters`: z karty objętość (biust, pośladki, brzuch) tą samą metodą u każdej budowy, z niej masa, sztywność, tłumienie i największe wychylenie; kości z gładkimi wagami, najwyżej cztery na wierzchołek. Postać, u której wychodzi ruch poniżej 1 mm w biegu (np. szczupły mężczyzna), nie dostaje kości wcale.
2. `packages/engine/src/renderer/spring-bones.ts`: ustawienia z pliku postaci, ruch pionowy dla tych kości (dziś odcina go reguła spódnic), stały krok niezależny od klatek, tylko z bliska, dalej spoczynek bez przeskoku. Spódnice, włosy i łańcuszki fartucha bez zmian (`spring-bones-same.test.ts`).
3. Współczynnik podtrzymania w karcie ubrania: koszula mało, kurtka więcej, kamizelka prawie do zera; przebranie w ekwipunku zmienia go od razu.
4. Poły, kaptur, paski z tej sekcji ADR: poza zakresem, idą z E10.
Dzisiejsze pliki obsady zachowują się jak dziś; nowy ruch dostają postacie z generatora. Seki do E8s ma go wyłączony.

## Miary
Osiem ciał z E3c w staniu, chodzie, biegu, skoku, lądowaniu, siadzie: największe wychylenie (mm), największe wyjście wierzchołka ciała przed ubranie (0 w biegu, skoku i lądowaniu), różnica 30 i 60 klatek do 2 mm, koszt na postać (ms), odległość wyłączenia. Przenikanie mierz przez `packages/engine/test/arm-clearance.ts` dopiero z origin/main po #2144: wcześniejsza wersja czytała cztery z ośmiu wag.
Oddaj do oceny: arkusz ośmiu ciał (stan, klatki biegu, lądowanie), film całych postaci „bez ruchu | z ruchem” do 20 s, tabelę. Katalog S/0132-e3d/. Film ogląda na końcu użytkownik.

## Domknięcie po przyjęciu obrazu
Testy progów z obu stron, test dzieci, mutacje docs/mutacje/adr0132-e3d.json `--ci`, bramki, wiersz etapu w ADR-0132, opis PR S/pr-0132-e3d.md, `--no-changelog` jeśli gracz niczego nie widzi. Testy ciał w Pythonie nie biegną w CI (G-2111, G-2157): puść je lokalnie i podaj wynik; `test_body_poses.py` i `test_body_end_poses.py` padają już na main.

## Kolizje
`tulow` (czeka na użytkownika) nie zmienia `spring-bones.ts`, ale zmienia inne pliki `renderer/`: przed pracą `git diff --stat origin/main...feat/tulow-z-klipow -- packages/engine/src` i omijaj te miejsca. K1 pracuje w S/gen22/katalog/partia1 bez repo.

## Dopisane 28.12 (orkiestrator)
- Na obrazach i filmie tylko dorosłe ciała z E3c w dorosłym, codziennym ubraniu z generatora (koszula, kurtka, spodnie robocze Moriego albo odpowiednik). Bez mundurków szkolnych, bez spódnic, bez ubrań z pliku `civilian`. Kamera na całą sylwetkę, na wysokości klatki, 3 i 10 m, chód i bieg z boku i z przodu.
- Wartości ruchu bierz z masy i ubrania, nie z wyglądu: przy wątpliwości wybierz mniejszą. Górny limit wychylenia przyjmij z pomiarów ludzi w dopasowanym ubraniu i podaj źródło; dodatkowo najwyżej 15 mm w biegu bez kurtki, 8 mm w kurtce, 2 mm w kamizelce.
- Oceniający odrzuca, gdy ruch przyciąga wzrok z 3 m. Dobry wynik to postać, która wygląda żywiej, a widz nie umie wskazać dlaczego.
- Dowód dla dzieci: test z prawdziwą obsadą (Hina, Nao i dzieci tłumu) i test odrzucenia karty z wiekiem 17.
- „dist-po” nie jest potrzebny, gdy obraz powstaje w narzędziu podglądu: podaj wtedy polecenie, które go odtwarza.
- E3d nie wchodzi do gry: w grze nikt tych kości jeszcze nie ma. Merge dopiero po obejrzeniu filmu przez użytkownika.
- Baza origin/main 74f9f91e5 lub nowsza; worktree jest gotowy.

## Dopisek 28.12, 08:55: wznowienie (użytkownik)
Użytkownik po filmie: „Niech wróci jak zwolni się slot”. Wielkość ruchu zostaje jak na filmie, nie powiększaj jej. Zrobione przed wstrzymaniem: obraz przyjęty, testy, mutacje 73/73, scalony main, opis S/pr-0132-e3d.md. Zostały: `pnpm gates` do końca, testy Pythona brył, poprawa opisu według wyników, kontrola kodu.
