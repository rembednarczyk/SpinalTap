# ADR-0145 etap 5a: kucanie w ośmiu kierunkach i obrót z krokami (G-2361)
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). ADR: docs/adr/0145-*.md, wiersz 5a i akapit „Etapy 5a–5c”. Klipy: docs/animacje-mixamo.md (wiersze „obrót w kucki” i „chód w kucki na boki i do tyłu”), `/root/mixamo/Pro Rifle Pack`.

## Decyzja użytkownika (01.01)
„Tak, dopisz podmianę ruchów z tabeli do kolejki”. Ruch wchodzi do gry dopiero, gdy użytkownik przyjmie film, więc ta porcja kończy się na filmie.

## Stan
Seki idzie w kucki 1,75 m/s. Na boki gra skradanie nagrane przy 1,1 m/s, w lewo do tyłu odbicie lustrzane, prosto do tyłu nic. Obracając się w miejscu w kucki, postać kręci się bez kroków.

## Zakres
1. Nogi w kucki z ośmiu klipów `walk crouching …` (tempo 2,05 m/s, biodra 0,70–0,74 m), mieszanych według kierunku ruchu względem ciała, rytm z przebytej drogi (jak dziś w `walk-clips`).
2. Obrót w miejscu w kucki: `crouching turn 90 left/right` przewijany kątem obrotu, a nie czasem. Mały ruch myszy (do ok. 25 stopni) bez kroku, potem krok.
3. Przejścia: kucanie i wstawanie, bezruch na kolanie, skradanie, celowanie w kucki, osłona (ADR-0129), unik i lądowanie w kucki działają jak dziś; zmiana kierunku w pół kroku nie szarpie.
4. Ręce i tułów: bez zmian. Klipy są z karabinem, więc górę ciała odrzucamy.
5. Dla Seki i dla NPC, którzy kucają. Symulacja, wysokość oczu i kuca, prędkości i złote ślady bez zmian.

## Przyjęcie
- Stopa na ziemi nie przesuwa się więcej niż dziś w tym samym kierunku (pokaż tabelę dziś | nowe, 8 kierunków, 1,1 i 1,75 m/s); stopa nie wchodzi w ziemię.
- Przy 60 kl./s biodra, kolana i stopy nie skaczą przy zmianie kierunku, także w połowie mieszania (sondy co kilka klatek, 30 i 60 kl./s).
- Wejście w kucki i wyjście mają dzisiejszy czas. Nogawki, kolana i kabury nie przebijają się bardziej niż dziś.
- Koszt kroku animacji na postać podany w µs.

## Dane i licencja
Nowe klipy osobnym plikiem `*.generated.ts` (wpis NOT_BAKED w tools/map-przelicz/test/tables.test.ts) i w manifeście `tools/animations`; kopia /root/mixamo jest niepełna, istniejących tablic nie licz od nowa. FBX, klatki i X Bot nie wchodzą do repo, na GitHub, do PR ani do kopii zapasowej.

## Film
Kolumny dziś | nowe, te same ujęcia: z boku i z 3/4, kamera zwykła, na wysokości klatki albo wyżej. Osiem kierunków po kolei w jednym ujęciu, zmiana kierunku w pół kroku, obrót o 90 i 180 stopni w miejscu, kucnięcie i wstanie, celowanie w kucki, jeden strażnik. Raz w tempie gry, trudne miejsca zwolnione 4 razy. Seki w swoim stroju roboczym.

## Kolizje i maszyna
E14j (`clips` rąk, `stowage`, `carry-fit`) czeka na decyzję, C4 zmienia `npr/*`. Omijaj te pliki. Jedna przeglądarka naraz, testy po jednym procesie, dysku ok. 4 GB: sprzątaj po sobie własne katalogi.

