# E8s: nowa Seki z generatora według wzoru użytkownika z 29.12 (ADR-0132)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/seki-gra, gałąź feat/adr0132-e8s-seki z origin/main (worktree istnieje). Pełny ruch Seki (#2211) wchodzi na main w trakcie: scal main, gdy to nastąpi, i dopiero wtedy mierz klipy; do tej pory pracuj nad modelem i nie ruszaj `renderer/clips`, `full-*`, `model-rig.ts`. Praca CIĘŻKA.

## Wzór
`/root/wzor-seki/cialo.jpg` i `/root/wzor-seki/glowa.jpg` (obejrzyj oba w całości), opis i pomiar: `docs/plany/seki-wzor-29-12.md`. Grafiki tylko do patrzenia i mierzenia: nie trafiają do repo, gałęzi, PR-a, na GitHub ani do S (S jest kopiowane do publicznej gałęzi). Arkusze „wzór | model” też trzymasz w `/root/wzor-seki/arkusze/`.
Decyzje użytkownika 29.12: nowy wygląd i strój według wzoru; „Drugi od początku, to modyfikacje po wypadku na samym starcie”: pełen zestaw wszczepów z arkusza głowy od początku gry, jedna wersja głowy i szyi. Wszczepy są wyglądem, bez premii i puli cyberware.
**Do gry model wchodzi dopiero po zgodzie użytkownika na arkusz wzór | model.** Ten brief obejmuje tylko obraz.

## Porcja 1 (obraz, kolejność)
1. **Ciało** z siatki generatora jak Mori, dorosła kobieta 27 lat, wzrost dzisiejszy. Szerokości z tabeli pomiaru ±1 punkt procentowy: szyja, barki, talia, biodra, uda, łydki. Granice ADR-0132 i decyzji 22.12: naturalna dorosła sylwetka w ubraniu roboczym, bez obcisłości i bez kadrów skupionych na ciele.
2. **Głowa:** twarz, szare oczy, brwi, włosy i spinka według arkusza 2. Punkt wyjścia S/gen22/seki/blisko-dzis (malowanie, porty, sprężyny włosów). Miny i sylaby działają jak dziś.
3. **Wszczepy głowy i szyi:** czujniki nad uszami, listwy na policzkach, płyta krtani, porty po bokach szyi, trzy pary portów na karku ze ścieżkami, płyta kręgosłupa, szwy na obojczykach. Kształt własny, bez kopiowania istniejących postaci. Kark ma czytać się z kamery gry (3 m za plecami).
4. **Strój:** kurtka z S/gen22/stroj/talia-3 (krój, znak, odblaski, rozdarcia); nowe spodnie, ochraniacze kolan i buty według arkusza 1. Elementy ubrań przez wspólny moduł `garments/`, każdy osobną warstwą; `GarmentSlot` zostaje.
5. Kołnierz odsłania kark. Hełm, kaptur, plecak v2, maska i okulary z ekwipunku nie przecinają czujników ani płyty kręgosłupa (pokaż po jednym kadrze).

## Kopie i prywatność
Katalog roboczy to `/root/wzor-seki/praca`. Arkuszy z grafiką użytkownika ani jej wycinków nie zapisuj w S, w worktree (także jako pliki nieśledzone, bo kopia zapasowa je wysyła), w PR-ze ani w opisach zadań na GitHubie. Skrypty budowy, kartę postaci (`chars/seki/`) i gotowe modele zatwierdzaj w gałęzi często: kontener może zniknąć.

## Miary
Do 20 000 trójkątów (limit jak Mori; dzisiejsza Seki 34 395), do 5 materiałów, plik do 2 MiB, ≥500 tekseli na metr, wersja KTX2 w budżecie pamięci. Łatki silnika S/gen22/stroj/spodnie-2/{obrys_po,ramiona_po}.diff (obrys, `armsOut` 12) oceń, czy dalej potrzebne po pełnym ruchu.
Bez zmiany poz rąk i klipów: pełny ruch Seki jest świeżo przyjęty. Pokaż przenikanie i odległość dłoni od ciała w klipach przed i po.

