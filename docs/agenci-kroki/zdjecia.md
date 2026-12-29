# Zdjęcia gry (`pnpm zdjecia`, decyzja użytkownika 26.12)
Zdjęcia z gry robią maszyny GitHuba, a nie ta: `tools/zdjecia`, `.github/workflows/zdjecia.yml`. Puszczaj w tle, bez kolejki `seki-heavy`, po commicie (liczy się commit, nie pliki na dysku). Gałęzi zmiany nie wypychasz.

```
pnpm zdjecia lista.json --ci --przed origin/main --out <scratchpad>/<zadanie>-zdj1
```
- Wynik: `po/<nazwa>.png`, `przed/<nazwa>.png`, tabela z czasem i odpowiedzią, czy para jest **co do piksela** ta sama, `zdjecia.json`. Każda para powstaje na jednej maszynie, więc porównanie jest uczciwe. Zdjęć z różnych przebiegów albo z tej maszyny nie porównuj piksel po pikselu.
- Deszcz, drony, ludzie i neony żyją od startu strony, więc para z nimi różni się także bez zmiany w kodzie. Do porównania piksel po pikselu daj `weather=clear&crowd=off&traffic=off&models=off`, a szum zmierz parą `--ref X --przed X`.
- Kody: 0 wszystkie zdjęcia są, 1 któregoś brakuje (tabela mówi którego i dlaczego), 2 zła lista.
- Domyślnie 8 maszyn, najwyżej 12: CI PR-ów też ich potrzebuje. Jeden przebieg naraz na zadanie.
- Zbudowana gra jest pamiętana dla commitu, więc drugie spojrzenie na ten sam commit nie buduje jej od nowa.

## Lista
```json
{
  "wspolne": { "parametry": "weather=rain&look=full,elewacje", "godzina": 22 },
  "kadry": { "okno": { "oko": { "x": 324.6, "y": 5.2, "z": -86 }, "cel": { "x": 322.3, "y": 6.2, "z": -84.1 }, "fov": 50 } },
  "zdjecia": [
    { "kadry": ["mega", "zdobienia", "prog", "dachy", "okno"] },
    { "nazwa": "dzien", "kadr": "mega", "godzina": 13, "parametry": "weather=clear&look=full,elewacje" },
    { "nazwa": "telefon", "kadr": "mega", "parametry": "weather=rain&look=full,elewacje&quality=low" },
    { "nazwa": "ruch", "kadr": "kurt50", "seria": { "klatki": 3, "krok": { "x": 0.03, "y": 0, "z": 0 } } }
  ],
  "skrypty": [{ "nazwa": "pomiar", "plik": "pomiar.mjs", "argumenty": [] }]
}
```
- `kadr` to nazwa albo kamera: `oko`, `cel`, `fov` (pion, stopnie; bez niego kąt gry), `przes` (przesunięcie obiektywu z wizji), `seki` (`x`, `z`, `yaw`; bez niego Seki stoi za kamerą, poza kadrem). Nazwane kadry, w tym cztery z wizji (`zdobienia`, `prog`, `dachy`, `mega`), są w `tools/zdjecia/src/kadry.json`; kadr, który przyda się innym, dopisz tam.
- Na GitHubie zdjęcia rozkładają się po równo na maszyny. Lokalnie te o tych samych parametrach, godzinie i rozmiarze dzielą jeden start gry (po 6), więc nie mieszaj ich bez potrzeby.
- GitHub przydziela różne procesory (pomiar 26.12): kadr 1280×720 trwa 22–40 s na nowszym i 60–120 s na starszym, start gry 50–115 s. Do prób bierz `"rozmiar": [640, 360]`, do oceny pełny. Skrypt pomiaru z limitem 20 minut zmieści około 8 kadrów.
- `rozmiar` domyślnie `[1280, 720]`. Do próbnych kadrów mniejszy jest szybszy.
- `seria` przesuwa oko i cel o `krok` na klatkę (migotanie w ruchu).

## Własny skrypt
Pomiar, którego lista nie obejmuje, idzie jako `skrypty`: jeden plik `.mjs`, bez importów z dysku tej maszyny. Dostaje w środowisku `DIST_PO`, `DIST_PRZED` (katalogi zbudowanej gry), `OUT` (tu zapisuje pliki) i `ZDJECIA_LIB`:
```js
const { openGame, shoot, cameraNamed, chromium } = await import(process.env.ZDJECIA_LIB);
const g = await openGame(process.env.DIST_PO, "look=full", 22, [1280, 720]);
const png = await shoot(g.page, cameraNamed("mega"));
await g.stop();
```
Limit 20 minut na skrypt. Czas klatki z maszyn GitHuba porównuj tylko w parze z jednego przebiegu: maszyny bywają różne.

