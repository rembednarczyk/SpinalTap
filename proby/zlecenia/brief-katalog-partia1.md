# Zlecenie K1: pierwsza partia katalogu modyfikacji (z minimalnym K0)

Autor: budowniczy generatora postaci (umiejętność `generator-postaci`). Zasady ogólne: `S/brief-rules.md`. Skróty: `S/` = `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/`, `P/` = `S/gen22/`, `K/` = `P/katalog/`.

## Cel

Trzy pozycje w czterech poziomach, zbudowane z danych i obejrzane na dwóch ciałach: `noga-ploza` (cięcie `podudzie`), `pokrywa-ciemienia`, `stelaz-plecowy`. Do tego tyle K0, ile te trzy karty potrzebują. Wynik ma odpowiedzieć na trzy pytania: czy różnice poziomów widać w bryle, czy da się ruszać taką nogą, i **ile trwa jedna partia**, bo z tego powstanie plan pozostałych 58 pozycji.

Kierunek (`P/STYL.md`, `P/WSPOLNE.md`): biedniejsze wszczepy prowizoryczne, bogatsze lepiej wkomponowane w ciało. Słowa użytkownika: „Posłużmy się trikami, które stosują takie gry jak cyberpunk 2077 aby to dowieźć - daje Ci wolność twórczą”. Wolność dotyczy kształtu; liczby z kart i limity obowiązują. Żadnych znanych postaci, marek ani znaków z istniejących gier.

## Gdzie i jak pracujesz

- Tylko w `K/partia1/`. **Repozytorium i `K/katalog.*` są do odczytu. Bez commitów w repo i bez pusha.**
- Trwałość: po każdym kroku kopiuj stan do `K/partia1/obiegi/<nr>/` (skrypty i arkusze). Orkiestrator wypycha wynik na gałąź prób.
- **Jeden Blender naraz:** `flock S/blender.lock nice -n 10 blender -b --factory-startup -P <skrypt> -- …` (Blender 4.0.2, `/usr/bin/blender`). Bez Blendera licz w Pythonie i rasteryzatorze.
- Zatrzymujesz tylko procesy, które sam uruchomiłeś, po PID.
- Najwyżej trzy obiegi poprawek na pozycję. Pozycja, która po trzecim nie przechodzi, wypada z partii z opisem powodu. Do ok. 100 tur.
- Zapisuj w `czas.json` początek i koniec każdego kroku (K0, każda pozycja, każdy obieg, pomiary, arkusze).

## Wejścia

- `K/katalog.json`: trzy karty, `miejsca_ciecia_ubran`, `limity`. `K/katalog.md`: rozdziały 2, 6 i 8.
- `K/projekt-technika.md`: rozdziały 1.1–1.3 (części i gęstość), 2.1–2.2 (karta i poziom), 6 (wagi, gniazda, skóra, ubranie), 7 (pomiary).
- `K/projekt-protezy.md` i `K/projekt-elementy.md`: opisy tych trzech pozycji (grep po id). Przy różnicy wygrywa `katalog.json`.
- Kod prób: `P/modyfikacje/v2/{bryly,czesci,atlas,info}.py`, `P/poziomy/parametry.py`, `P/poziomy/raport.md` (część 2), `K/technika-pomiar/gb.c`, zapis GLB `P/cien/glowaB/vrmio.py`.
- Ciała: `/home/user/SpinalTap/packages/app/public/models/{ganger,base-female}.vrm`.

## Pliki wyniku

```
K/partia1/
  mods/bryly.py czesci.py polacz.py gniazda.py atlas.py zapis.py
  mods/karty/{noga-ploza,pokrywa-ciemienia,stelaz-plecowy}.json
  mods/poziomy/{odzysk,seryjny,sluzbowy,na-miare}.json
  mods/pomiar/…            pozy, przenikanie, chód, piksele, wersje
  testy/                   uruchamiane jednym poleceniem
  glb/<id>-<poziom>-L0..L3.glb
  arkusze/*.png  raport.json  raport.md  czas.json
```
Układ jak docelowy `tools/blender/characters/mods/`, żeby przeniesienie do repo było kopią. Plik do 500 linii, funkcja do 120.