## Obraz do oceny
`pnpm podglad:postac <vrm> --arkusze orto` (dołóż widok z góry i z dołu, żeby było siedem jak we wzorze; osobny commit narzędzia), zbliżenia głowy z arkusza 2, kadry gry: 3 i 10 m od tyłu i z przodu, dzień i noc, `?look=full` i bez, `high` i `low`. Arkusz „wzór | dziś | nowy” dla użytkownika. Cel oceny ≥8/10 za zgodność ze wzorem, osobno głowa, sylwetka, strój.

## Potem, w osobnej porcji (nie teraz)
Wejście do gry: `models/seki.vrm`, manifest, `credits.ts`, ikona, ekran nowej gry, tabele dłoni i leżenia przeliczone dla nowego pliku, migawka NPR, testy z listy E7 (S/brief-0132-e7.md, „Dopisane 29.12”), propozycja 1–2 kwestii Moriego o wszczepach (PL i EN) do zgody użytkownika.

## Runda 4 (decyzja użytkownika 30.12: „Seki zgodnie z Twoimi uwagami, z wyjątkiem wszczepów - niech zostaną jak są”)
- **Wszczepy zostają bez zmian:** czujniki nad uszami, listwy, płyta krtani, porty, ścieżki, płyta kręgosłupa, szwy. Nie zmieniasz ich kształtu, położenia, barwy ani wielkości, nie oceniasz ich i nie poprawiasz „przy okazji”. Odsłonięcie listwy i ucha przez węższe pasmo włosów jest zamierzone. Włosy nie mogą przecinać czujników.
- **Do zrobienia:** wszystkie uwagi z `/root/wzor-seki/praca/uwagi-runda4.md`: włosy (pasmo, ucho, grzywka, dół boba, barwa i połysk, końce z góry), twarz (brwi, usta, rzęsy i tęczówki, barwa cienia), skóra karku w słońcu, strój (dekolt koszulki, ochraniacze kolan, spodnie, łydki, buty). Sylwetki nie ruszasz poza łydką w nogawce.
- Arkusz `ark4.png` jak ark3: wzór, dziś, nowa; głowa z pięciu stron obok wzoru w tej samej skali i pod tym samym kątem.
- main scalony z #2211 (pełny ruch Seki): sprawdź model w chodzie, biegu i przewrocie, kilka klatek na arkuszu; do tego kadr z plecakiem, kapturem i maską.
- Po tej rundzie użytkownik ogląda arkusz niezależnie od oceny.

## Runda 5 (decyzja użytkownika 30.12: „Tak zgadzam się na piątą rundę Seki”, wąska)
- **Zakres, nic ponad to:** włosy z przodu (szerokość przy policzkach i żuchwie, wypełnienie przerwy za uchem bez prześwitów, grzywka, strzępki i dolna krawędź), usta (czarna kropka, linia ust, szpic dolnej wargi, barwa), brzeg koszulki i dół rozcięcia kurtki wyżej, ochraniacze kolan (jaśniejsza płyta, zaokrąglone rogi, wypukłość), pomarańczowy punkt i czarne kropki na kurtce Hebi. Pełna lista z liczbami: `/root/wzor-seki/praca/uwagi-runda5.md`.
- **Bez zmian:** wszczepy (kształt, miejsce, barwa), oczy, brwi, uszy, skóra i jej barwa, tył włosów i podwinięcie do karku, sylwetka, spodnie, buty, reszta kurtki. Profil z boku był przyjęty: po poszerzeniu przodu pasmo w profilu zostaje na 18-24 % szerokości głowy, ucho i policzek odsłonięte, włosy nie przecinają czujników.
- Zacznij od zmierzenia obrysu włosów z przodu na wzorze na pięciu wysokościach (brew, oko, nos, usta, żuchwa) i tych samych na modelu, w częściach wysokości głowy; po zmianie różnica najwyżej 5 % na każdej. Wpisz tabelę do raportu.
- Sprawdź przenikania: runda 3 miała 19, runda 4 ma 22; po tej rundzie najwyżej 19. Trójkąty najwyżej 20 000, plik do 2 MiB.
- Arkusz `ark5.png`: wzór, runda 4, runda 5 (głowa z pięciu stron, siedem widoków ciała, gra z 1 i 3 m w dzień i w nocy, usta przy minach neutralnej, a, i; kurtka Hebi od tyłu; trzy klatki biegu). Zbliżenia ust i kolan w pełnej rozdzielczości obejrzyj sam przed oddaniem.
- Commit autora wyłącznie w gałęzi `feat/adr0132-e8s-seki`; wzorów użytkownika nie kopiujesz do worktree, do S ani na GitHub.

