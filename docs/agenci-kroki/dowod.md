# Krok: mutacje i dowód narzędziem (`pnpm mutate`, `pnpm dowod`)

Sekcja kroku zasad agentów (ADR-0122 P3, P4, `tools/dowod`). Czytasz ją, gdy pokazujesz, że test pada bez zmiany, albo sprawdzasz próg, granicę czy strażnik mutacją (`bramki.md`, „Testy i dowód”). Zastępuje skrypty mutacji pisane od nowa i ręczne `git show <baza>:<plik> > <plik>`.

## Kiedy co
- **`pnpm dowod`**: autor przed oddaniem i weryfikator, gdy wątpi w dowód autora. Czy test zmiany pada z plikami z bazy?
- **`pnpm mutate --auto-progi --base origin/main`**: autor przed oddaniem, zawsze, gdy zmiana dotyka stałych liczbowych albo ich użyć. Weryfikator czyta wynik z raportu.
- **`pnpm mutate --auto-progi --auto-linie --base origin/main --ci`**: autor przed oddaniem, gdy zmiana dotyka logiki (warunki, wywołania, argumenty). Każda linia „przeżywa” dostaje test albo jedno zdanie, czemu ta mutacja nic nie zmienia.
- **`pnpm mutate`**: każda nowa stała progowa, granica albo strażnik warunku (przesunięcie w stronę, która przepuszcza więcej; usunięty strażnik) i mutacje, które weryfikator chce sprawdzić. Plik mutacji idzie do PR-a (`docs/mutacje/<gałąź>.json`) albo do scratchpadu, a tabela do raportu.
- **Gdzie (decyzja użytkownika 26.12):** lista dłuższa niż kilka mutacji idzie na maszyny GitHuba (`--ci`, niżej). Lokalnie zostaje kilka mutacji przy szukaniu przyczyny.
- **Kiedy przy zmianie, którą widać:** raz, po przyjęciu obrazu.
- Oba liczą commit (`--ref`, domyślnie `HEAD`) na czystej kopii w osobnym `git worktree` poza drzewem, z własnym `node_modules` (ok. 2 s) i kopią pamięci miasta. Jeden bieg to jedna kopia: przed każdą mutacją wraca do commitu (`git reset --hard`, `git clean`), a pamięć modułów Vitesta zostaje. Twoje drzewo nie jest zapisywane, ale niezatwierdzone zmiany nie trafiają do kopii (narzędzie je wypisze), więc najpierw commit. Cały bieg zajmuje jedno miejsce zamka `seki-heavy` (`--no-lock` go pomija). Kopie znikają po końcu, błędzie i Ctrl-C. Po `kill -9` zostają w `git worktree list` (`seki-dowod-*`).
- Pamięć modułów Vitesta (`node_modules/.vitest-cache`) rozpoznaje zmianę po treści pliku na dysku, także przy tej samej dacie i długości (test `tools/dowod/test/swapped-file.test.ts`). Nie widzi treści, którą plik dostaje od wtyczki Vite w trakcie biegu: własna kontrola z podmianą przez wtyczkę musi iść z `--no-fsModuleCache` albo podmieniać plik na dysku (G-2219).

## `pnpm dowod <test…> --files <pliki…> [--base origin/main] [--out <katalog>] [--timeout 900]`
Testy idą najpierw na kopii `HEAD`, potem w tej samej kopii z `--files` w wersji z bazy (plik, którego baza nie ma, znika). `--files` to pliki zmiany bez testów. Wynik:
- `dowód: pada bez zmiany, przechodzi z nią` (kod 0) to dowód gotowy do raportu;
- `brak dowodu: test przechodzi także bez zmiany`: test nie widzi zmiany;
- `brak dowodu: z HEAD test …`: test pada albo nie kończy się na samej zmianie;
- `dowód niepełny: … się nie ładuje`: bez zmiany brakuje eksportu albo pliku, a żadna asercja nie pada. Czerwień pokaż wtedy mutacją;
- `limit`, `brak-testów`, `błąd`: przekroczenia czasu, zła ścieżka albo Vitest bez raportu (log w `--out`).

## `pnpm mutate <plik.json> [--only <nazwy>] [--no-baseline] [--out <katalog>] [--timeout 900]`
Najpierw idzie bieg bazowy wszystkich testów pliku bez mutacji. Test, który już pada, niczego nie dowodzi, i taki wiersz dostaje „NIE (baza pada)”. Potem mutacje idą po kolei na kopii przywróconej do commitu; bieg mutacji kończy się na pierwszym padającym teście (gdy to tylko przekroczony czas, idą wszystkie testy). Plik mutacji:

