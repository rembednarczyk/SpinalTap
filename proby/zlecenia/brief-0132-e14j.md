# ADR-0132 E14j: dłoń sięga po broń przy dobyciu i schowaniu
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). Plan: docs/plany/warstwy-ubran.md, wiersz E14j. Przegląd klipów: docs/animacje-mixamo.md („schowanie i dobycie karabinu” i dwa wiersze niżej).

## Decyzja użytkownika (01.01)
Po obejrzeniu filmu z dobywaniem dograł klipy `Rifle Put Away`, `Drawing Gun` i paczki z karabinami i chce tego ruchu. Zmiana ruchu rąk wchodzi do gry dopiero, gdy przyjmie film, więc ta porcja kończy się na filmie.

## Stan
Od #2264 schowana broń wisi w kaburach, pętlach i na paskach (`renderer/{loadout,stowage,carry-fit}.ts`), ale przy dobyciu przeskakuje do ręki w jednej klatce. `DRAW_SECONDS` = 0,4 (`character-poses.ts:11`, `rig.drawn` 0-1). Zmierzone: dłoń mija kaburę pistoletu o 12 cm na stojąco i 39 cm w kucaniu, pałkę o ok. 50 cm.

## Zakres
1. Pistolet do kabury na prawym biodrze, broń długa i ostrze za plecy, pałka do pętli. Dobycie i schowanie. Kształt ruchu z klipów: `Rifle Put Away` (dobycie to ten sam klip od tyłu), `Drawing Gun` (u gangera z bronią za paskiem wprost; u Seki i policji tylko charakter ruchu, koniec drogi dłoni do kabury), `Pro Melee Axe Pack` equip/disarm over shoulder i underarm.
2. Koniec drogi dłoni liczony do rzeczywistego miejsca chwytu na tej postaci (kabury dopasowują się do ciała i kurtki), nie wpisany na sztywno.
3. Broń zmienia miejsce w klatce, w której dłoń jest na chwycie; wylot nie przecina ciała w drodze do celowania.
4. Zmiana broni na broń: schowanie i dobycie w dzisiejszym czasie. Przerwanie w połowie (trafienie, unik, chwyt, śmierć, wejście do auta, drabina) nie szarpie.
5. Nogi, tułów w marszu i biegu oraz reszta póz bez zmian. Widok z oczu: dłoń i broń wjeżdżają z dołu kadru po stronie kabury, celownik działa jak dziś.
6. Reguły bez zmian: 0,4 s, chwila, od której można strzelać, zasięg, `core` i `sim`, złote ślady.

## Przyjęcie
- W klatce zmiany miejsca broni środek dłoni najwyżej 4 cm od chwytu: stojąc, w marszu, biegu i kucaniu, dla Seki (z kurtką i bez niej), policjanta, strażnika i gangera.
- Broń między klatkami przy 60 kl./s nie skacze (pokaż największy krok na klatkę i co go robi); nadgarstek i łokieć w granicach zgięć z testów dłoni i łokcia.
- Dłoń i przedramię nie wchodzą w ciało ani ubranie ponad 1 cm.
- Dobycie w 0,4 s wygląda na szybki, pewny ruch, a nie na wymachiwanie; bez przystanków z długiego klipu.

## Dane i licencja
Kopia lokalna /root/mixamo jest niepełna, więc tablic klipów nie da się policzyć od nowa w całości: dołóż nowe klipy osobnym plikiem `*.generated.ts` (wpis NOT_BAKED w tools/map-przelicz/test/tables.test.ts) i wpisem w manifeście narzędzia `tools/animations`. Pliki FBX, klatki i X Bot nie wchodzą do repo, na GitHub, do PR ani do kopii zapasowej.

## Film
Kolumny dziś | nowe, te same ujęcia z boku, 3/4 i z oczu: Seki pistolet, karabin, ostrze, pałka (dobycie, celowanie, schowanie) stojąc, w biegu i kucając; zmiana pistolet na karabin; policjant i ganger. Każde ujęcie raz w tempie gry i raz zwolnione 4 razy. Zwykłe postawy i kamery, Seki w swoim stroju roboczym. Wzorów użytkownika (/root/wzor-seki) nie pokazuj i nie kopiuj.

## Kolizje i maszyna
Inne gałęzie: ladowanie i kop-sprint (`clips/{air,roll,move}-clips.ts`, `full-feet.ts`, `full-pose.ts`, `camera/view-*`), cien2 i cien-kolor (`npr/*`). Omijaj te pliki; gdy musisz, zmiana mała i opisana. 01.01 o 20:50 zabrakło pamięci (15 GB): najwyżej jedna przeglądarka naraz, testy po jednym procesie, dysku ok. 3 GB, po sobie sprzątaj własne katalogi.

