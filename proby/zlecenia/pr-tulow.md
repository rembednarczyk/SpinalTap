Naprawia: G-2110

W chodzie i biegu z klipu idą teraz także tułów i ręce, nie tylko nogi: barki skręcają się wobec bioder, w biegu postać się pochyla, a łokcie są zgięte jak w klipie. Dłoń nie jest już odsuwana od ubrania. Twarde jest ciało, a materiał ugina się pod ręką. Dotyczy całej obsady i przechodniów. Decyzja użytkownika: „Tułów: scalamy po małej poprawce spódnic”.

## Co się zmienia
- **Tułów i ręce z klipu** (`clips/upper-clips.ts`, `spine-bend.ts`, `upper-fit.ts`): zdrowa postać z wolnymi rękami, w przód i w bok (także z telefonem i papierosem w chodzie). Celowanie, broń w dłoni, niesienie, osłona, czynności na miejscu, postój, kucanie, chód prosto w tył i ranni od `hurt` 0,5 zostają jak były. Pomiędzy przejście jest płynne: lekko ranny (`hurt` 0,3) ma 35% udziału klipu (kości do 19 cm od main), a chód w tył po skosie 50% (do 38 cm). ADR-0090 pkt 4 zmieniony na podstawie decyzji użytkownika z 27.12.
- **Ubranie ustępuje** (`npr/cloth-dent.ts`, `cloth-room.ts`): zapas materiału jest mierzony raz na plik i zapisany w wagach skóry. Działa na `medium` i `high` do 16 m od kamery, na `low` nie działa.
- **Skóra i pas pod ubraniem** (`skin-under.ts`, `cloth-under.ts`) oraz krótka spódnica z pliku pod długą (`skirt-under.ts`) nie są rysowane tam, gdzie ich nie widać.
- **Kurtka z szafy** (`jacket-techwear`: Hebi i gracz; `garment-assets.ts`, `wearOver` w `upper-fit.ts`) też ustępuje. Ręce trzymają w niej odstęp większy o grubość jej rękawa: u Seki o 4 stopnie w chodzie i 13 w biegu, u gangstera o 3 i 5. Na main odstęp w kurtce był większy.
- `?ubranie=sztywne` w adresie wyłącza samo uginanie, do pomiaru na telefonie i komputerze.

## Pomiary rąk
Dłoń wobec skóry: Seki, 35 postaci z `cast` oraz trzy pozostałe wpisy manifestu z własnym plikiem lub wyglądem (`ganger`, czyli wróg, `fixer`, `ripperdoc`). Każda klatka 1/60 s przez cały krok, w dwóch przesunięciach fazy. Przechodnie używają tych samych plików co obsada; z nich sprawdzona jest tylko `civilian.vrm`.
| dłoń w skórze, najgłębiej | Seki i `cast` (36) | `ganger` | `fixer` | `ripperdoc` |
|---|---|---|---|---|
| chód 1,4 m/s | 0 mm | 3,3 mm | 5,8 mm | 5,9 mm |
| chód 1,0-1,8 m/s | 0,1 mm (Genzo przy 1,0), reszta 0 | 3,3-4,4 mm | 5,0-5,8 mm | 4,7-5,9 mm |
| bieg 3,5 i sprint 5,5 m/s | 0 mm | 0 mm | 0 mm | 0 mm |

| najmniejszy odstęp dłoni od skóry | Seki i `cast` (36) | trójka |
|---|---|---|
| chód 1,4 m/s | od 0,1 mm (Genzo) do 29 mm (Ume) | 0 |
| bieg 3,5 m/s | od 13 mm (Ume) do 46 mm (Sachiko) | 9-20 mm |
| sprint 5,5 m/s | od 30 mm (Ume) do 79 mm (Goro) | 53-63 mm |