## Minimalne K0 (najpierw, bez kształtów)

1. Karta i poziom jako dane. Łączenie: domyślne rodzaju, poziom, karta, wyjątek karty dla poziomu, ziarno egzemplarza. Nazwa poziomu występuje tylko w `polacz.py`.
2. Z ośmiu rodzajów części potrzebne są teraz: `kolnierz`, `plyta`, `skorupa`, `kabel` i `oprawa`. `przegub` i `silownik` zostają na później. Udawany siłownik, amortyzator albo sprężyna jest błędem.
3. Gniazda `srodek-podudzia`, `ciemie` i plecy zmierzone na obu ciałach. Żadnych współrzędnych w kartach, tylko gniazda i ułamki kości.
4. Wersje L0–L3 z parametru gęstości tej samej karty, bez decymacji. Znak rozpoznawczy zostaje w każdej.
5. Jeden atlas 1024 i jeden materiał na wszystko.
6. Rasteryzator: sprawdź go na ręce z próby (`P/poziomy/tmp/p1..p4.glb`): 619–784 px z 10 m z granicą 10%. Dopiero potem jego liczby coś znaczą.

**Kontrola K0:** sztuczny piąty poziom z wymieszanych wartości buduje się na wszystkich trzech kartach; dwa procesy dają te same bajty; zmiana kolejności kluczy w JSON niczego nie zmienia.

## Trzy pozycje

**`noga-ploza`.** Lej z tyłu wycięty do 45 mm, dalej jedna listwa 60 × 16 mm (z projektu 9 mm, z boku tylko 1 piksel z 10 m): cofa się o 90 mm i wraca pod stopę, łuk 380 mm. Podłogi dotyka 90 mm łukowej gumy, której środek leży 60 mm przed osią kostki zamiast ok. 120 mm pod śródstopiem; przy pochyleniu 20° daje to 2 cm zamiast 4 cm różnicy wysokości.
- 1 z odzysku: resor piórowy z auta: druga, krótsza blacha 160 mm na śrubach.
- 2 seryjny: jedna szara listwa i pomarańczowa klamra.
- 3 służbowy: szersza 88 mm, z otworem i numerem na leju.
- 4 na miarę: ciemny kompozyt ze złotym brzegiem, lej w kolorze skóry.
- Spodziewane trójkąty 1010/900/700/530; różnica bryły 1–2: `druga_blacha_mm` 160 mm, 2–3: `szerokosc_mm` 28 mm; z 10 m: pusty tył łydki i łuk 380 mm, najsilniejsza sylwetka za najmniej trójkątów.

**`pokrywa-ciemienia`.** Płyta 112 × 80 mm po krzywiźnie czaszki, jedna szczelina, zawias i zamek, wystaje 4–7 mm. Widać ją z tyłu i z góry, czyli z kamery gry.
- 1 z odzysku: płyta za mała (84 mm), cztery klamry, szrama przez włosy.
- 2 seryjny: owal 112 mm z zawiasem i dwiema śrubami.
- 3 służbowy: sześciokąt schodzący niżej, 106 mm, z numerem 20 mm.
- 4 na miarę: płytka z wzorem włosów wyciętym w żłobkach, na zamku jedna złota spinka.
- Spodziewane trójkąty 480/390/340/170; różnica bryły 1–2: `dlugosc_mm` 28 mm, 2–3: `wysokosc_mm` 26 mm; z 10 m: duża jasna płyta w ciemnych włosach.

