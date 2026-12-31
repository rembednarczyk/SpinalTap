# E8s, wejście nowej Seki do gry (ADR-0132)
Zgoda użytkownika 31.12, 23:15: „Tak, wprowadź nową Seki”, na pytanie o wejście „z łagodniejszym unoszeniem włosów w biegu i dorysowanym wnętrzem ucha”, bez kolejnej rundy pokazywania. Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/seki-gra, gałąź feat/adr0132-e8s-seki (c5e76e80a, runda 10), 45 commitów za main: zacznij od scalenia origin/main (bez konfliktów tekstowych). Praca CIĘŻKA, pierwszeństwo przed innymi.

## Prywatność
Wzory użytkownika (`/root/wzor-seki/*.jpg`, `/root/wzor-seki/bielizna/`) i arkusze z nimi zostają w `/root/wzor-seki`. Nie trafiają do worktree (także jako pliki nieśledzone), do S, do PR-a ani na GitHub. Katalog roboczy tej porcji: `/root/wzor-seki/wejscie`. Na GitHub wolno wysłać kod, skrypty i sam model.
Dorosła postać (27 lat) w stroju roboczym, bez obcisłości; kadry pokazują ją w całości albo samą głowę i strój.

## A. Poprawki obrazu (tylko te, z uwag oceny 10; reszta modelu zamrożona)
Pełna ocena: `jq -c 'select(.type=="result")|.result' /root/.claude/projects/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/subagents/workflows/wf_5816aad5-928/journal.jsonl | tail -1`.
1. **Unoszenie włosów w biegu łagodniejsze:** środek dolnej krawędzi 30-35 mm w górę (dziś 50), sąsiednie pasma 60-70 % tej wartości, rogi 15-20 mm, próg środek-róg do 25 mm; wahanie 6-10 mm w rytmie kroku; chód 10-12 mm. Obie górne pary portów mają być widać w biegu z kamery gry.
2. **Kark:** ciemny, nierówny brzeg włosów 1-1,5 cm w teksturze nad portami, bez wygolonego pasa.
3. **Ucho:** w teksturze linia zwinięcia 1,5-2 mm i cień wnętrza, płatek widoczny; normalne wygładzone, żeby w słońcu nie dzieliło się na jasną szczelinę i kropkę.
4. Rogi po zatrzymaniu bez strzępków (wspólne wagi na dolnych 2-3 cm); ściana wewnętrzna włosów gładka, bez światła krawędziowego; różowa plama na przednim paśmie w nocy najwyżej 0,8-1 cm szeroka.
5. Turkusowe plamy przy oczach (optyka z ekwipunku) dopasowane do nowej twarzy; kurtka Hebi i przednie pasmo w naramienniku do 3 mm; pasek kamizelki przy ciele (G-2311, dziś do 21 mm).
6. Kucanie, siedzenie na krześle i w aucie, rozmowa, skok: nowe spodnie i włosy bez przenikań i szczelin. Tego nikt jeszcze nie sprawdził.
Przy sprzeczności punktu 1 z miarą szyi (1,2) wygrywa kształt: próg 1,0 w biegu, 0,7 w sprincie.

## B. Wejście do gry (po przyjęciu obrazu)
1. `packages/app/public/models/seki.vrm` i wersja KTX2 zbudowana z tego samego modelu; manifest; `credits.ts` i asset-licenses (nowe ciało z generatora, dawna próbka VRoid tylko tam, gdzie dalej jest używana). Stara Seki wychodzi z gry w całości: stary mundurek nie zostaje do wyboru (decyzja 31.12). Sprawdź, czy ktoś z obsady albo tłumu nie używa jej pliku; jeśli używa, wygląd tych osób nie może się zmienić.
2. Zapis: jeśli w zapisie jest wybór wyglądu albo stroju Seki, stary zapis ma się wczytać z nową. Zmiana schematu tylko, gdy konieczna, z migracją i testem (dziś 70; 71 jest zaplanowana dla ubrań E14).
3. Wszystkie ubrania i broń z ekwipunku na nowym ciele: 11 ubrań, plecak, hełm, kaptur, maska, okulary, wszczepy oczu i rąk; po jednym kadrze.
4. Tabele i skany zależne od pliku: dziury skóry (`model-holes.ts`), dłonie, leżenie, `lying-lift`, wysokość oczu w `hitscan.ts` (pole trafienia gracza się nie zmienia bez powodu; jeśli musi, podaj liczbę i złoty ślad, nie wpisuj go), `backpack.ts`, ekran nowej gry i ikona, kapsuła i lustra, telefon.
5. Lista z wejścia Moriego: S/brief-0132-e7.md, „Dopisane 29.12”. `pnpm test:related` nie wybiera wszystkiego, CI policzy resztę.
6. Migawki NPR i e2e, które pokazują Seki: nowe, obejrzane przed commitem.
7. Pamięć: suma modeli do 300 MiB, plik do 2 MiB, do 20 000 trójkątów; liczba wywołań na Rynku nie rośnie.
8. **Kwestie Moriego:** obecna mówi „dwa porty na karku”, a model ma trzy pary, płytę krtani i czujniki. Tekst PL i EN poda orkiestrator po zgodzie użytkownika (S/seki-kwestie.md). Dopóki pliku nie ma, nie zmieniaj ink i wypisz to w raporcie.

## Kolizje
Gałąź cien2 (cieniowanie postaci, ADR-0142) zmienia `engine/src/npr/toon-*` i maski cienia postaci: nie ruszaj tych plików, a jeśli model wymaga maski według nowego cieniowania, opisz to. #2246 (graffiti): kafle, decals. #2244: police.

**Oddaj:** opis PR S/pr-seki-wejscie.md (ok. 1500 znaków, bez opisu wzorów użytkownika poza zdaniem „według wzoru użytkownika”), wiersz E8s w ADR-0132, changelog.d, raport do 1500 znaków, film i arkusz do pokazania użytkownikowi.