## Runda 4 (wąska; użytkownik się zgodził 02.01: „Zgoda na 1 2 i 3”; film 4 idzie do niego przed wejściem do gry)
Najpierw wlej origin/main (ok. 100 commitów: kabury #2264 i kopnięcie #2268 są na main, doszło cieniowanie #2271, ciało Seki #2274) i sprawdź na dwóch klatkach, że ruch rundy 3 się nie zmienił. Nowe nogi w kucki (0145 5a) idą osobno, ich plików `clips/crouch-clips`, `body-pose` nie ruszaj.
1. Z oczu: ostrze i pałka wjeżdżają z dołu kadru i tak samo schodzą (dziś i w rundzie 3 wyskakują w jednej klatce na 69 % i 26 % wysokości). Opuszczenie ostrza ok. 0,60 m albo 0,32 m z pochyleniem, pałki ok. 0,45 m; krok czubka do 15 % kadru na klatkę.
2. Cios ostrzem w połowie dobycia: broń cały czas liczona z dłoni, dłoń-chwyt najwyżej 4 cm w każdej klatce, klinga co najmniej 5 cm od głowy (runda 3: miecz odrywa się na 14-20 cm przez 3 klatki, to pogorszenie wobec gry).
3. Śmierć z ostrzem w połowie dobycia: ostrze upada z miejsca dłoni, najwyżej 1 klatka w ciele.
Reszta uwag oceny 3 (lufa przez łokieć, lewa dłoń przed wylotem, fałda pod pachą gangera, pałka 5,5 cm w tułowiu) tylko, jeśli wychodzi przy okazji. Ujęcia: oczy-ostrze, oczy-palka, przerw-cios2, przerw-smierc2 i jedno zwykłe dobycie każdej broni.
Gałąź jest za main o ok. 110 commitów: scalenie zrób osobnym commitem, potem `pnpm -s depcheck` i `god-measures`, `god-objects`. Dysk ma ok. 5 GB: surowe klatki filmu kasuj po złożeniu filmu, zostaje film4.mp4, ark4.png i dist-po.

## Domknięcie (zgoda użytkownika 02.01 ~16:25: „Oba mogą wejść i popraw braki”)
Film 4 przyjęty. Teraz w tej kolejności, jednym podejściem:
1. Poprawki ruchu (każda z liczbą przed i po, klatki w `pm/dobycie/ark5.png`, film tylko trzech zmienionych ujęć `film5.mp4`):
   a. śmierć w połowie dobycia: ostrze po wypuszczeniu z ręki ląduje 0,6-0,8 m od bioder (dziś 1,0-1,5), prędkość w tył mniejsza o 40-50 %, nadal najwyżej 1 cm w ciele; to samo dla trafienia z ośmiu kierunków;
   b. karabin: łokieć 4-5 cm na zewnątrz albo obrót broni o 1-2 klatki później, lufa nie przechodzi przez przedramię ani łokieć; lewa dłoń dochodzi do łoża 2 klatki później i opada 3-4 klatki wcześniej przy chowaniu;
   c. pałka: ramię najwyżej 2 cm w kurtce (dziś 5,5), łokieć 3-4 cm i bark 2 cm do przodu; cios tuż po połowie dobycia nie wkłada pałki w udo;
   d. ostrze z oczu: dłoń widać od ok. 0,15 s (dziś 0,23), o ile krok góry ostrza zostaje do 15 % kadru na klatkę.
   Gdy któraś poprawka psuje przyjęty ruch, zostaw stan z filmu 4 i napisz dlaczego.
2. Cios przed połową dobycia (miecz przeskakuje z pochwy do dłoni): test, że gra nie przyjmuje ciosu przed chwilą chwytu także z cechą `balanced` (0,21 s).
3. Scalenie main, testy progów z obu stron i miejsc podłączenia, koszt klatki przed i po (Seki, 10 postaci), lista mutacji `docs/mutacje/adr0132-e14j.json`, mutacje według `mutacje-ci.md` z `--auto-linie`, `changelog.d` (feat), opis PR `pr-0132-e14j.md` (gałąź i liczby po poprawkach).
Kolizje: #2279 (`kucanie`) dotyka `character-views.ts`, `leg-pose.ts`, `body-pose.ts`; wejdzie pierwszy, jeśli będzie zielony wcześniej.
