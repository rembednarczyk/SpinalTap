# ADR-0145 etap 5b: upadki zgodne z kierunkiem trafienia (G-2360, G-1153)
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). ADR: docs/adr/0145-*.md, wiersz 5b. Klipy: docs/animacje-mixamo.md, wiersze 128-130; `/root/mixamo/Pro Rifle Pack` (sprawdź, czy są wszystkie trzy, zanim zaczniesz; gdy nie ma, napisz i stań).

## Decyzja użytkownika (01.01)
„Tak, dopisz podmianę ruchów z tabeli do kolejki”. Ruch wchodzi do gry dopiero, gdy użytkownik przyjmie film, więc ta porcja kończy się na filmie.

## Zakres
1. Trafienie w głowę od tyłu: upadek na twarz (`death from back headshot`). Dziś `deathClipOf` (`packages/engine/src/renderer/clips/death-clips.ts`) wybiera `deathHead` bez patrzenia na kierunek.
2. Trafienie z boku: `death from right` i jego odbicie, zamiast przodu albo tyłu.
3. Śmierć w kucki: `death crouching headshot front`, zaczęty z dzisiejszej pozy kucania.
4. G-1153: stopy nie suną przy skróconych biodrach. Notatka 29.12 przy G-1153 opisuje, co już próbowano i czemu zawiodło: trzymanie samych stóp wprowadza udo w dłoń i nogę w nogę. Zacznij od klipów z krótszym niesieniem i dłuższych kroków w trakcie upadku; przesunięcie bytu w symulacji jest poza porcją (zmienia złote ślady), najwyżej opisz je jako propozycję z liczbą.

## Przyjęcie
- Kierunek: trafienie od przodu, tyłu, lewej i prawej, w głowę i w tułów, stojąc, idąc i w kucki: tabela dziś | nowe, w którą stronę pada i czy leży klatką w dół.
- Przesuw stopy na ziemi w upadku mniejszy niż dziś (0,65 m w chodzie), bez udo-w-dłoń i noga-w-nogę z notatki; testy `death-hands-model` i `death-legs-model` zielone bez luzowania.
- Przejście z chodu, biegu i kucania bez skoku bioder przy 30 i 60 kl./s. Przejście w leżenie, ragdoll, noszenie ciała i zapis działają jak dziś (ścieżka gry to `CharacterDeaths.keep` i `fall`, nie sam klip).
- Dłonie i łokcie leżącego nie gorzej niż dziś; zgody użytkownika na zmianę rąk leżących dotyczą tylko już wprowadzonych przypadków (G-2257 i G-2251 zostają).
- Ton gry bez zmian: bez krwi i dodatkowych skutków.

## Dane i licencja
Jak w S/brief-0145-5a.md: nowy `*.generated.ts` (wpis NOT_BAKED), manifest `tools/animations`; istniejących tablic nie licz od nowa; FBX, klatki i X Bot nie wchodzą do repo, na GitHub, do PR ani do kopii.

## Film
Kolumny dziś | nowe, kamera zwykła z boku i z 3/4: cztery kierunki stojąc, dwa w chodzie, jeden w kucki; Kaito albo ganger i jedna kobieta z obsady. Tempo gry, trudne miejsca zwolnione 4 razy.

## Kolizje i maszyna
Porcja 5a (kucanie, `clips/crouch-clips`, `body-pose`) i E14j (ręce, kabury) czekają na decyzje użytkownika: zaczynaj od main, nie od ich gałęzi, i omijaj te pliki poza wejściem w upadek z kucania. Jedna przeglądarka naraz, VITEST_MAX_WORKERS=1, sprzątaj po sobie.

## Uzupełnienie 02.01 ~10:15 (nowy klip od użytkownika)
Na Dysku doszedł `Crouch Death` (bez broni; kopia `/root/mixamo/crouch/Crouch Death.fbx`): 2,37 s, biodra 0,50 → 0,17 m, niesie 1,03 m, postać pada do tyłu (sprawdź na klatkach). Porównaj go z `death crouching headshot front` (0,97 m) dla śmierci z kucania i weź ten, który lepiej pasuje do kierunku trafienia; oba mogą zostać, każdy na swój kierunek. Dotyczy najbliższej rundy, nie przerywaj rozpoczętej pracy.
