# Tułów i ręce z klipów w chodzie i biegu (G-2110, prośba użytkownika 26.12)
Zasady: S/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). START PO SCALENIU paczki rąk (fix/rece-w-ciele). Klipy: /root/mixamo/{Female Locomotion Pack,Action Adventure Pack}; brakujące (ranni, kucanie, pistolet, pijani) pobiera orkiestrator z Dysku. FBX nie trafiają do repo.
## Stan (zmierzony)
ADR-0090 pkt 4 (17.11) zostawił górę ciała proceduralną. Do dziś zdrowa postać w chodzie i biegu ma tylko nogi z klipu. `poseBody`: obrót tułowia 0, pochylenie `RUN_LEAN` dopiero od 5 m/s (pełne 6,6), a ręce biegną od tej samej prędkości; nogi biegną już od 2 do 4 m/s. Tułów rigu to jedna bryła z biodrami, `HumanoidRetarget` nie rusza kości kręgosłupa i klatki.
Klipy (S/tulow-klipy.mjs), stopnie: chód K pochylenie -5..-3, barki wobec bioder -22..9, łokieć 25..66; bieg K 11..13, -14..29, 76..105; chód M -5..-3, -14..11, 25..58; bieg M 5..14, -26..27, 78..121.
## Zakres
1. Klipy ciała dla walk, run, walkM, runM (oraz bok i tył) w tools/animations; biodra osobno od klatki: skręt barków wobec bioder nie może obracać nóg ani całej postaci.
2. Skręt i ugięcie rozłożone na kręgosłup i klatkę w retargecie, głowa dalej patrzy przed siebie. Pożyczone ubrania, fartuch, sprężyny, kamizelka i kotwica klatki idą za kością.
3. Wolne ręce w chodzie i biegu z tych samych klipów, z odstępem od ciała jak po paczce rąk. Ta sama prędkość przejścia co nogi.
4. Celowanie, broń, niesienie, osłona, drabina, auto, ranni, kucanie: bez zmian, chyba że pomiar pokaże poprawę; celność z G-1610, G-1594, G-1608 zostaje.
5. Sprint: klip do 4 m/s, dalej pochylenie rośnie; bez skoku przy przejściach (tułów i nadgarstek na klatkę).
## Odbiór
Najpierw FILM dziś | po (Seki, Mei, Tetsu; chód 1,4, bieg 3,5, sprint 5,5, ruszanie i zatrzymanie; przód, bok, tył) dla użytkownika, testy i mutacje raz po jego zgodzie. Koszt pozowania na postać dla 46 osób. Dopisek do ADR-0090 (nowy ADR albo 0132/0142 według architekta), bo zmienia jego punkt 4.

## Dopisek 26.12, 21:50 (ma pierwszeństwo)
- Baza: origin/main po scaleniu paczki rąk (sprawdź `git log origin/main | grep G-2104`). Worktree /home/user/SpinalTap/.claude/worktrees/tulow, gałąź feat/tulow-z-klipow. Film S/tulow/film{N}.mp4 (do 60 s, do 15 MB) i S/tulow/ark{N}.png, przyrządy do rąk z S/oc-rece4 i S/rece-film.
- Pasek z areny `pnpm podglad --arena stop chod` (S/podglad-zywo.md) do szybkich prób; arena nie mrozi oczu, więc bez różnic pikseli.
- Prędkość rozstrzyga: nogi biegną od 2 do 4 m/s, więc tułów i ręce przechodzą w tym samym oknie, a dzisiejszy próg 5 m/s znika.
- Paczka rąk dała trucht przy 3,5 m/s (dłoń przy pasie, odstęp 15-26 mm) i użytkownik go przyjął na filmie. Ręce z klipu mają wyglądać co najmniej tak samo dobrze: gdy klip odsuwa dłoń od ciała albo wprowadza ją w ciało, zostaje pozycja z paczki rąk, a z klipu bierzesz rytm.
- Ranni: skłon z klipu utykania zostaje jak dziś (G-1594); sprawdź, że tułów z klipu nie dodaje się do niego drugi raz (błąd tej klasy wyszedł w paczce rąk).
- Etap kończy się filmem i oceną; testy, mutacje i bramki dopiero po zgodzie użytkownika.