```json
{
  "opis": "co sprawdzam",
  "testy": ["packages/sim/test/vehicle-block-pair.test.ts"],
  "mutacje": [
    { "nazwa": "CONDITION 1e-6", "plik": "packages/sim/src/world/vehicle/contact.ts",
      "tekst": "const CONDITION = 1e-3;", "zamiana": "const CONDITION = 1e-6;", "oczekiwanie": "pada" }
  ]
}
```

- `plik` i `testy` to ścieżki od katalogu głównego (pliki albo katalogi Vitesta). `testy` mutacji nadpisują `testy` pliku.
- Bez `testy` (ani w mutacji, ani w pliku) narzędzie bierze testy powiązane z mutowanym plikiem, wybrane jak `pnpm test:related --max 40` w kopii commitu (ADR-0122 P21). Postęp wypisuje ich liczbę (`testy powiązane: n`), a `mutate.json` ich listę w `tests` wiersza. Plik bez testów powiązanych daje `brak-testów`: podaj wtedy `testy`. Przykład: `docs/mutacje/adr0122-e13.json`.
- `tekst` musi wystąpić w pliku dokładnie raz, z wcięciem i `\n` w JSON-ie. Inaczej narzędzie nic nie uruchamia i wypisuje, ile razy go znalazło.
- `oczekiwanie` przyjmuje `pada` (domyślnie) albo `przechodzi` (mutacja równoważna, której testy nie mają widzieć).
- Przykład z prawdziwą mutacją ADR-0120 E2 i mutacjami miary samego narzędzia: `docs/mutacje/adr0122-e3.json`.

Wynik to tabela `| # | mutacja | plik | wynik | oczekiwano | zgodne | s |` i pod nią pierwsze czerwone testy każdego wiersza. Kod wyjścia 0 znaczy, że wszystkie wiersze są zgodne, 1 że któryś nie jest. Kod 2 i linia `PRZERWANE: …` oznaczają, że bieg bazowy albo pierwsza mutacja nie dały wyniku testów (brak raportu Vitesta, żaden test, żaden plik testu się nie załadował); reszta mutacji nie rusza, bo powtórzyłaby ten sam błąd. Popraw wtedy ścieżki testów, konfigurację albo zamianę pierwszej mutacji (ADR-0122 P21). Do raportu wklejasz tabelę i linię `wynik: n/m zgodne`. JSON, logi i raporty Vitesta każdego biegu są w `--out` (domyślnie `reports/mutate`). Wynik `pada (ładowanie)` oznacza, że mutacja zepsuła składnię albo import, a nie zachowanie, więc dobierz inną.

## `pnpm mutate <plik.json> --ci [--maszyny 8] [--po <mutate.json,…>] [--auto-progi …]`
Mutacje liczą maszyny GitHuba, a twoja nie (decyzja 26.12; `tools/dowod/src/ci.ts`, `.github/workflows/mutate.yml`). Narzędzie dokłada commit do jednej stałej gałęzi `proby/mutacje` (bez PR-a, więc CI nie rusza; gałąź tylko rośnie i nigdy nie jest scalana, bo serwer git sesji nie pozwala usuwać gałęzi), dzieli listę na najwyżej 8 części po co najmniej 5 mutacji, czeka i składa jedną tabelę. Wynik i kody jak lokalnie, logi w `--out/czesc-<k>`. Nie bierze miejsca w `seki-heavy`; puszczaj w tle. Gałęzi zmiany nie wypycha.
- Mutacja z maszyny, która padła, dostaje `błąd`, nigdy nie znika z tabeli.
- Lista, która zmienia pliki Pythona z `tools/blender/`, dostaje na maszynach numpy, scipy i Pillow (G-2397). Listy z `SEKI_GLOWA` idą lokalnie.
- `--po`: mutacja zgodna w poprzednim wyniku nie rusza drugi raz, gdy ona sama, jej plik i jej testy są takie jak wtedy. Wiersz ma `z <sha>` zamiast czasu. Zmiany w innych plikach (np. importowanej stałej) nie widzi: gdy taki plik niesie pilnowane zachowanie, puść całość.
- `--po` działa też bez `--ci`, a `--auto-progi` razem z oboma.

## `pnpm mutate [<plik.json>] --auto-progi [--base origin/main] [--testy <ścieżki…>] [--lista] [--max 20]`
Progi zmiany z obu stron bez pisania mutacji (decyzja 20.12; `tools/dowod/src/auto.ts`). Narzędzie bierze pliki `.ts` z `git diff <base>...<ref>` (bez testów, katalogów `test/` i `e2e/` oraz `*.d.ts`) i szuka w nich stałych `const NAZWA = liczba` (wielkie litery, `_`, `1_000`, ujemne, ułamki; stałe wewnątrz obiektów pomija). Kandydatem jest stała:
- dodana albo zmieniona w diffie;
- niezmieniona, ale użyta w zmienionej linii swojego pliku albo innego zmienionego pliku, który ją importuje (próg, któremu zmiana podmienia wejście, G-1773). Linie `import … from` się nie liczą.