**`stelaz-plecowy`.** Rama 460 × 280 mm odstaje 45 mm: dwie szyny, poprzeczka nad barkami, zaczep na skrzynkę. Czytelna z 25 m od tyłu i z boku, na każdym ubraniu.
- 1 z odzysku: rama od plecaka turystycznego ze spawem i skrzynką z targu.
- 2 seryjny: pomarańczowa poprzeczka i torba termiczna.
- 3 służbowy: biały pas i kontener z numerem 60 mm.
- 4 na miarę: cienka rama z futerałem instrumentu, złote zaczepy.
- Spodziewane trójkąty 1260/1090/900/670; różnica bryły 1–2: `ladunek_wysokosc_mm` 100 mm, 2–3: `ladunek_wysokosc_mm` 60 mm; z 10 m: rama wystająca nad barki.

**Ubranie.** `noga-ploza`: jedna nogawka cięta w `srodek-podudzia`, z podwiniętym brzegiem 12 mm, druga długa. Na `ganger.vrm` tniesz siatkę spodni, na `base-female.vrm` noga jest goła. `pokrywa-ciemienia`: włosy odsunięte, nie przebite; czapka i kaptur ją zakrywają, bez otworu. `stelaz-plecowy`: na ubraniu, bez cięcia; pasy idą po ubraniu i kończą się w ramie.

**Poziom 4 pokrywy** to wzór włosów wycięty w żłobkach i jedna złota spinka. Sama złota linia po obrysie nie wystarcza, bo tak wyglądałyby wszystkie drogie części.

**Płoza i podłoga.** Gra liczy oparcie stóp z kostki i stałych długości nogi (`rnd/clips/move-clips.ts:121-136`), a stopa jest sztywna z podudziem (`rnd/model-rig.ts:12`). Punkt styku musi więc leżeć 60 mm przed osią kostki, a płoza nie może udawać ugięcia.

## Pomiary (`raport.json`)

| Pomiar | Próg |
|---|---|
| Trójkąty L0–L3 | nie więcej niż `spodziewane_trojkaty` z karty; zapisz stosunek do rozpisu, bo narzut ×1,4 pochodzi z jednej ręki |
| Różnica bryły poziomów 1–2 i 2–3 | co najmniej 26 mm w wymiarze z `roznica_bryly`, zmierzona na siatce |
| Przenikanie ponad zdrową kończynę | do 3 mm na widoku, do 8 mm zasłonięte; na głowie do 1 mm; pozy z rozdziału 8 katalogu, kolano 0, 83, 117, 138° (151° tylko w raporcie) |
| Szczelina przy kołnierzu | żadnej dziury powyżej 1 mm |
| Chód i bieg z płozą | styk do 2 cm od podłogi; przesuw w czasie podparcia nie większy niż stopy zdrowej nogi |
| Schody i pochylnia | to samo, na jednym stopniu i pochyleniu 20° |
| Pole znaku z 3 m / 10 m | co najmniej 30% pola karty z 3 z 8 kierunków, najwyżej 200%: `noga-ploza` od 1000 / 90 px; `pokrywa-ciemienia` od 400 / 35 px; `stelaz-plecowy` od 5650 / 505 px |
| Odróżnialność poziomów | z 3 m co najmniej 3 razy więcej niż dwa egzemplarze tego samego poziomu |
| Zmiana wersji | kontur do 1 piksela na progach 8, 20 i 45 m |
| Rozmiar | bajty na trójkąt przy 24 B na wierzchołek (katalog zakłada 40) |

Każdy pomiar najpierw na znanym złym przykładzie, który ma paść: płoza ze stykiem 120 mm przed kostką, pokrywa wciśnięta 5 mm w czaszkę, poziom 2 pokazany dwa razy jako 1 i 2, L3 bez płozy. Pomiar, który ich nie wykrywa, nie liczy się jako dowód.

Poziom 4 pokrywy ma z 10 m prawo być niewidoczny (karta: `nie`), a próg z 3 m go obowiązuje.

## Arkusze do obejrzenia

