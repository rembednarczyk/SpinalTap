# Plecak, wersja 2: worek z klapą z plecionki (decyzja użytkownika 28.12, G-2149)

Użytkownik przysłał zdjęcie skórzanego plecaka: „Styl plecaka dla inspiracji (kształt i wzory)”. Zdjęcie zostaje w rozmowie: nie trafia do repo, narzędzi ani usług, a Ty pracujesz z opisu poniżej. To inspiracja, więc nie odtwarzamy wyrobu jeden do jednego, nie ma znaku ani nazwy producenta.

## Wejście
Pierwsza wersja (oceniona 8/10 za dopasowanie, ma zbyt sportowy kształt): P1=S/gen22/katalog/partia1, kod P1/mods/{plecak,osprzet,ubierz,arkusze_b,zapis,atlas}.py, pomiary P1/mods/pomiar, opis P1/raport.md (część B), arkusze 10-13, film. Dopasowanie do pleców, wagi do kości, przebieg szelek, wersje na odległość i pomiary bierzesz stamtąd. Zmieniasz bryłę i rysunek. Pracujesz w K=S/gen22/katalog/plecak-2 (skopiuj potrzebny kod; P1 tylko do odczytu). Repo do odczytu i podglądu: /home/user/SpinalTap/.claude/worktrees/narzedzie. Bez commitów i pusha.

## Kształt
- **Worek:** miękki, szerszy u dołu niż u góry (góra ok. 75-80 % szerokości dołu), pełne, zaokrąglone dno z lamówką. Pod klapą materiał zebrany sznurkiem: 5-7 wyraźnych fałd rozchodzących się w dół, zrobionych bryłą, nie samym rysunkiem.
- **Klapa:** szeroka na całą górę, dolna krawędź to jeden łagodny łuk (półkole spłaszczone), sięga do ok. 40-45 % wysokości plecaka, wystaje 1-2 cm poza worek po bokach i ma grubość. Wokół gruba lamówka (wałek ok. 8-10 mm) w jaśniejszym tonie z rysunkiem szwu.
- **Pasek klapy:** jeden na środku, szeroki, z naszytym u góry prostokątem z przeszyciem w X, metalową sprzączką z postarzanego mosiądzu lub stali, szlufką i zaokrąglonym końcem z dziurką, zwisającym poniżej klapy.
- **Dwie kieszenie** z przodu na dole, obok siebie, z przerwą na środku (razem ok. 90 % szerokości dna), wypukłe, każda z własną zaokrągloną klapką w plecionkę, lamówką i takim samym paskiem ze sprzączką, w mniejszej skali.
- **Sznurek:** dwa końce wychodzą spod klapy po obu stronach środkowego paska i kończą się węzłem lub skórzaną końcówką, mniej więcej na wysokości góry kieszeni.
- **Uchwyt:** jedna pętla z szerokiego paska na środku góry. **Szelki** jak w wersji 1, w materiale pasków.

## Wzór
- **Plecionka** na klapie i klapkach kieszeni: ukośna (paski pod ok. 45 stopni), naprzemienna, ciemne szczeliny między paskami, 2-3 tony. Skala: pasek 12-16 mm u dorosłego, tak żeby z 3 m wzór był czytelny, a z 10 m przechodził w spokojny ton bez migotania i mory. Rysunek w teksturze (gra czyta tylko kolor podstawowy), z mipmapami i miękkim ujednoliceniem na dalszych wersjach. Bryłą robisz najwyżej lekką falę krawędzi.
- Reszta: gładka skóra z delikatnym przetarciem na krawędziach i cieniem w fałdach, szwy kreską przerywaną. Styl rysunkowy gry: czyste plamy i wyraźne krawędzie, bez fotograficznego ziarna.
- **Kolory:** użytkownik wskazał kształt i wzory, więc kolory z dzisiejszej puli `BAGS` zostają. Dodaj piąty wiersz palety dla Nao (#2a2f3a) i szósty, propozycję „koniak” (ciepły brąz skóry). Klapa i lamówka muszą się odróżniać tonem w każdym kolorze.

## Poprawki z oceny wersji 1, do zrobienia przy okazji
Końce włosów Hiny nie przechodzą przez klapę (góra niżej o 3-4 cm lub cofnięty łuk); dolny róg nie wchodzi w ubranie w pasie (dziś do 7,6 mm); szelka nie załamuje się przy biodrze i nie odstaje 5 mm od klatki; linia klapy bez kropek; klin światła przy lędźwiach w biegu jak najmniejszy. Ręka w plecaku nie gorzej niż w wersji 1.

## Dla kogo
Dzieci (Hina, Nao, dzieci z puli: ten sam plik civilian.vrm w skali 0,74-0,76) i dorośli z puli (civilian, mori, ganger, kaito). Dziecko dostaje zwykły noszony przedmiot, żadnych zmian ciała ani ubrania. Kadry pokazują plecak: cała postać albo góra ciała od tyłu i z boku, zwykłe pozy.

## Budżet
L0 do 2600 trójkątów (wersja 1: 1370), L1 do 900, L2 do 220, L3 do 50; zmiany wersji bez skoku konturu ponad 1 piksel. Jedna tekstura kolorów i plecionki do 512 x 512 na wszystkie kolory. Gdy szczegół się nie mieści, sprzączki i sznurek upraszczaj pierwsze, fałdy i klapa zostają.

## Co oddajesz
- K/arkusze/1-plecak.png: od tyłu, skosem, z boku i z góry-skosem na Hinie i dorosłej osobie, obok wersja 1.
- K/arkusze/2-kolory.png: sześć kolorów. K/arkusze/3-odleglosci.png: 1,5, 3, 10 i 28 m w rendererze gry, dzień i noc.
- K/filmy/plecak-2.mp4 do 20 s: Hina i dorosły, chód, bieg, stop, z tyłu i z boku, w silniku z worktree narzedzie; na końcu 3 s odjazdu kamery od 2 do 15 m, żeby ocenić migotanie plecionki.
- K/glb/ pliki L0-L3 na ciało i wariant, K/raport.md z tabelą pomiarów wersja 1 i 2 (szpary, szelki pod ubraniem, ręka, trójkąty, bajty), wadami i tym, czego nie sprawdzono.
Podpisy po polsku z prawdziwymi znakami, największy bok do 2000 px, najwyżej osiem pól na arkusz. Najpierw bryła i własne obejrzenie, pomiary potem. Ciężkie polecenia: /home/user/bin/seki-heavy timeout 900 ….

## Kolizje
Tułów z klipu (worktree tulow) wejdzie do main w trakcie: klatki ruchu ze skrętem tułowia są w P1/ruch/przechodnie-skret-tulowia.json, sprawdź na nich dopasowanie. Do gry plecak wchodzi osobnym PR-em po zgodzie użytkownika i po scaleniu tułowia (`model-accessories.ts`, `back-pack.ts`).
