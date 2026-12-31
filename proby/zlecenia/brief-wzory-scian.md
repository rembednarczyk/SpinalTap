# Wzory ścian wczytywane z plików zamiast liczone na starcie (G-2282)
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/wzory, gałąź perf/wzory-scian od origin/main (gdy nie istnieje: git worktree add, potem pnpm install --offline --frozen-lockfile). Zgoda użytkownika 30.12: „Tak, zapisz wzory ścian w plikach i działaj dalej”. Wygląd bez zmian.

## Stan
`paintTexture` (packages/engine/src/npr/wall-paint.ts, 256 px) i `wearTexture` (wall-wear-pattern.ts, 512 px, na telefonie 256) liczą szum w JS przy tworzeniu pierwszego materiału miasta, gdy jest `farba` albo `elewacje`. Profil 30.12 na obciążonej maszynie: `octaves` 1,8 s, `strokesOf` 0,45 s, wzory zużycia ok. 0,9 s. Podłączenie: `ToonMaterials.get` w toon-material.ts:116-122. Wzór wczytywania: `muralTexture` w wall-mural.ts (podmiana po wczytaniu, ponawianie przez `fileRetriesOf`).

## Zakres
1. Skrypt generatora zapisuje bajty do `packages/app/public/…/textures/` tam, gdzie leży mural: farba 256, zużycie 512 i 256. **Surowe bajty RGBA, nie PNG:** kanał alfa niesie dane (farba: warstwa zacieków, zużycie: głębokość w żebrach siatki), a dekoder przeglądarki może zmienić RGB pod małą alfą i barwy przez profil. Bajty w teksturze mają być te same co dziś.
2. Gra pobiera plik i podmienia teksturę po wczytaniu, z tymi samymi mipmapami, zawijaniem, filtrem i anizotropią. Do tego czasu neutralny zastępnik 1×1, przy którym ściana wygląda jak bez wzoru (ustal wartości z GLSL, nie zera na oko). Plik, którego nie ma, ma być ponawiany jak mural; gra bez pliku działa dalej. Na `low` pobiera się tylko mniejszy plik. Bez parametrów wyglądu nic się nie pobiera.
3. Sprawdź, czy zrzuty `pnpm zdjecia`, `podglad` i migawki e2e czekają na te pliki tak jak na mural i tekstury detalu; jeśli nie, dołącz je do tego samego warunku.
4. Funkcje liczące wzór zostają źródłem generatora i testów, ale nie mogą trafić do paczki gry: sprawdź w zbudowanym dist.
5. Strażnik: test liczy wzory i porównuje z plikami co do bajtu (nowy test do 5 s lokalnie; jeśli dłużej, odcisk źródeł jak w tools/blender/patronka/raport.json plus pełne porównanie dla mniejszego rozmiaru). Zmiana wzoru bez przeliczenia plików ma dawać czerwony test z poleceniem naprawy.
6. Wpis w packages/ui/src/credits/credits.ts (jak `seki-senshi-mural-bronka`); limity pamięci i rozmiaru plików sprawdź w testach, żadnego nie podnoś.
7. Pomiar: czas do pierwszej klatki i najdłuższe zadanie na wątku głównym z `?look=full,elewacje`, przed i po, po trzy biegi na przemian, `quality=high` i `low`.

## Dowód wyglądu
Te same bajty na karcie (test: dane przekazane do RawTexture równe wynikowi `wearPattern` i `paintPattern`+`coatPattern`). Zdjęcia: Krakowskie i dzielnica poza centrum, `?look=full,elewacje` i `?look=full,farba`, dzień i noc, przed i po; różnica obrazu ma być zerowa albo w granicach rozrzutu dwóch biegów tej samej wersji.
## Kolizje
PR #2219 (portal) zmienia facade2077 i toon-shader, PR limitu miasta zmienia map-city.test.ts, `obsada` pracuje nad ruchem w engine. Rejestru nie edytujesz. changelog.d: krótsze ładowanie z nowym wyglądem, tylko jeśli pomiar to pokaże.

## Stan 30.12, 23:20
Kod, testy i pliki są w commicie 7175519d3 (`packages/engine/src/npr/wall-files.ts`, test `packages/engine/test/wall-files.test.ts`); napisał je orkiestrator. **Zostaje do sprawdzenia:** (a) w zbudowanym dist nie ma kodu liczącego wzory (np. `octaves`, `strokesOf`) w paczce gry, (b) zdjęcia przed i po z „Dowodu wyglądu”, (c) pomiar startu z punktu 7, (d) `podglad` i `zdjecia` czekają na pliki (gra trzyma `scene.addPendingData`), (e) mutacje zmienionych linii, (f) `pnpm gates`.

## Stan 31.12, 00:40
(b), (c) i (e) zrobione przez orkiestratora, do sprawdzenia przez kontrolę: zdjęcia S/wzory-zdj1 i porównanie S/wzory-por.png; pomiar S/wzory-start1/skrypty/start-{high,low}/*.json. Suma długich zadań: high 37,5 → 36,6 s, low 31,5 → 33,1 s (średnie z trzech biegów; na low wynik po zmianie jest gorszy, rozrzut biegów 31,5-34,4 s). Oceń, czy to szum, czy koszt wczytania plików (kopiowanie, mipmapy, ponowne wysłanie tekstury). Zostają (a) i (d).

CI na bb75dc2e0 padło jednym testem (`credits.test.ts` nie znał `.bin`), poprawione przez orkiestratora commitem „lista autorów obejmuje pliki .bin”: sprawdź i tę zmianę.

## Stan 31.12, 00:55
Pierwsza kontrola została zatrzymana (miejsce dla Seki), ale jej przebiegi na GitHubie skończyły się: pomiar startu `low` S/v-wzory-start1 (18 par: suma długich zadań 23,8 s przed, 23,1 s po, więc brak spowolnienia) i mutacje S/v-wzory-mut1 (8 z 10; „odwrócone wiersze” i „filtr najbliższy” przeżyły, teraz łapie je test „tiles, keeps its rows…”). Worktree kontroli S/v-wzory-wt możesz użyć ponownie po przestawieniu na nową głowę PR-a.