Oglądasz każdy sam, zanim oddasz, i zapisujesz jednym zdaniem, co jest nie tak.
1. Każda pozycja: cztery poziomy obok siebie, przód, bok, tył, z 3 m.
2. Zbliżenie styku z ciałem na każdym poziomie (z 1,2 m).
3. 3, 10 i 25 m w rozdzielczości gry, środek powiększony, w dzień i w nocy.
4. Jasna i ciemna karnacja; `ganger.vrm` i `base-female.vrm`.
5. Płoza: osiem klatek chodu z boku z linią podłogi, siad, schodek.
6. L0–L3 obok siebie w odległości, w której się zmieniają.
7. Jedna osoba ze stelażem i jedna z płozą w prawdziwym rendererze: `pnpm podglad:postac <plik> --out …`, ta sama blokada co Blender. Polecenie czyta repo; wynik zapisuj w `K/partia1/`.

Do ślepej oceny przygotuj osobny zestaw bez podpisów i klucz poza jego katalogiem: 10 obrazów, pytania „co to jest” i „który z czterech poziomów”. Zalicza 7 z 10. Ocenia ktoś inny niż autor.

## Przyjęcie

- 12 wersji (3 × 4) z L0–L3, wszystkie pomiary z wynikiem, wszystkie arkusze obejrzane.
- Skan kodu: poza `polacz.py` żadnej nazwy ani numeru poziomu.
- Żadnych części, które udają ruch; każda część trzyma się ciała albo innej części.
- Wymiary niezgodne z kartą opisane jako „karta → budowa, powód”. Katalogu nie poprawiasz, zmianę wprowadza orkiestrator w `K/scalenie/`.
- Pozycja nieudana jest wynikiem, jeśli powód jest zmierzony.

## Raport (do 2500 znaków)

Co powstało i gdzie; tabela pomiarów z niezdanymi na początku; czas każdej pozycji i wniosek, ile pozycji mieści się w jednej partii; stosunek trójkątów do rozpisu i bajty na trójkąt; co wygląda źle; czego nie sprawdzono (cieniowanie arkuszowe z ADR-0142, ubrania z E10, prawdziwy telefon).

Uzupełnienie 23.12: rozmiar paczki gry na razie nie jest kryterium (użytkownik). Mierz go i zapisz, ale nie tnij szczegółu z jego powodu. Pamięć: obok T0 idzie próba KTX2 (brief-0076-ktx2.md), więc w tabeli pamięci podaj też wariant z obsadą ok. 75 MiB.

## Dodatek 24.12: próba 3D Builds (decyzja użytkownika)
Poza trzema pozycjami partii zbuduj w Blenderze jeszcze `lokiec-krazkowy` w jednym poziomie (seryjny) według karty z `K/katalog.json`, z osobnym czasem w `czas.json`. Wersję 3D Builds robi orkiestrator, nie autor partii: z tych samych wymiarów karty, eksport STL, potem ta sama droga do GLB. Wynik obu: arkusz obok siebie w rendererze gry (0,5 m, 3 m, 10 m, zgięcie 0/60/120°), trójkąty L0-L3, czas do pliku gotowego do gry. Ocenia osobny agent, który nie wie, która wersja jest skąd.

## Dopisek 27.12: plecak szkolny (decyzja użytkownika, G-2149)
Do partii dochodzi czwarta, zwykła rzecz bez poziomów: `plecak-szkolny`, zamiast dzisiejszych pudełek `bag` z `packages/engine/src/renderer/model-accessories.ts`. Razem ze `stelaz-plecowy`, bo oba trzymają się pleców i mają pasy po ubraniu.
- Bryła: korpus z zaokrąglonymi brzegami, klapa, kieszeń, uchwyt, dwie szelki leżące na barkach i wracające pod pachami do dołu plecaka. Kolory z dzisiejszej puli `BAGS`.
- Leży na plecach w dwóch miejscach, na barkach i w pasie: szpara do 2 cm w staniu, chodzie, biegu i zatrzymaniu, szelki nie wchodzą w ciało ani w ubranie, brak jasnego błysku na ściance.
- Dopasowanie do ciała dziecka (Hina, Nao) i dorosłego z puli. Dziecko dostaje zwykły noszony przedmiot, żadnych wszczepów ani zmian ciała.
- Film: Hina i dorosły przechodzień, chód, bieg, stop, z boku i z tyłu, dziś obok nowego.
- Wejście do gry osobnym PR-em: zamiana dodatku w dzisiejszej obsadzie nie musi czekać na nowe postacie.

