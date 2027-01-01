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
