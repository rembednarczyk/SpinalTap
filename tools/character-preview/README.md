# tools/character-preview: podgląd postaci w rendererze gry (ADR-0132 E2b)

```
pnpm podglad:postac <plik.vrm|.glb | klucz obsady> --out <katalog> [opcje]
pnpm ocena:slepa zestaw --a <kat> --b <kat> --czyste <kat> --wady <kat> --out <kat> --klucz <plik>
pnpm ocena:slepa wynik --klucz <plik> <odpowiedzi.json>…
```

Strona narzędzia (`src/page`) uruchamia prawdziwy `BabylonRenderer` (cieniowanie, kreska, korekcja barw, cień, retarget, klipy) z samą podłogą: bez symulacji, miasta i interfejsu. Nie należy do gry: osobna paczka w `node_modules/.cache/character-preview`, budowana ponownie tylko po zmianie źródeł. Przeglądarka i serwer (losowy port na 127.0.0.1) kończą się razem z poleceniem.

## Arkusze (`src/sheets.ts`)

| arkusz | co pokazuje |
|---|---|
| `szybki` | sześć ujęć: przód, bok, tył, chód, siedzi, twarz (domyślny) |
| `obrot` | jedna poza co 45° |
| `orto` | widoki referencyjne bez perspektywy: przód, trzy czwarte, boki, tył, z góry i z dołu w prostej pozie, z wysokością co 0,5 m |
| `pozy` | stanie, chód, bieg, kucanie, siedzenie, telefon, rozmowa, ranny chód; noc |
| `miny` | `blink` i pięć samogłosek z bliska |
| `glowa` | sama głowa z ośmiu stron z 1 m: linia włosów, ucho, wszczep, brzeg kołnierza |
| `rozmowa` | oczami Seki z 1,6 m i zza jej ramienia |
| `odleglosci` | 3, 10 i 25 m w rozdzielczości gry, środek powiększony |
| `szereg` | obok Seki, Kaito, Genzō, Ume i Kurosawy |
| `porownanie` | dziś i nowy pod tymi samymi kamerami (`--dzis`) |
| `ciala` | 2–8 ciał w jednej skali, 300 px na metr, z przodu, z boku i z tyłu (`--ciala`) |

Kamery, pozy, faza klipu i ziarno losowania są stałe, więc dwa świeże procesy dają te same piksele; sprawdza to `--powtorka` (różny obraz zostaje jako `<arkusz>-powtorka.png`). Fazę stania i wybór gestu silnik bierze z numeru postaci, więc numer jest miejscem w kadrze, a nie rolą: ten sam plik jako `badany`, `dzis` i `cialo-1` stoi tak samo i ma ten sam raport.

## Raport liczbowy (`raport.json`, `src/measure`)

- **Rozmiary** z pozy T pliku: wzrost i dziewięć obwodów w cm, jak taśmą krawiecką (obrys bez wklęsłości). `over` liczy ubranie, `skin` samą skórę; `null`, gdy skóra nie obiega ciała (VRoid wycina ją pod ubraniem) albo brakuje kości. Poziomy: szyja, talia to najwęższe miejsce, biust i biodra najszersze, klatka (pod biustem) w 1/3 drogi od kości `Chest` do pachy, ramię w połowie, udo w 30% długości.
- **Przenikanie** w siedmiu pozach: punkt części, który w pozie T jest na zewnątrz innej, a w pozie w jej środku. Wadą jest ponad 5 mm. Części, które są w sobie już w pozie T, i punkty przy otwartym brzegu (mankiet) nie liczą się. Przenikania w obrębie jednego materiału (ramię w tors tej samej koszuli) raport nie widzi.
- **Powierzchnia wywrócona:** normalne przeciwne do ścian (ponad 10% trójkątów) albo część widziana od tyłu (ponad 50% promieni z zewnątrz).
- **Stopy** w pozach stojących: najwyżej 2 cm od podłogi w obie strony.

Dzisiejsze pliki gry mają wady przenikania w chodzie i biegu. Nowy plik porównuje się więc z dzisiejszym (`--dzis` mierzy oba).