**Znana wada: `ganger`, `fixer` i `ripperdoc` w chodzie wkładają dłoń w skórę**, w 3-10 z 68 klatek kroku. Kontrola zmierzyła to samo u każdego z 12 sprawdzonych wrogów z męskim rigiem (Hebi z puli i Tessen); ci na `kaito.vrm` mają 4,9-5,5 mm. Przechodnie z tych samych plików mają 0. Wpis G-2179. Na main wróg ma w chodzie 0 mm i odstęp 1,9-9,8 mm. Przyczyna sprawdzona próbą: `fitUpper` działa, zanim postać dostanie chód swojej płci, a rig tej trójki jest męski już przy budowie. Ich ręce są więc dopasowane na klipie mężczyzn (odsunięcie w chodzie -2,9 do -3,4 stopnia), a reszty obsady na klipie kobiet (mężczyźni -1,7). Policzone na klipie kobiet dają u trójki 0 mm w ciele i 2,6-3,1 mm odstępu; Tetsu, Kaito i Genzo policzeni na klipie mężczyzn też wchodzą w skórę (4,2-5,7 mm). Miernik ubrania daje u trójki 0 mm, więc pod spodniami raczej tego nie widać; na obrazie tego nie sprawdzałem. Ruch jest przyjęty, więc poprawka pójdzie osobnym wpisem w rejestrze, a test pilnuje dzisiejszych wartości z dokładnością do 1 mm.

Droga na 1/60 s przy zmianie tempa (Seki i `cast`, sześć faz kroku):
| | main | ten PR |
|---|---|---|
| nadgarstek, najwięcej | 98 mm (Tomo) | 99 mm (Kiku), limit testu 150 |
| głowa, Seki | 28 mm | 28 mm |
| głowa, 21 mężczyzn | 44-64 mm | 55-75 mm |

**Warunek niespełniony: droga głowy u mężczyzn urosła.** Dotyczy 21 z 36 zmierzonych postaci, o 3 do 29 mm (Genzo 46 na 75, Goro 51 na 74), w pierwszej klatce nagłego zatrzymania z chodu albo biegu. To najgorszy przypadek: zależy od numeru postaci, z którego bierze się jej postój. Genzo, Goro i Kurosawa mają 69-76 mm przy numerach 1 i 9, a 23-27 mm przy 2, 4 i 6. U Seki, kobiet i dzieci bez wzrostu. Pomiar zatrzymuje postać w jednej klatce (3,5 m/s na 0), sześć faz kroku. Ruch był już przyjęty, więc go nie zmieniałem; granicę nowego testu (80 mm) ustawiłem według tego pomiaru.

Ubranie, które mimo ugięcia zostaje na drodze ręki (najgorsza klatka ze wszystkich pomiarów; całą obsadę mierzyłem w każdej klatce, Hanę, Sachiko, Kurosawę i Setsuko dodatkowo po 5 s w 30 i 60 klatkach na sekundę):
- Hana, rąbek szerokiej spódnicy: chód do 25 mm, bieg do 51 mm, sprint do 72 mm. To pojedyncze klatki: sprężyny wyrzucają rąbek przed dłoń. W sprincie ponad 45 mm było 6 z 270 klatek, a przy gęstszym czytaniu 3 ze 170. Test czyta 30 klatek na sekundę, tam jest do 65 mm.
- Sachiko w chodzie do 18 mm (6 punktów), Kurosawa w chodzie do 17 mm (5 punktów spodni), Setsuko do 11, Seki do 9, Kiku do 7, postacie z `civilian.vrm` do 8 mm (3 punkty).
- Pozostali mężczyźni, Ume i trójka z wady wyżej: 0. W biegu i sprincie poza Haną: 0.

**Kurtka Hebi** (siatka dłoni i przedramienia w siatce kurtki po ugięciu, chód / bieg / sprint; „dłoń” to także mankiet):
| | main | przed poprawką | ten PR |
|---|---|---|---|
| gangster, dłoń | 3 / 0 / 0 mm | 81 / 63 / 46 mm | 10-11 / 5-6 / do 1 mm |
| Seki, dłoń | 0 / 0 / 0 mm | 58 / 55 / 27 mm | 1-3 / 0 / 0 mm |
| przedramię, najwięcej | 4 mm | 49 mm | 0 mm |

Z bronią w ręku i w postoju kształt kurtki jest identyczny z main (3084 punkty, Seki i gangster, 4 ustawienia, różnica 0,00 mm). Zakresy w ostatniej kolumnie to dwa pomiary w innych fazach kroku.

