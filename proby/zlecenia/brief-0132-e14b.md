# ADR-0132 E14b: pełne części stroju „Ostatni kurs” Seki
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md (wiążą). Plan: docs/plany/warstwy-ubran.md, sekcje „Siedem miejsc”, „Brakujące części stroju”, „Pomiar E14a”, wiersz E14b.

## Stan
Gałąź stoi na gałęzi E14a (PR #2274, czeka na zgodę użytkownika): plik Seki ma całe ciało ze stopami i warstwę podstawową, gra ich nie rysuje. Strój na ekranie jest wycięty na stałe w miejscach, których nie widać, więc żadnej części nie da się pokazać osobno.

## Cel
Każda część stroju istnieje w pliku w całości, gotowa do zdejmowania w E14c-E14e. Gracz w tym PR-ze nie widzi żadnej zmiany.

## Zakres
1. Spis ze skryptów Seki: z czego składa się strój, do którego z siedmiu miejsc należy każda część (bluzka, kamizelka albo jej brak, kurtka, spodnie z ochraniaczami, buty; pas i kabury są warstwą 70 i zostają), czego brakuje. Spis do `docs/plany/warstwy-ubran.md`.
2. Dorysowanie braków: plecy, boki i rękawy bluzki, tył i wnętrze kurtki (kołnierz, mankiety, przód), pas spodni pod bluzką, cholewki butów pod nogawką i cała podeszwa. Krój i kolory ze wzoru `/root/wzor-seki/cialo.jpg` (tylko oglądać) i z dzisiejszych części; niczego nowego nie projektuj. Gdy bluzki na wzorze nie widać, weź prosty krój z tego, co wystaje spod kurtki.
3. Każda część jako osobna siatka w pliku, z kolejnością warstwy i strefami takimi jak ciało (`zones.py`), bez użycia w grze.
4. Luzy: części leżą na ciele i na sobie tak jak dziś na ekranie; zmierz, ile niższa warstwa wychodzi przez wyższą w spoczynku, chodzie, biegu, kucaniu i siadzie. Liczby są wejściem do E14c, naprawy w ruchu nie rób.

## Zasady wyglądu (twarde)
Dorosła osoba, 27 lat, dzisiejsza figura i dzisiejszy roboczy krój. Nic nie obciska bardziej niż dziś. Neutralna wyprostowana postawa, te same zwykłe widoki ortograficzne całej postaci, bez zbliżeń, póz i osobnych ujęć. Warstwa podstawowa bez zmian.
Arkuszy wzoru ani ich przeróbek nie kopiuj do repo, worktree, S, PR-a ani na GitHub; obrazy tego etapu zapisuj w `/root/wzor-seki/e14b/`.

## Przyjęcie
- Każda część osobno na ciele: z przodu, z tyłu, z boków, z góry i z dołu nie ma dziury ani widocznego wnętrza bez materiału; grubość na brzegach (kołnierz, mankiet, pas, cholewka).
- Pełny strój w grze: rysowane siatki bajt w bajt jak dziś, obraz bez różnic, tyle samo trójkątów i wywołań, pamięć karty bez zmian.
- Plik: podaj przyrost; cel do +1,2 MB, limit 300 MiB modeli. Wolne miejsca w obrazach, zanim dołożysz nowy; nowy obraz tylko, gdy gra go nie wysyła do karty, póki część jest ukryta.
- Testy `seki-trousers`, `garment-assets`, `upper-fit`, `arm-lean`, `ktx2-models`, `base-layer` zielone bez luzowania.

## Arkusz
Wiersze: bluzka, kurtka, spodnie, buty (każde osobno na ciele), pełny strój przed i po. Kolumny: przód, bok, tył, ukos.

## Budowa
`python3 -I tools/blender/characters/seki/build.py --out X.vrm`. `pnpm -s wypiek:ktx2 <plik>` nadpisuje `ktx2/raport.json` tylko swoim wpisem: scal go z raportem z main. Nowy test, który listuje pliki, wpisz do `tools/test-related/data/readers.json`.

## Kolizje i maszyna
Równolegle: kucanie (`clips/*`), cieniowanie (`toon-shader*`, `fringe-shade`, `outline`), lampiony. Omijaj. Jedna przeglądarka naraz, VITEST_MAX_WORKERS=1, dysku ok. 5 GB: sprzątaj po sobie.