## Dopisek 27.12 (propozycja użytkownika, ma pierwszeństwo przed wszystkim wyżej)
Słowa użytkownika: odstęp rąk „dopasowany do postaci / modelu”; „nie powinniśmy zachowywać naturalnego ich położenia, a jeśli w drogę wchodzi materiał to po prostu go uginać”; „próba wyjścia z pętli zmian szkieletu w nieskończoność”.
Zasada tej próby: **ręka idzie z klipu, ciało jest twarde, ubranie ustępuje.**
1. Tułów i wolne ręce z TEGO SAMEGO klipu, bo klip ma je już dopasowane do siebie. Nie dokładaj `freeArm`, `jogArm` ani szukania kąta co klatkę.
2. Na model jedna stała poprawka odwiedzenia ramienia (osobno chód i bieg), policzona raz przy wczytaniu z szerokości barków i bioder SAMEGO CIAŁA, bez ubrania. Gdzie siatka ciała pod ubraniem jest wycięta, bierz kości i kapsuły bioder oraz ud. Co klatkę wolno tylko nie dopuścić dłoni do wnętrza ciała, płynnie i rzadko; zmierz, w ilu procentach klatek to działa (cel do 5%).
3. Ubranie ugina się pod ręką: przedramię i dłoń to po dwie kapsuły na rękę, a wierzchołki ubrania w ich wnętrzu przesuwają się do ich brzegu, w stronę ciała, najwyżej tyle, ile jest miejsca do ciała, z miękkim przejściem 3-5 cm. Miejsca: `npr/toon-shader.ts`, `npr/shadow-depth-shader.ts` (`positionUpdated`), kontur i bufor geometrii, żeby kreska i cień szły za wgnieceniem. Nie dotyczy rękawów tej samej ręki, skóry, włosów ani twardych rzeczy (torba, pas, kabura, zbroja, protezy). Spódnice i poły na sprężynach albo łańcuszkach dostają te same kapsuły jako zderzenia w `spring-bones.ts` / `sheet-*`, jeśli da się to zrobić tanio; inaczej wystarczy wgniecenie.
4. Próba na trzech postaciach, które najlepiej pokażą granice: Seki (krótka kurtka i spodnie), Hana (długa spódnica), Kurosawa (szeroka marynarka). Prosty przełącznik deweloperski; bez wchodzenia do gry.
5. FILM w trzech kolumnach: dziś | ręce i tułów z klipu | to samo z uginanym ubraniem. Chód 1,4, bieg 3,5, sprint 5,5, ruszanie i zatrzymanie; przód, bok, tył; zbliżenia na biodro i dłoń.
6. Raport ma odpowiedzieć liczbami: największe wejście dłoni w ciało i w ubranie, skok nadgarstka na klatkę, odstęp dłoni od CIAŁA dziś i po, koszt procesora na postać dziś i po, instrukcje dodane w shaderze, oraz ile linii z `arm-clear.ts`, `body-now.ts`, `body-room.ts`, `arm-room.ts` i ich testów dałoby się usunąć. Napisz wprost, gdzie ta droga jest gorsza (np. dłoń przy udzie podniesionym pod długą spódnicą, cienkie ubranie bez zapasu).
7. Paczki rąk nie cofaj: jest w grze i zostaje do porównania. Decyzja o zastąpieniu jej po filmie.

## Dopisek 27.12, 05:35
- Paczka rąk jest w main (24c64a6d4, #2114); worktree tulow stoi na tym commicie.
- Pomiar odległości dłoni w testach (`packages/engine/test/arm-clearance.ts`, `arm-scene.ts` z `warm()`) jest teraz ok. 3,4 razy szybszy i nadaje się do liczenia tabeli „dziś | klip | klip z uginaniem”.
- Obok działa jedna ciężka praca z przeglądarką (worktree mgla). Najwyżej jeden własny przebieg przeglądarki naraz.
- Poprawek nie sprawdzaj w samej symulacji ani w samym teście: film i liczby pochodzą z gry albo z podglądu postaci w rendererze gry.