## Koszt
Procesor: 46 postaci blisko kamery, bez rysowania, po trzy przebiegi na przemian (mediana klatki).
| | main | ten PR |
|---|---|---|
| stoją | 5,2-5,5 ms | 5,7-6,5 ms |
| chód 1,4 m/s | 5,1-5,6 ms | 4,9-5,5 ms |
| bieg 3,5 m/s | 5,0-5,4 ms | 4,9-5,2 ms |
| sprint 5,5 m/s | 4,9-5,2 ms | 4,9-5,0 ms |
| pierwsza postać z danego pliku | 70-86 ms (najdłużej 179) | 230-251 ms (najdłużej 358) |
| kolejna z tego samego pliku | 31-40 ms | 33-38 ms |
| dane siatek 46 postaci | 64,4 MB | 64,8 MB |

- W ruchu różnica mieści się w rozrzucie, więc nie obiecuję zysku. Stojące postacie kosztują ok. 0,5-1 ms więcej na 46.
- **Pierwsze wczytanie pliku jest dłuższe o ok. 160 ms**, jednorazowo, przy sześciu plikach obsady (pomiar zapasu i ukrywanie skóry). Powtórka po poprawce kurtki na obciążonej maszynie: 362-376 ms wobec 101-107 na main, dane siatek bez zmian. Zapamiętanie geometrii z pliku nie daje różnicy ponad rozrzut.
- Pierwsze założenie kurtki: Seki 455-460 ms (main 453-506), gangster 435-517 ms (main 346-354). Kolejne 12-67 ms (main 5-25).
- Karta graficzna: na prawdziwej karcie niezmierzone. W rysowaniu programowym (Seki w ruchu, 960×540, po dwa przebiegi, mediana klatki) z 1,6 m wyszło 2,41 i 2,78 s z uginaniem wobec 2,13 i 1,85 s bez, a z 5 m 2,72 i 2,38 s wobec 2,02 i 2,57 s. Z bliska oba przebiegi z uginaniem są wolniejsze. Tych liczb nie da się przenieść na kartę; do zmierzenia na sprzęcie z `?ubranie=sztywne`.

## Stary kod rąk
Zostaje prawie cały: siedem plików z tabeli ma 1394 linie wobec 1393 na main. Usunięta jest tylko `distanceFrom` z `body-now.ts` (z importem, 7 linii mniej), której nikt nie wołał także na main. Żaden test nie odszedł. Pokrycie liczone na postaciach z klipem pokazało, że reszta jest nadal potrzebna:
| plik | linii | kto korzysta |
|---|---|---|
| `arm-clear.ts` | 410 | postój, broń w dłoni, ranni, chód tyłem, kucanie, zajęte ręce, torba, przejścia do i z klipu |
| `arm-room.ts` | 341 | jak wyżej; `jogArm`: wolna ręka uzbrojonego i bieg tyłem; `limpArm`: ranni; `wearArmsOut`: ubrania z szafy |
| `arm-mesh.ts`, `arm-out.ts` | 83 | odczyt siatki dla obu dróg |
| `body-now.ts`, `body-room.ts`, `body-lay.ts` | 560 | obie drogi: `upper-fit.ts` pyta o to samo ciało |

Testy `arm-{flung,limp,jog,room,close,poses,load}` mierzą nadal stary kod. Klip ma własne na całej obsadzie: `arm-clip.test.ts` (dłoń w ciele w każdej klatce 1/60 s i w ubraniu, skok nadgarstka, droga głowy; od tej rundy także `ganger`, `fixer` i `ripperdoc`), `skin-through.test.ts` (skóra przez ubranie).

## G-2117
Znika częściowo. U zdrowych Hiny i Nao w biegu w przód ręce nie są już odsuwane od ubrania, a materiał pod nimi ustępuje. Bieg tyłem i ranna Hana idąca bokiem dalej używają starego kodu, więc ta część zostaje.

