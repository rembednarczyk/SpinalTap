# Pełny ruch kości u reszty obsady i przechodniów (G-2252, ADR-0145, porcja 2)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/obsada, gałąź feat/pelny-ruch-obsady z origin/main (po scaleniu #2211). Jedna przeglądarka naraz, przez seki-heavy.

## Zgoda użytkownika
Seki ma pełny ruch na stałe (#2211). Reszta obsady: budujemy, ale scalenie dopiero, gdy użytkownik zobaczy film. Dlatego ta porcja kończy się na przyjętym obrazie; testy i mutacje po jego zgodzie.

## Co jest
Przeczytaj ADR-0145 i opis PR #2211. Kod: `packages/engine/src/renderer/clips/full-{body,clip,feet,hands,lean,pose}.ts`, `renderer/full-bones.ts`, tabela `full-clips.generated.ts` (chód i bieg kobiety i mężczyzny, dwa ciosy, przewrót, oba wstawania), narzędzie `tools/animations/src/porownaj/`. Pomiar na Kaito, Ume, Mei i Morim: S/ruch/seki/obsada.txt (w tabeli „nowe” = pełny ruch bez zmian w kodzie).

## Zakres
1. **Włączenie u wszystkich dorosłych** z tymi samymi ruchami: obsada z imieniem, przechodnie (warianty ciał), gangerzy, policja, Hebi, Tessen. Dzieci bez zmian, chyba że dziś korzystają z tych samych klipów; wtedy bez żadnych nowych parametrów ciała. `?ruch=dawny` zostaje do porównań na czas oceny.
2. **Miejsca, w których pomiar pokazuje kłopot:** Kaito w przewrocie (ręka w ubraniu do 5 cm, dłoń 1,8 cm w ziemi), Mori w przewrocie (dłoń 11 cm w ziemi, dziś 16,5), Ume w chodzie i biegu (jej własny krok staruszki ma zostać: pełny ruch nie może jej wyprostować ani odmłodzić), ręce w ubraniu przy wstawaniu po powaleniu (Kaito, Ume do 4,8 cm). Zasada: ręce naturalnie, ubranie ustępuje (decyzja 27.12); u postaci z długą spódnicą, fartuchem Moriego i szerokimi rękawami sprawdź z każdej strony.
3. **Ciosy obsady** używają innych klipów i zostają jak dziś (G-2116, osobna porcja). Tak samo ranni, broń w ręku, osłona, auto, czynności, rozmowy, telefon.
4. **Koszt.** U Seki chód 240 → 467 µs i bieg 152 → 328 µs na klatkę. Przy tłumie 24-46 osób to za dużo na telefon: pełny ruch tylko blisko kamery, dalej dzisiejszy, przejście bez skoku kości. Odległość wyznacz z pomiaru (z ilu metrów różnicy nie widać), nie z szacunku. Budżet: cały tłum na Krakowskim najwyżej +1,0 ms na klatkę bez GPU; podaj liczbę osób w pełnym ruchu. Szukaj tańszego zapisu obliczeń bez zmiany wyniku (wspólne tablice, pomijanie kości bez ruchu).
5. **Wyjątki dłoni Moriego (G-2254):** sprawdź, ile z pięciu tymczasowych wyjątków w testach dłoni przestaje być potrzebne. Usuń te, które przechodzą bez nich. Progów nie luzujesz.
6. **Film** S/ruch/obsada/film1.mp4 (1280×720), dwie kolumny „dziś” i „nowe”, ta sama kamera i chwila: Kaito, Mori, Ume, Mei, przechodzień i przechodząca, ganger, policjant; chód i bieg z boku i z tyłu, przewrót i wstawanie tam, gdzie postać je ma w grze. Do tego 20 s ulicy z tłumem w grze. Pasek S/ruch/obsada/ark1.png. Obejrzyj film klatka po klatce, zanim oddasz.

## Testy na etapie obrazu
Tylko istniejące: `arm-*`, `lying-*`, `vest-*`, `*-clip*`, `hands-*`, `dead-hands`, `motion-others`, `whole-figure*`, `ume*`, `model-*`, po kawałku. W #2211 pięć takich plików padło dopiero na GitHubie, bo `test:related` ich nie wybrał: uruchom je, zanim oddasz obraz. `motion-others.test.ts` pilnuje dziś, że reszta obsady się nie zmienia: przepisz go dopiero w domknięciu, w raporcie podaj, co się zmieniło.

## Kolizje
`seki-gra` buduje nowy model Seki w Blenderze, `zdobienia` pracuje na fasadach, `schody` na mapie, `luki` dopisuje testy miasta. Rejestru glitchy nie edytujesz.

## Stan na 30.12, 22:00 (praca przerwana limitem, żadnej oceny jeszcze nie było)
Wszystko zapisane w gałęzi, HEAD c6b67a7a8, drzewo czyste. Nie zaczynaj od nowa.
- 948e1c8b6: pełny ruch u dorosłych do 18 m od kamery, najwyżej 6 osób w pełnym chodzie naraz, przejście 0,4 s.
- f8e67a671: tańszy pomiar wysokości buta; na osobę chód 160 → 285–466 µs, bieg 157–167 → 237–269 µs.
- 0d5fbca73, c6b67a7a8: narzędzie `film.ts --obsada`. Film S/ruch/obsada/film1.mp4 (27,4 s), pasek ark1.png.
**Zostało, w tej kolejności:**
1. Scal origin/main: doszły jasne schody (#2214), testy (#2215) i dokumenty, 12 commitów.
2. Film od nowa: każda postać cała w kadrze przez całe ujęcie, także wstawanie i przewrót (dziś ucięty Kaito przy wstawaniu i policjant na końcu), bez szerokich czarnych pasów po bokach. Kamera wyznaczona z obrysu ciała w obu kolumnach w całym klipie, nie na oko.
3. Brakujące 20 s ulicy z tłumem w grze (Krakowskie, dzień): widać osoby po obu stronach granicy 18 m i chwilę przejścia. Ten sam przebieg dziś i nowe.
4. Budżet tłumu: zmierz, ile kosztuje cały tłum na Krakowskim (cel do +1,0 ms na klatkę bez GPU); przy przekroczeniu podaj liczbę i propozycję, zamiast skracać po cichu.
5. Wyjątki dłoni Moriego (punkt 5 zakresu) i lista testów z sekcji „Testy na etapie obrazu”. Raport.
Maszyna jest obciążona, a GitHub Actions ma od 20:05 opóźnienia: filmy i pomiary lokalnie, po jednym.

## CI na PR #2232, 31.12 07:40 (dla rundy 2, wiążące jak uwagi blokujące)
Sześć rzeczy pada na cf9e87902, żadnego limitu nie podnosisz. Najpierw sprawdź każdą na origin/main, potem napraw ruch, ubranie albo podział klasy:
1. `packages/engine/test/leg-skin.test.ts` „getting up”: ganger, goro i kurosawa mają 4-5 miejsc skóry nóg poza spodniami, limit poniżej 4.
2. `packages/engine/test/backpack-fit.test.ts` (kobieta: stanie, chód, bieg, kucanie): jeden pomiar 123,8 zamiast ponad 148 albo pasy 8,44 zamiast poniżej 3; przypisz komunikaty do testów z logu.
3. `packages/engine/test/sheet-worn.test.ts` „moves a sheet as cloth near the camera…”: drugi z tych dwóch komunikatów.
4. `tools/code-health/test/god-objects.test.ts` i `god-measures.test.ts`: `HumanoidRetarget` w model-rig.ts ma 22 składowe i 21 pól, limit 20. Wydziel część do osobnego pliku, bez wpisu do bazy.
Logi: `gh api repos/rembednarczyk/spinaltap/actions/jobs/<id>/logs`, id 163843225133, 163843225112, 163843225044.
