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

## Runda 4 (zgoda użytkownika 02.01 ~14:50)
Dosłownie: „Tak - przy okazji spraw, aby postacie jakby "nie ślizgały się w miejscu" jak ktoś się przewraca to leci do przodu, a nie pod siebie. Dotyczy zapewne wszystkich animacji - niech każdy dostaje tyle miejsca ile potrzebuje”. Nowa zasada: docs/adr/0148-ruch-postaci-ma-swoje-miejsce.md (jest na main od 235846329; wlej main na początku rundy).
0. NAJWAŻNIEJSZE: pełna droga bioder z klipu. Zdejmij `DEATH_CARRY`, `CARRIES`, `slips` i cały mechanizm skracania (`slipAt`, `overAt`, `carryOf`): postać leci tam, dokąd niesie klip (0,9-1,1 m), a stopa na ziemi sunie najwyżej 3 cm ponad sam klip. W tej rundzie tylko obraz: biodra mogą leżeć do 1,1 m od bytu. Przesunięcie bytu w symulacji, zderzenia, łup i podnoszenie to osobny etap R1 po przyjęciu filmu, nie rób go teraz. Testy, które pilnują 0,5 i 0,6 m, zostaw padające i wymień w raporcie. Punkty 1-5 zrób dopiero po tym: część z nich (stopa, płynność) może zniknąć sama.
   Film: w każdym ujęciu siatka co 0,5 m i znak miejsca startu na ziemi, żeby było widać drogę; dziś | runda 3 | runda 4.
Gałąź 3d2d79121, film3, ocena 3: kierunek 9, ruch 5, stopy 5, ułożenie 7, ubranie 5. Ujęcia na stojąco są dobre, nie ruszaj ich poza punktem 4. Pomiary i kadry oceniającego: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-upadki3/ (J.json, kol.py, sl.py).
1. Kucki, trafienie z boku (głowa i tułów, lewo i prawo): biodra schodzą najkrócej w 0,45 s i do 2,5 m/s (dziś 0,23 s), głowa do 15 cm na klatkę przy 30 kl./s (33), stopa po ziemi do 0,15 m (0,90), dalsze przeniesienie krokiem uniesionym o 6 cm. Ujęcie z boku w kucki w filmie.
2. Kolano nigdy w złą stronę: wygięcie wsteczne najwyżej 1 cm i skok kolana do 10 cm na klatkę, dla kucek z przodu, w głowę i od tyłu oraz chodu w co najmniej 8 fazach kroku, obie nogi, Kaito, Mori, ganger, Hana (dziś do 12 cm i 31-40 cm).
3. Płaszcz Hany na leżącej: materiał najwyżej 4 cm nad ciałem, brzeg najwyżej 5 cm nad ziemią albo nogą (dziś kopuła nad biodrami).
4. Głowa od tyłu: stopa pod klękającym sunie do 0,15 m (dziś 0,34-0,43). Podskok nogi po upadku na twarz do ok. 0,35 m (dziś 0,60).
5. Mori na boku: dłoń najwyżej 3 cm w ziemi (dziś 6-7).
6. Śmierć w trakcie ciosu: kolano do 15 cm na klatkę (dziś 22, test death-from-here pada). Pozostałe padające testy (death-from-here 1, death-hands-model, cast-moves) rozstrzygnij: stara wartość z powodem albo błąd.

## Runda 5 (zgoda użytkownika 02.01 ~18:40: „Akceptuję kierunek i długość upadków + wąska runda”)
Kierunek, długość i ułożenie z filmu 4 są PRZYJĘTE: nie zmieniać drogi bioder (±3 cm) ani klipów. Tylko te punkty, każdy z liczbą przed i po:
1. Płaszcz Hany na boku i na twarzy: brzeg i róg poły najwyżej 5 cm nad udem albo ziemią i najwyżej 8 cm obok ciała 0,5 s po upadku, mierzone na wierzchołkach brzegu (nie średnia tkaniny).
2. Trafienie z boku w kucki: dłoń zostaje na brzuchu albo mija udo o co najmniej 3 cm, najwyżej 10 cm na klatkę (30 kl./s).
3. Obrót stopy: najwyżej 20° na klatkę, stopa stojąca najwyżej 30° w całym przejściu; 8 faz kroku × kierunki × Kaito, Mori, Hana, ganger, także kucki.
4. Śmierć w ciosie: kostka skacze o 27 cm w 1/60 s na prostym rigu (test death-from-here „nothing jumps”), na modelach stopa do 16 cm w 1/30 s. Najpierw test, potem poprawka; cel 10 cm.
5. Kolana w kucki do 12 cm na klatkę, o ile nie psuje punktów 1-4. Podskok nogi, drżenie przy klęczeniu i fartuch Mori: bez zmian, drobne.
Film5 i ark5 tylko ze zmienionych ujęć, kolumny: dziś | runda 4 | runda 5. Po obrazie dopiero testy: 17 padających opisać po jednym (stara granica czy błąd), granic 0,5/0,6 m nie podnosić tutaj, bo zmienia je R1 (ADR-0148) w tym samym PR.