Każdy kandydat daje dwie mutacje z oczekiwaniem `pada`: `NAZWA ×0,5` i `NAZWA ×3`. Liczba całkowita zostaje całkowita (połowa modułu zaokrąglona w górę, ze znakiem: 3 → 2, -3 → -2), ×0,5 z ±1 daje 0, a 0 przechodzi w -1 i 1. Mutacje dochodzą po mutacjach pliku. Stała, którą plik już mutuje (ten sam `plik`, `tekst` z jej deklaracją), jest pomijana i wypisana jako „już w pliku mutacji”. Testy: `--testy`, inaczej `testy` pliku, inaczej testy powiązane z plikiem stałej i z każdym plikiem, który importuje ją po nazwie, wprost albo przez moduł, który ją reeksportuje (G-1814: spacer od samej definicji staje na węźle albo na głębokości przed testami pliku, który progu używa). Ponad `--max` (domyślnie 20) kandydatów rusza pierwsze 20 w kolejności diffu, reszta jest wypisana jako pominięta.

- `--lista` tylko wypisuje kandydatów z wartościami i powodem oraz testy, które ich mutacje uruchomią (z użyciami po nazwie), w kilka sekund, bez zamka i kopii. Testy powiązane wybiera z drzewa roboczego, więc przy `--ref` innym niż `HEAD` wypisuje uwagę. Listę można wkleić do briefu.
- W tabeli wiersze automatyczne mają znacznik `(auto)`. Mutacja automatyczna, która przechodzi, daje kod 1 i linię `próg NAZWA (plik) bez testu z jednej strony: ×3` (albo `z obu stron`). Zamykasz ją testem tuż poniżej i tuż powyżej progu. Gdy mutacja jest naprawdę równoważna (stała nie jest progiem), wpisz ją do własnego pliku z `"oczekiwanie": "przechodzi"`, a `--auto-progi` jej nie powtórzy.

## `pnpm mutate [<plik.json>] --auto-linie [--base origin/main] [--testy <ścieżki…>] [--lista] [--max 40]`
Logika zmienionych linii bez pisania mutacji (decyzja 28.12; `tools/dowod/src/logic.ts`, `mutators.ts`; mutatory jak w Strykerze). Czyta drzewo TypeScript plików z `git diff <base>...<ref>` (bez testów, `*.d.ts` i `*.generated.*`) i mutuje tylko zmienione linie:
- warunek `if`, `?:`, `&&`, `||`: każdy człon osobno prawda albo fałsz (usunięty strażnik), pojedynczy warunek w obie strony; pętla tylko na fałsz;
- samodzielne wywołanie usunięte, argument liczbowy na 0 (0 na 1), logiczny zanegowany, także pole obiektu w argumencie i atrybut JSX;
- `<` i `<=`, `>` i `>=`, `===` i `!==`, zanegowany wynik logiczny, `+` i `-`, `*` i `/`.

Bez mutacji zostają teksty, słowa błędów, logowanie, importy, typy i stałe `NAZWA = liczba` (te ma `--auto-progi`). Najwyżej 2 mutacje na linię i `--max` w całości (domyślnie 40): najpierw podłączenia, potem granice i wyniki, na końcu arytmetyka, pliki na zmianę. Linia `pominięte:` mówi, ile czego odpadło.

- Mutacja, której nie przepuszcza kontrola typów, nie rusza i jest policzona osobno: taki błąd zatrzymają bramki.
- **Shader (GLSL w tekstach) nie ma mutacji.** Narzędzie wypisuje `UWAGA: zmienione linie shadera …` z liczbą; sprawdzasz je obrazem albo własnym plikiem mutacji.
- Wynik: `plik:linia <było> → <jest> przeżywa` (kod 1). `nierozstrzygnięta` to limit czasu, błąd albo plik testu, który się nie załadował: nie licz jej jako wykrytej.
- Mutację równoważną wpisz do własnego pliku z `"oczekiwanie": "przechodzi"` (gotowy wpis jest w `mutate.json`, pole `lista`); narzędzie jej nie powtórzy.
- Testy: jak w `--auto-progi`, z testami plików, które importują deklarację z mutacją. Plik wejściowy (`main.tsx`) uruchamia tylko przeglądarka, więc jego mutacje przeżywają testy jednostkowe.
- `--ci`, `--po`, `--lista` i `--auto-progi` działają razem z nim. `--lista` trwa ok. pół minuty (typy).