## Dopisek 27.12: brakujące wejście
`K/katalog.json` nie wrócił po wymianie kontenera (jest `katalog.md` i dane w `K/scalenie/`). Zacznij od odtworzenia go przez `K/scalenie/buduj.py` i porównaj z `katalog.md`. Skrypty prób działają: odtworzone 27.12 arkusze ręki, głowy i kręgosłupa leżą w S/pokaz-mod/.

## Dopisek 28.12, start partii (ma pierwszeństwo przed resztą)
- **Wejście jest odtworzone:** `K/katalog.json` zbudowany 28.12 przez `K/scalenie/buduj.py`, a `katalog.md` wyszedł identyczny jak zachowany. Karty są w kluczu `pozycje`. Nie budujesz go ponownie.
- **Nie wróciły:** `K/technika-pomiar/gb.c` (rasteryzator) i `P/poziomy/tmp/p1..p4.glb` (ręce kontrolne). Rasteryzator weź z repo: `tools/blender/garments/raster.py` (raczej wystarczy) albo napisz prosty z buforem głębi. Ręce kontrolne odtwórz skryptami z `P/poziomy/`; gdy to trwa dłużej niż jeden obieg, sprawdź rasteryzator na bryle o znanym polu i napisz to w raporcie.
- **Blokada:** zamiast `S/blender.lock` używaj `/home/user/bin/seki-heavy timeout 900 nice -n 10 blender -b --factory-startup -P …` (limit czasu w środku). Podgląd w rendererze gry tak samo: `/home/user/bin/seki-heavy timeout 900 pnpm -s podglad:postac …`.
- **Repo do odczytu i do podglądu:** `/home/user/SpinalTap/.claude/worktrees/narzedzie` (świeży main). Nic tam nie zmieniasz. Generator, z którego warto brać gotowe rzeczy (wagi, szycie, zapis VRM, materiały): `tools/blender/{characters,garments}`; miernik rąk i ciała czyta dopiero w PR #2144 osiem wag, więc pomiarów na płachtach z łańcuszkami nie opieraj na starej wersji `arm-clearance.ts`.
- **Podział na dwie części.** Część A: minimalne K0 i trzy pozycje. Część B (osobny agent, po ocenie części A): `plecak-szkolny` i `lokiec-krazkowy` w jednym poziomie. Rób tylko swoją część.
- **Zdjęcia w ruchu:** ruch oceniamy na filmie (`tools/character-preview/src/film.ts`), ze zdjęć wyciągaliśmy błędne wnioski. Płoza, stelaż i plecak: chód, bieg, zatrzymanie, z boku i z tyłu, do 20 s.
- **Najpierw obraz.** Kolejność: bryła, arkusz, własne obejrzenie, pomiary. Testy (`testy/`) krótkie i na końcu.
- Arkusze dla użytkownika mają polskie podpisy z prawdziwymi znakami, bez nazw plików i skrótów. Użytkownik ogląda je na telefonie: największy bok do 2000 px, najwyżej osiem pól na arkusz.
- Dysk: zostaw co najmniej 10 GB wolnego; klatki filmów kasuj po złożeniu filmu (tylko własne, pełną ścieżką).
- Raport agenta do 1500 znaków (zamiast 2500), pełny opis w `K/partia1/raport.md`.