## Runda 6 (decyzja użytkownika 31.12: „Tak, zrób szóstą rundę Seki. Upewnij się, że Seki ma kobiece kształty - podkreślone pośladki i wydatniejszy biust. Wszczep na szyi też nie powinien się nagle ucinać tylko być zintegrowany z ciałem”)
- **Zakres:** `/root/wzor-seki/praca/uwagi-runda6.md`, w kolejności: sylwetka, wszczep szyi, włosy, usta i strój. Ta decyzja wygrywa z „sylwetki nie ruszasz” i „wszczepy bez zmian” z rund 4 i 5, ale tylko dla sylwetki i szyi.
- Sylwetkę pokaż najpierw sam sobie jednym arkuszem orto (przód, 3/4, bok, tył) obok rundy 5 i popraw liczby, zanim ruszysz włosy.
- Trójkąty najwyżej 20 000, plik do 2 MiB, przenikania w podglądzie najwyżej 19 (runda 5: 18).
- Arkusz `ark6.png`: wzór, runda 5, runda 6 (głowa z pięciu stron, szyja z przodu, z 3/4 i z tyłu z bliska w kadrze od brody do obojczyków, siedem widoków ciała, gra z 1 i 3 m w dzień i w nocy z przodu, z boku i z tyłu, usta neutralne, a, i; kurtka Hebi od tyłu; trzy klatki biegu). Obejrzyj wszystko w pełnej rozdzielczości przed oddaniem.
- Katalog scratchpad jest wspólny: własne pliki pomocnicze trzymaj w `/root/wzor-seki/praca/r6/`, nie nadpisuj cudzych. Wzorów użytkownika nie kopiujesz do worktree, do S ani na GitHub.


## Runda 7 (decyzja użytkownika 31.12: „Siódma runda na Seki”, wąska)
- **Zakres:** `/root/wzor-seki/praca/uwagi-runda7.md`, nic ponad to. Sylwetka i szyja z rundy 6 zostają co do wierzchołka; pokaż to porównaniem siatek.
- Zacznij od scalenia origin/main. Obrys włosów zmierz na wzorze i na modelu na pięciu wysokościach (brew, oko, nos, usta, żuchwa) z przodu, z boku i z 3/4; różnica najwyżej 5 % wysokości głowy, tabela w raporcie.
- Trójkąty najwyżej 20 000, plik do 2 MiB, przenikania w podglądzie nie więcej niż w rundzie 6 poza punktem 7, który ma spaść.
- Arkusz `ark7.png`: wzór, runda 6, runda 7: głowa z ośmiu stron co 45 stopni w tej samej skali, gra z 1 i 3 m z przodu, boku i tyłu w dzień i w nocy, kamizelka balistyczna z przodu, z 3/4 i z boku, kurtka Hebi, trzy klatki biegu i chodu.
- Pliki pomocnicze w `/root/wzor-seki/praca/r7/`. Wzorów użytkownika nie kopiujesz do worktree, do S ani na GitHub. Kadry pokazują postać w całości albo samą głowę i strój roboczy, bez kadrów skupionych na ciele.