## Domknięcie (02.01, użytkownik po filmie film3: „Zgoda”, wejście po trzech poprawkach, kontroli i testach)
Stan: gałąź feat/adr0145-5a-kucanie, 076eb8f4a, film S/pm/kucanie/film3.mp4. Wygląd ruchu jest przyjęty, nie zmieniaj go poza punktami 1-3.
1. Krok w bok: po dotknięciu ziemi but jedzie najwyżej 6 cm; licznik poślizgu na metr najwyżej dzisiejszy (w lewo 13,5 i 13,8, w prawo 9,6 i 9,5 przy 1,75 i 1,1 m/s).
2. Obrót w miejscu: tylny but co najmniej 1 cm nad ziemią, gdy jedzie szybciej niż 2 cm na klatkę, szczyt 6-7 cm, przy ziemi najwyżej 12 cm drogi na 90 stopni; ostatni krok kończy się najpóźniej 0,05 s po zatrzymaniu.
3. Nagłe zatrzymanie z chodu: zmiana prędkości kolana najwyżej 5 cm na klatkę przy 60 kl./s, na tych samych 48 zatrzymaniach.
Gdy któryś punkt psuje pozostałe liczby albo wymaga przebudowy, zostaw najlepszy wynik i podaj liczbę. Przy okazji, tylko jeśli tanie: lewa stopa w prawo do przodu 5 cm nad ziemią zamiast 3, but w ziemi przy starcie z klęku do 0,2 cm.