## Podgląd na żywo (`pnpm podglad`)
Do prób w trakcie pracy, także przed commitem. Gra zostaje otwarta, a zmiana w tekście shadera wchodzi do niej bez budowania i nowego startu:
```
/home/user/bin/seki-heavy timeout 600 pnpm podglad mega prog --parametry "weather=clear&look=full&crowd=off&traffic=off" --out <scratchpad>/<zadanie>-podglad
```
- Czyta pliki z dysku worktree, z którego je puszczasz. Bierze te same kadry i tę samą listę co `pnpm zdjecia`. Następne zdjęcia nadpisują poprzednie w tym samym `--out`, więc do porównań dawaj nowy katalog.
- Sam sprawdza, co się zmieniło. Tekst shadera (szablony w stałych `NAZWA_WIELKIMI` w `packages/engine/src`, razem z kawałkami, które wchodzą w większe) podmienia. Liczba, kod, dane albo inny pakiet: buduje grę i startuje ją od nowa, z powodem w wyniku.
- `--sam-shader`: podmienia teksty, choć zmieniła się też liczba w TS. Dobre, gdy liczba wchodzi tylko do tekstu (`${LOOK.x.toFixed(2)}`). Jeśli idzie też do uniformu albo geometrii, na zdjęciu jej nie będzie, więc potem zrób zdjęcie bez tej opcji.
- Shader z błędem: linia z błędem kompilatora, kod 1, a gra zostaje na poprzednim.
- Między zleceniami gra śpi (ok. 1 % rdzenia), ale trzyma 4,6 GB pamięci. Po pracy `pnpm podglad --stop`; po 30 minutach bez zleceń zamyka się sama. Gdy system zamknie ją z braku pamięci, podgląd otwiera ją od nowa i kończy zdjęcia (ok. 80 s dłużej).
- Zdjęcia do oceny i porównania „przed” i „po” rób przez `pnpm zdjecia --ci`: podgląd jest do szukania, a nie do dowodu.

## Pasek ruchu z areny (`pnpm podglad --arena`, ADR-0144)
Do pracy nad nogami, rękami i tułowiem: ta sama sytuacja, klatka obok klatki, bez tytułu i nowej gry.
```
/home/user/bin/seki-heavy timeout 600 pnpm podglad --arena stop chod cios oslona oslona-ranny auto --out <scratchpad>/<zadanie>-pasek
```
- Wynik: jeden PNG na sytuację. Górny rząd z boku, dolny z przodu, nad kolumną czas od startu i to, co się dzieje. Domyślnie godzina 13; okno ma 480 px wysokości i szerokość z sytuacji, najwyżej 1056 px (`--godzina`, `--rozmiar`; reszta adresu gry w `--parametry`). W węższym oknie nikt nie wypada z kadru, tylko postacie są mniejsze.
- Sytuacje: `stop` (bieg i zatrzymanie, na płaskim i na schodach), `chod` (chód, bieg, sprint, skręt), `cios` (dwa ciosy Seki trafiają Hebi, potem jego pałka trafia ją), `powalony` (Seki paruje pałkę Hebi i powala go, on leży i wstaje), `oslona` (Seki i strzelec Hebi za niskimi murkami: ona się wychyla i trafia, on się chowa, wychyla i trafia ją), `oslona-ranny` (Hebi z połową zdrowia trafiony w drodze za murek i drugi raz, gdy się wychyla), `auto` (wsiada, rusza, hamuje, wysiada). Są danymi w `packages/app/src/arena/situations.ts`: ziarno, start, akty z wejściem gracza, chwile klatek, kamery, a gdy trzeba także murki, auto, zdrowie wroga i wątek fabuły. Strzelec `hebi_ganger` nie rusza Seki bez broni palnej przed flagą `met_fixer`, a osłony szuka dopiero od jej 5. poziomu (`story` w danych). Nowa sytuacja to nowy wiersz tabeli; testy biorą ją same.
- Ten sam adres daje te same kroki symulacji: pozycje, zwroty i trafienia. Obraz nie jest powtarzalny co do piksela, więc dwóch pasków nie porównuj różnicą pikseli. Bez żadnej zmiany w kodzie różniły się: oczy (faza mrugnięcia zależy od tego, co grało wcześniej, według kodu dlatego, że model wraca z puli z licznikiem swojej twarzy), piksele na sylwetce Hebi w `cios` między dwoma uruchomieniami (160–370 na klatkę, przyczyna nieznana) i poziome pasy w błysku po ciosie w Seki (liczy je zegar strony).
- Czas (26.12, ta maszyna, bez kolejki): od polecenia do pierwszego paska 29 s (budowanie 4 s, start strony 7 s, pasek 10 s), następna sytuacja na otwartej stronie 14–16 s, w jednym poleceniu 8–12 s na pasek. Czas zależy od obciążenia maszyny: przy obciążeniu 11 następna sytuacja zajęła 14,5–18,8 s. Strona areny trzyma ok. 1,8 GB pamięci. Zmiana w kodzie ruchu buduje grę i otwiera stronę od nowa, zmiana tekstu shadera wchodzi bez tego.
- Jeden proces trzyma jedną stronę: po kadrze miasta arena startuje od nowa i na odwrót. Po zmianie w samym `tools/zdjecia` zamknij go (`pnpm podglad --stop`), bo pracuje na starym kodzie narzędzia.
- W przeglądarce i na telefonie, po wejściu na main: <https://seki-senshi.onrender.com/?arena=oslona&godzina=13>. Panel: sytuacja, godzina, dwie kamery, start i pauza, klatka po klatce, od początku, tempo ×1 do ×0,1. Adres idzie za wyborem, więc link z paska przeglądarki otwiera to samo. Na słabszym telefonie dopisz `&quality=low`, inne ziarno to `&seed=3`. Język taki, jak zapisany w ustawieniach gry na tym urządzeniu, a bez zapisu angielski.
- W konsoli: `__arena.open("stop")` i `__arena.shoot(0, "bok")`.

## Na tej maszynie
`pnpm zdjecia lista.json --dist po=<katalog zbudowanej gry>` przez `seki-heavy`, tylko gdy GitHub nie działa albo szukasz przyczyny.