## Sprawdzenie
- Mutacje `docs/mutacje/tulow-z-klipow.json`: 241. Pełny przebieg 236 z 236 zgodnych z oczekiwaniem, w tym 8 opisanych jako równoważne, które mają przechodzić; pięć dopisanych w tej rundzie: 5 z 5 pada. 33 doszły z kurtką: ona sama i miejsca podłączenia, których testy nie pilnowały (uginanie w silniku i w materiale, rzędy rąk w `mBones` i w teksturze kości, długa spódnica, klipy kroków, ręce FPP).
- Migawki: `rynek-marsz` zmieniona i obejrzana (Seki w truchcie zgina łokcie, 2537 px, tylko jej postać). `rynek-twarz`, `rynek-brzeg-cienia` i `market-shopper-bag` bez zmian.
- Pozy kości po scaleniu z main są identyczne z przyjętą wersją u 45 z 49 postaci. Pozostałe cztery (Genzo, Sabu, Tomo, strażnik Gull) noszą czapki, które main zmienił w #2154, i mają o 1 do 3 węzłów więcej. Przypisuję różnicę temu; samych wspólnych kości nie porównywałem osobno. Trójkąty różnią się u tej czwórki i u jednego przechodnia z `civilian.vrm`.
- `pnpm gates`: typecheck, lint, depcheck, code-health, test:related, hashes:check i build zielone po scaleniu z main 46a459a08. Po nich doszły tylko testy, lista mutacji i ADR: typecheck, lint i code-health powtórzone, a `arm-clip`, `arm-load`, `upper-clips` i `upper-fit` dały 199 z 199 (najdłuższy przypadek 5,2 s przy limicie 20 s). Złote hashe bez zmian.
- Poprawka kurtki nie rusza reszty: pozycje kości i geometria 37 postaci bez kurtki (postój, chód, bieg, sprint, chód z bronią) identyczne z przyjętym stanem 806181d6a.
- Wszystkie `{arm,body,character,model,clip,cloth,skirt,skin,upper,garment}-*` w `packages/engine/test`: 827 z 827 (plików `pose-*` nie ma). To wynik sprzed ostatnich testów; zmienione potem pliki puszczone osobno (punkt wyżej).
- Pełne e2e puszcza dopiero CI; lokalnie poszły tylko cztery migawki wyżej, przed poprawką śmierci w biegu.

## Znalezione przy domknięciu i naprawione
- **Zabity w biegu padał ze skręconym tułowiem.** Klatka zostawała obrócona do końca upadku, a dłoń wchodziła w spodnie. Wykrył to test całej postaci z generatora (33 mm w klatce, na której stanął; próg 10). Teraz tułów i ręce klipu odchodzą w 0,25 s. Nie ma tego na filmie. Drugą zmianą ruchu po przyjęciu obrazu są ręce w kurtce z szafy; mają osobny film „dziś | po zmianie”.
- **Tkanina na ośmiu kościach** (fartuch Moriego z generatora, jeszcze nie w grze) dostawała złe wagi. Zostaje sztywna. Pliki obsady nie mają takich siatek.
- **Kurtka Hebi była sztywna i leżała inaczej niż na main** (do 41 mm także w postoju i z bronią), bo dopasowanie czytało ciało już przygotowane do uginania. Teraz czyta geometrię z pliku (`filed-mesh.ts`), a kurtka ma własny zapas.

## Zmienione testy z main
- `phone-hold.test.ts` i `model-release.test.ts`: ubranie postaci jest teraz mierzone przy wczytaniu pliku, więc oba przekroczyły czas w CI (10 s przygotowania i 20 s testu). Pierwszy wczytuje postacie po jednej, drugi ma telefon i komputer w osobnych przypadkach. Sprawdzenia i limity czasu bez zmian.
- `police-unit-golden.test.ts`: pościg pieszy (oba ziarna) grany w dwóch przypadkach, bo na wolnej maszynie CI przekroczył 20 s. Ślady bez zmian, w migawce zmieniły się tylko dwie nazwy (G-2183).
- CI: siedem części testów jednostkowych zamiast sześciu i odświeżone czasy plików. Tułów dodaje ok. 500 s czasu testów (12 700 na 13 200 s, na różnych maszynach), a część 1 została przerwana na limicie 20 minut. Limit bez zmian.
- `arm-load.test.ts` (G-2098): kurtka mierzona teraz na postaci z klipem, z ugięciem: dłoń poniżej 12 mm, przedramię poniżej 5,5 mm, Seki w każdej kurtce i kamizelce oraz gangster w `hebi_jacket`. Dotychczasowy pomiar z progiem 0,5 mm został bez zmian dla rąk bez klipu (chód tyłem, broń). Odkładana skrzynka ma nowy test na postaci z klipem (nadgarstek poniżej 150 mm na 1/60 s); stary próg zostaje dla rąk bez klipu.
- `whole-figure.test.ts`: wagi czytane bez zapisanego zapasu. Próg 500 punktów na ubranie jest teraz 400, bo ze spodni rysuje się 439 (reszta jest pod koszulą); w zamian test wymaga dokładnie wszystkich rysowanych punktów.
- `vest-plate-model.test.ts`: sprawdza całą skórę, także nierysowaną. Próg bez zmian.