Potem domknięcie:
- wlej origin/main (jest #2271 cieniowanie, #2272, #2274 ciało Seki);
- testy: osiem kierunków i dwa tempa (poślizg, wysokość stopy, skok stawu), obrót 20, 90 i 180, zmiana kierunku w pół kroku, zatrzymania, 30 i 60 kl./s; przejścia, których obraz nie sprawdzał: osłona, unik i lądowanie w kucki, celowanie, obie kamery, upadek i śmierć z kucania; dzieci i przechodnie bez zmian; limity czasu testów z S/brief-rules.md;
- złote ślady i hash symulacji bez zmian;
- koszt na postać w µs, także przy pięciu kucających;
- `cut-blow.ts` ma równo 500 linii: nie dokładaj, w razie potrzeby wydziel;
- manifest `tools/animations`, NOT_BAKED, `docs/animacje-mixamo.md`, ADR-0145 wiersz 5a i co robi kod, changelog (gracz zobaczy), mutacje `docs/mutacje/adr0145-5a.json`, opis PR `S/pr-0145-5a.md` (Naprawia: G-2361);
- sprawdź, że w diffie nie ma FBX, klatek ani X Bota.

## Runda 2 (02.01 11:20, CI na ed3ea2cfa)
- `packages/engine/test/fists-stance.test.ts`, „fists/pistol: crouching, getting up and walking crouched put no foot under the ground”, pada (powtarza się lokalnie): ruszając z kucek przy 1,2 m/s niższa stopa wisi nad ziemią 2,1 cm (pięści, 0,12 s) i 3,1 cm (pistolet, 0,08 s), granica testu 2,0 cm. Na main przechodzi. Testu i granicy nie zmieniaj: napraw przejście z klęku w chód tak, żeby w każdej klatce jedna stopa stała na ziemi (do 2 cm), także przy 1,75 m/s i w ośmiu kierunkach, przy 30 i 60 kl./s, i dopisz to do swoich testów.
- Przed oddaniem puść wszystkie testy `packages/engine/test` dotykające postawy i chodu (`fists-stance`, `stance-*`, `leg-clips`, `crouch-*`, `planted*`, `roll-*`, `landing*`), nie tylko te wybrane przez select.
- Opis w rundzie 2: usuń zdanie „Nie sprawdzono obrazu po poprawkach”, kontrola obejrzała film z HEAD i przyjęła wygląd poza przeskokiem. `pnpm -s depcheck` ma być zielony przed oddaniem.

## Runda 3 (02.01 14:30, kontrola 2 na dda9c0a7b: NIE PRZYJĘTE, jeden błąd)
Sondy i obraz kontroli: S/v5a-sondy (zz-v5b.test.ts, zz-v5d.test.ts, v5a-s12.png: góra main, dół nowe).
1. Kucnięcie i wstanie w trakcie kroku, najmocniej w lewo (260-280 stopni), szarpie nogami: kolano do 12,2 cm na klatkę przy 60 kl./s (main 6,2 i 7,1), biodra do 10,6 (main 4,9), strażnik 12,7 (main 7,2); w prawo 8,6 i 9,9. Cel: kolano i biodra w ośmiu kierunkach, przy prędkościach 0,9-3,5 m/s, w 24 chwilach kroku, przy 30 i 60 kl./s najwyżej 1,1 raza tyle co na main w tej samej próbie. Podejrzenie (sprawdź, zanim poprawisz): `legWeights` miesza w jednej fazie klipy chodu i kucania przesunięte względem siebie o 0,07-0,1 pętli. Naturalne rozwiązanie: stałe przesunięcie fazy klipu kucania policzone tak, żeby stopy szły zgodnie z klipem chodu w tym kierunku (foot phase matching), a nie dłuższe wygaszanie. Przyjęte liczby z filmu 3 i rund 1-2 (poślizg, obrót, zatrzymanie) nie mogą się pogorszyć.
2. Test, którego brakowało: osiem kierunków, 3,5→1,75 m/s z kuc 0→1 w 0,22 s i z powrotem, kilka chwil kroku, 30 i 60 kl./s.
3. Dwie mutacje kontroli przeżywają: `rig.stagger <= 0` w `kneelsNow` (cut-blow.ts) i `stillTarget(rig, 0) > 0.99` (body-pose.ts). Dopisz test albo usuń zbędny warunek.
4. Jeśli wyjdzie z tej samej przyczyny: niższy but strażnika do 4,6 cm nad ziemią przy zmianie kierunku o 180 stopni w pół kroku, cios w chwili zatrzymania (biodra 8,4 cm, main 6,8). Nie buduj dla nich osobnych rozwiązań.
5. Na końcu osobny commit z origin/main, potem depcheck, `god-measures`, `god-objects` i testy postawy z „Runda 2”.
6. Film: pm/kucanie/film-koniec2.mp4: kucnięcie i wstanie w chodzie w lewo, w prawo, w przód i w tył, dziś | nowe, zwykłe tempo i 4 razy wolniej. Obejrzyj go i dopiero wtedy usuń z opisu PR zdanie o niesprawdzonym obrazie.

## Runda 5 (po kontroli 2 rundy 4, HEAD c9dda8088) – zgoda użytkownika 02.01 ~19:35: „Tak, zrób piątą rundę nóg w kuckach”; po PRZYJĘTE i zielonym CI wchodzi do gry bez pytania
Pełne uwagi: wynik wf_518e53ef-8ad; sondy `$S/v5g/sondy` (zz-v5k: błąd 1, zz-v5l: błąd 2).
1. Kucnięcie w biegu klęka, choć postać nie staje, gdy obraz nie idzie równo 60 kl./s (`cut-blow.ts:382`). Przyczyna: `Transform.speed` to surowa prędkość kroku symulacji, a `dt` to czas klatki. Naprawa u źródła (prędkość gładka między krokami symulacji jak `crouch`), bez podnoszenia progu. Test: symulacja 60 Hz, obraz 50, 90, 120, 144 kl./s, Seki i strażnik; prawdziwe zatrzymanie nadal klęka.
2. Ruszenie 0,1-0,5 s po kucnięciu zrzuca biodra o 25-30 cm w 3-6 klatek (`crouch-tread.ts:89`, `treadCrouched`). Cel: biodra do 3 cm, kolano do 7 cm na klatkę. To samo przy wstawaniu i ruszeniu po 0,15 s.
3. Testy dla pięciu przeżywających mutacji albo powód.
4. Przed kodem zmień sondy na testy w rytmie gry (symulacja i obraz osobno), bo testy z prędkością gładzoną do klatki tych błędów nie widzą.
5. Zacznij od wlania origin/main (gałąź jest z nim w konflikcie, CI na ed3ea2cfa stare). Wąska runda: nic poza punktami 1-4, przyjęty wygląd kroku z film3.mp4 bez zmian, poślizg, obrót i zatrzymanie z rund 1-4 nie gorsze.
6. Kolizja: `Transform.speed` czytają też inne animacje; zmiana u źródła nie może ruszyć póz postaci, która nie kuca (kontrola sprawdzała 14 400 klatek z różnicą 0). Jeśli rusza, gładź prędkość tylko na potrzeby kucania.
7. Film krótki film5a.mp4: kucnięcie w biegu przy 90 i 50 kl./s oraz ruszenie 0,15 i 0,3 s po kucnięciu, kolumny main | runda 4 | runda 5.
