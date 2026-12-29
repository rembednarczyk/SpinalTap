Pod `?look=full` trzy okna Neon Koi są akwarium z karpiami, a nad nimi wisi szyld NEON KOI z różowych rurek na fali z łusek, z karpiem na końcu. To wersja „fala”, wybrana przez użytkownika 28.12; drugiej wersji nie ma w kodzie. Porcja P4 z ADR-0143. Rzeźba karpia, hologram i patronka idą w następnych. Samo `?look=okna` też daje akwarium i ten szyld.

**W zwykłej grze** zmienia się tylko miejsce, bo leży w danych gry:
- stara tablica NEON KOI wisi nad oknami i ma 7 × 0,72 m zamiast 6 × 1,2 m,
- tablica BANK POWSZEDNI jest 3,5 m dalej, nad oknem banku,
- głośnik radia baru podniósł się z szyldem z 2,12 na 4,38 m: z 2 m słychać go z głośnością 0,88 zamiast 1,00, z 4 m 0,58 zamiast 0,71, od 8 m prawie bez zmian.

**Pod `?look=full`**
- W każdym oknie płynie siedem karpi, w pauzie stoją. Ruch jest pełny do 70 m, od 120 m okno to płaska woda. Czwarte okno, banku, jest bez zmian.
- Szyld kończy się 3 cm pod parapetami piętra i nie zasłania okien.
- Turkus z okien odbija się w mokrym bruku nocą 1,6 raza mocniej niż wynika z samych szyb. `low` tej poprawki nie ma.

## Pomiary (zdjęcia 1280 × 720)
| | main | akwarium bez finiszu | ta wersja |
|---|---|---|---|
| bruk pod środkowym oknem, 22:00 w deszczu | 0,18 | 0,15 | 0,17 |
| bruk pod prawym oknem | 0,27 | 0,20 | 0,24 |

| szyld | fala przed finiszem | finisz | po poprawce koloru |
|---|---|---|---|
| nasycenie jasnych pikseli liter z 10 m, noc / dzień | 0,37 / 0,31 | 0,15 / 0,15 | 0,25 / 0,24 |
| litery do ściany z 40 m, noc / dzień | 1,28 / 2,28 | 1,62 / 3,49 | 1,59 / 3,32 |

Ostatnia kolumna obu tabel to stan po scaleniu z nowymi ścianami centrum (#2169), z `?look=full,elewacje`; przed scaleniem litery miały nocą 0,24 i 1,57, i takie są na arkuszu. Celem nocą było 1,6, a brakuje 0,01: dalsze osłabianie światła szyldu nie przyciemniało już ściany, więc każdy mocniejszy róż obniża kontrast. Pierwszeństwo dostał kolor, bo użytkownik wybierał różowe litery.

- Światło: rurki 1,09 m², z karpiem A (3,6 m²) 1,90% ściany. Limit 2% liczony od 247 m² (21,3 × 11,6 m, bez szczytów); wcześniejsze 270 m² było przybliżeniem ze szkicu.
- Szyld: 1458 trójkątów, 2916 wierzchołków, dwie siatki zamiast jednej.
- Czas klatki finiszu wobec stanu przed nim, maszyny bez karty graficznej: `high` -0,7%, `medium` +0,2%, `low` -2,5% (najkrótsza klatka) i -0,9%, -0,9%, +2,3% (mediana), czyli w granicach szumu (`/tmp/claude-0/s/999399459739/scratchpad/koi-fin-koszt/`, bez `elewacje`, przed scaleniem z #2169). Wywołania i pamięć obrazów bez zmian. Poprawka koloru zmienia tylko dwie barwy i jedną liczbę światła, więc osobno jej nie mierzono. Kosztu samego akwarium wobec main nie mierzono.

## Testy
- `koi-pond.test.ts` i `koi-sign.test.ts`: 45 testów, zielone po scaleniu z main.
- Mutacje `docs/mutacje/koi-witryna.json` z `--auto-progi`, maszyny GitHuba: 171 z 171 zgodnych (`/tmp/claude-0/s/999399459739/scratchpad/koi-kol-mut1/mutate.txt`). Powrót do jasnego rdzenia albo środka liter pada w teście.
- Zamknięte luki z kontroli kodu: rozstaw karpi, ich głębia przy skosie, karp na szyldzie zwrócony nosem do napisu, łuski przed blachą, zegar akwarium.
- `pnpm gates` po scaleniu: hashe i build zielone na 47e6266ba, typecheck, lint, depcheck, code-health i testy powiązane na ba2e4d285. Między nimi zmieniła się tylko jedna linia testu, bo lint wskazał w niej zbędną wartość.

## Nie sprawdzone
- telefon i komputer z prawdziwą kartą graficzną
- migawki e2e z frontem Koi: szyld i tablica banku wiszą gdzie indziej także w zwykłym wyglądzie, pokaże to CI
- kształty rysunku akwarium (zielsko, falowanie światła) nie mają własnych testów

Zdjęcia przed | finisz | po kolorze: `/tmp/claude-0/s/999399459739/scratchpad/pm/koi1/finisz-kolor.png`