## Znane
- **Telefon (`low`) i dalej niż 16 m od kamery nie mają ugięcia**, więc tam dłoń wchodzi w ubranie: w kurtce Hebi gangster do 57 mm w chodzie, 35 w biegu, 21 w sprincie, Seki do 28 w chodzie (na main 3 i 0). Przed poprawką było 81.
- Potrącony autem w biegu ma przez ok. 0,5 s skręconą klatkę (Sachiko 53 stopnie w pierwszej klatce, Seki 41), a ogłuszony w biegu przez chwilę dłoń w ubraniu (Seki do 34 mm, main 11). Potem jak na main (pomiar weryfikatora).
- `fitUpper` liczy odstęp rąk, zanim postać dostanie chód swojej płci (`rig.masculine`): stąd wada trójki w „Pomiary rąk”. Zmiana kolejności obróciłaby też ręce pozostałych mężczyzn (Kaito o 1,7 stopnia w chodzie i 2,9 w biegu, bliżej ciała), więc nie jest poprawką sama w sobie.
- Mankiet gangstera w chodzie wchodzi w połę kurtki do 11 mm.
- Noga przez długą spódnicę zostaje. Od tyłu w chodzie, biegu i sprincie jest jej u Ume, Kiku, Setsuko i Sachiko nie więcej niż dziś (np. Sachiko w chodzie 33 z 63 klatek do 1008 px, dziś 34 do 1016). Z boku w chodzie najgorsza klatka jest o 26 px większa u Ume (404, dziś 378) i u Setsuko (689, dziś 663); pojedynczych klatek nie powiększałem.
- Po zniknięciu krótkiej spódnicy udo widoczne z przodu i z boku kończy się równą, poziomą krawędzią na długiej spódnicy (wszystkie cztery postacie).
- Z boku przerywana ciemna kreska na brzegu góry (Ume, Kiku, Setsuko) i ciemna plamka góry pod kamizelką na biodrze Sachiko (do 112 px w chodzie). Dziś też tam są (do 115 px), częściowo na tle czarnej krótkiej spódnicy.
- Dalsza dłoń bywa schowana za spódnicą (Sachiko i Kiku w chodzie z boku).
- Róg rąbka Hany, bark Kurosawy, plecaki dzieci (G-2149), granica światła na przedramieniu, pasek skóry siedzącej Kurosawy: poza tą poprawką, bez zmian.
- Plecak dzieci nie ma światła na brzegach, więc przy próbnym `?look=postacie` (#2156, domyślnie wyłączone) nie dostaje też światła neonów.

## Nieobjęte testem
Mutacje w tych miejscach nie padają w testach klipu (`upper-*`, `arm-clip`), a własnego testu nie dopisałem:
- waga udziału klipu przy odsuwaniu dłoni od ciała, gdy postać wchodzi w klip albo z niego wychodzi (`keepOffBody` w `upper-fit.ts`),
- przeniesienie wag z zapasem na krawędzi cięcia fartucha i kamizelki (`model-apron.ts`),
- faza kroku i prawe przedramię w klipie: pilnują ich tylko cudze testy (`arm-room`, `forearm-rings`),
- `clearArm`: mutacja nierozstrzygnięta, szła tylko razem z innymi.

Warunek `hasBag` w `arms-free.ts` wygląda na zbędny: bez niego udział klipu przy torbie i tak wynosi 0. Został bez zmian. Pozostałe wskazane miejsca mają już testy: jeden plecak, wyzerowanie wgniecenia po zatrzymaniu, kości pleców po wyprostowaniu.

Schemat zapisu, kontrakty i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