## Tekstury KTX2

`--ktx2 astc|bc7` bierze pliki z `models/ktx2` obok podanych (`pnpm wypiek:ktx2`), jak gra z `?tekstury=ktx2` (ADR-0076): ASTC jak na telefonie, BC7 jak na komputerze. Skrót wypisuje, ile MiB zajęły w karcie.

## Cieniowanie

`--cieniowanie` wybiera cieniowanie silnika (`src/shading.ts`), po kilku naraz (`a,b`) pliki dostają przedrostek. `gra` to cieniowanie gry (ADR-0142, płaty światła i cienia jak na arkuszu), `dawne` to wygląd sprzed niego, w grze pod `?shading=dawne`. Bez parametru: `gra`.

## Ślepa ocena (`src/blind`)

Zestaw łączy arkusze o tej samej nazwie z dwóch katalogów w strony L i P, każdą parę dwa razy z zamianą stron, dokłada strony kontrolne (czysta i z wsadzoną wadą), miesza kolejność i zapisuje klucz poza katalogiem zestawu. Arkusze rób z `--bez-podpisow`, bo podpis zdradza wersję. W wyniku wygrana liczy się tylko w obu kolejnościach, a pary sędziego, który pomylił się na stronie kontrolnej, odpadają.

## Pozy silnika w pliku (`src/poses`)

`SEKI_POZY="a.vrm,b.vrm" SEKI_POZY_OUT=pozy.json pnpm exec vitest run --config tools/character-preview/src/poses/vitest.config.ts` (ok. 2 s na plik) zapisuje macierze kości ze stania (sześć postaci), chodu i biegu, tak jak kładzie je silnik. Czyta je `tools/blender/characters/clothcheck.py` (ADR-0132 E3c). `SEKI_POZY_SIAD=1` dokłada klipy `siad` i `kucanie`, które czyta `tools/blender/garments/garmentcheck.py` (E3e). Zwykłe testy tego nie uruchamiają. Do płachty na łańcuszkach (E3f):

- `SEKI_POZY_PLACHTA=1`: każda klatka stania, chodu, biegu, zwrotu w miejscu i w biegu, siadu i kucania; `SEKI_POZY_KROKI=<plik>` dokłada kroki `drape.STEPS` jako klip `kroki`, `SEKI_POZY_KTO=2` bierze inną z sześciu postaci (stoi i klęka po swojemu), `SEKI_POZY_KLATEK=60` rysuje 60 klatek na sekundę (zapis dalej co 1/30 s), `SEKI_POZY_STALA=1` zostawia płachtę stałą, jak na telefonie. Czyta to `tools/blender/garments/ruch.py`.
- `SEKI_PLACHTA=<plik.vrm>` z tą samą konfiguracją uruchamia `plachta.run.ts`: różnica między ruchem przy 30 i 60 klatkach (mm; `razem`: ta sama chwila startu, `obok`: start o klatkę wcześniej), szarpnięcie przy 60 oraz koszt procesora na klatkę, z przelicznikiem na 1, 5 i 12 postaci.

## Film ubrań w ruchu (`src/film.ts`)

`node tools/character-preview/src/film.ts --out film.mp4 --klatki <katalog> [--ujecia 0,1,…] [--pliki 0,2] a.vrm=podpis b.vrm=podpis …` nagrywa pliki postaci w rendererze gry: stanie, chód, bieg, zwrot, siad i kucanie, z przodu i z boku, 30 klatek na sekundę (`src/film-shots.ts`). Każda postać ma osobne ujęcie z tą samą kamerą i w tych samych chwilach, a film składa je obok siebie: w jednym szerokim kadrze skrajne było widać skosem. W siadzie pod postacią stoi skrzynka narzędzia, nie stołek silnika. Klatki zostają w katalogu, więc serię można podzielić na wejścia do kolejki, jedno ujęcie jednego pliku na wejście (20–50 s bez karty graficznej); film (ffmpeg, H.264) powstaje, gdy są wszystkie.
