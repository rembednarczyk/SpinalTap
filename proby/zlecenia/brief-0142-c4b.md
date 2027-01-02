# ADR-0142 C4, runda 2: kontur i koszt nowego cieniowania w budżecie
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). Gałąź feat/adr0142-c4-wlaczenie, HEAD 7b1e9432d, czysta. Pierwszy brief: S/brief-0142-c4.md, opis PR: S/pr-0142-c4.md, skrypty i pomiary rundy 1: S/c4, S/pm/c4. Obraz przyjął użytkownik („Tak, cieniowanie odpowiada”): wyglądu z bliska nie zmieniaj.

## 1. Wywołania rysowania (blokuje)
`rynek-modele` (e2e/models.spec.ts:183): 428 przy limicie 378, na main mieści się. Limitu, sceny ani testu nie zmieniaj. Podejrzenie: `outlineModelMeshes(..., SHEET_OUTLINE_WIDTH)` (model-library.ts:273) rysuje drugi raz każdą siatkę każdej postaci, także dalekich. Kontur ma 3 mm, czyli przy 720 liniach 0,75 piksela z 3 m, 0,28 z 8 m i 0,15 z 15 m.
- Najpierw zmierz, które cele i siatki dają różnicę 50 wywołań.
- Kontur gaśnie z odległością (szerokość płynnie do zera, potem `renderOutline` wyłączone), próg od wysokości obrazu i kąta kamery, jak `glassWidth`. Liczony dla postaci, nie dla siatki, bez alokacji w klatce. Celownik i zbliżenia kamery liczą się do progu. Wyjątek: płaszcz (`COAT_OUTLINE_WIDTH`) ma kontur zawsze, jak na main, chyba że pomiar pokaże, że i jemu z daleka nic nie daje.
- Cel: co najwyżej tyle wywołań co na main w tej scenie i w tłumie, najlepiej z zapasem.

## 2. Koszt klatki
Zmierzone main → C4: low słońce +15 %, tłum +7 %, klinika +24 %; high tłum +3 %, klinika +14 %. Zmierz ponownie po punkcie 1 (te same skrypty, kolejność na przemian, co najmniej 3 biegi, rozrzut). Rozbij resztę: kontur, shader, cień grzywki, programy. Cel: low najwyżej +8 % w każdym ujęciu. Na low wolno uprościć to, czego na ekranie telefonu nie widać (pokaż parę obrazów w rozdzielczości telefonu, postać z 3 i 10 m), na high obraz bez zmian. Gdy cel nieosiągalny bez zmiany wyglądu, podaj liczby i listę „co ile kosztuje”, bez zgadywania.

## 3. Zacięcie przy wczytaniu postaci
Przeliczenie pliku trwa 85–160 ms w Node jednym ciągiem (dawne do 20 ms). Zmierz w przeglądarce najdłuższą klatkę, gdy postać dochodzi w trakcie gry (nowy mieszkaniec, zmiana kafla). Jeżeli wychodzi ponad 33 ms dłużej niż na main, podziel pracę na kawałki do ok. 4 ms na klatkę albo policz mapy wcześniej, przy wypieku modeli; wynik co do bajtu ten sam, a postać pokazuje się dopiero gotowa.

## 4. Drobne
- Strzelec z W-3 stracił pomarańczowe plamy na spodniach. Ustal, czy to była skóra przebijająca przez materiał (wtedy dobrze, że zniknęła, napisz to), czy rozdarcia narysowane w teksturze (wtedy błąd).
- Czerwony neon na skórze: jedno zdjęcie bieżącego wyglądu, sprawdź, czy twarz nie robi się płaską czerwoną plamą.
- Zaktualizuj opis PR i zdanie o koszcie w ADR-0142.

## Dowód i przyjęcie
Test bez przeglądarki: postać z 2 m ma kontur, z 20 m nie, powrót go włącza, zbliżenie celownika też; test pada bez zmiany. Lokalnie jeden spec: `bash tools/e2e.sh --out S/c4/e2e-r2 e2e/models.spec.ts -g "rynek" --trace off`, zielony razem z migawkami; migawki mogą się zmienić tylko na dalekich postaciach. Mutacje nowych linii w `docs/mutacje` tej gałęzi (`--auto-linie`). Film przejścia postaci z 3 do 15 m i z powrotem: kontur nie może mignąć.

## Maszyna
Jedna przeglądarka naraz, dysku ok. 4 GB: usuń własne stare `dist` i zdjęcia rundy 1, których nie cytuje opis PR. Równolegle działa E14j (ręce i kabury), nie dotykaj jego plików.

## CI na 6df5bd7f3 (czerwone, obowiązkowe dla autora w następnej rundzie; weryfikator: to znane, oceń przyczynę, nie powtarzaj biegów)
1. **`tools/character-preview/test/figure.test.ts`, 4 testy:** raport z ganger.vrm widzi „M00_000_00_FaceMouth_00_FACE: normalne przeciwne do ścian na 46% trójkątów”. Domyślne cieniowanie daje wnętrzu ust normalne z jaja głowy (`roundSteps`, lista `mouth`). Raport ma łapać błędy pliku, więc niech czyta normalne z pliku, a nie podmienione przez cieniowanie; limitu 10 % i listy oczekiwanych błędów nie zmieniaj i nie wyłączaj ust z kontroli. Sprawdź przy okazji inne narzędzia, które czytają model przez `ModelLibrary` (`podglad:postac`, testy z `figureShape`).
2. **`e2e/npr-perf.spec.ts:105` (Rynek) i `:112` (Podzamcze), `models=off`:** sonda mokrej nawierzchni rysuje się raz jeszcze po `citySettled()` (Expected 8, Received 9; potem 10 i 11), czyli sześć ścianek wpada w mierzoną klatkę. Main jest zielony na 5bc0ee4db i 0790e428d. Dwa różne miejsca, po jednym razie, więc ustal, czy robi to ta zmiana (podejrzane: `FrameWork` i `build.slice / 2` w `characters.update`, kolejność `invalidate()` i `citySettled`, dłuższe kompilowanie programów), czy rzadki wyścig z main. Dowód: ten spec trzy razy na gałęzi, raz na main. Gdy winna gałąź, napraw w silniku, nie w teście. Gdy to wyścig, pokaż warunek, w którym wychodzi na main.
Po poprawkach uruchom też `tools/character-preview/test` w całości.
