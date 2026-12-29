# Zlecenie: dwa narzędzia, które skracają pracę (decyzja użytkownika 28.12, „Tempo i tokeny” w docs/decyzje.md)
Worktree `tempo`, gałąź feat/narzedzia-tempo (od origin/main). Własność: tools, .github (Infra). Dwa osobne commity z testami. Zmiana tylko w narzędziach: gracz nic nie widzi, bez changelogu.
Wzorce: mutation testing jak Stryker (mutatory warunków, wywołań, argumentów); timing-based test splitting jak CircleCI i Knapsack Pro.

## A. `pnpm mutate --auto-linie` (jak `--auto-progi`, tylko dla logiki)
Powód z pomiaru: ok. 1/3 uwag blokujących kontroli to podłączenie albo warunek bez testu (np. argument wywołania, pominięty warunek, zanik pasma).
- Bierze diff `<base>...<ref>` jak `tools/dowod/src/auto.ts` (ChangedSource, isCandidateSource, baza domyślnie origin/main) i dla zmienionych linii źródeł TS/TSX tworzy mutacje. Użyj parsera TypeScript (paczka `typescript` już jest w repo), nie wyrażeń regularnych: warunek `if`/`?:`/`&&`/`||` → prawda i fałsz; `<`/`<=`/`>`/`>=` → granica; `+`/`-` i `*`/`/` → zamiana; samodzielne wywołanie bez wyniku → usunięte; argument wywołania liczbowy lub logiczny → wartość neutralna albo zanegowana; `return` wartości logicznej → zanegowane. Pomija komentarze, teksty, importy, typy, stałe NAZWA = liczba (te ma `--auto-progi`), logowanie.
- Stringi GLSL w `.ts`: na razie pomiń, ale wypisz liczbę zmienionych linii shadera bez mutacji, żeby nikt nie myślał, że je objęto.
- Kolejność: najpierw miejsca podłączenia (wywołania, argumenty, warunki), potem arytmetyka; `--max` domyślnie 40; ile pominięto, zawsze wypisane. Najwyżej 2 mutacje na linię.
- Działa z `--ci`, `--lista`, `--po`, `--auto-progi` razem; tabela jak dziś, a przeżywająca mutacja to linia „plik:linia <było> → <jest> przeżywa”. Mutacja, która nie przechodzi typów albo nie daje się uruchomić, nie liczy się jako wykryta bez dopisku: sprawdź, jak dziś rozróżnia to `outcome.ts`.
- Sprawdzian na prawdziwej zmianie: puść `--lista` i `--ci` na commicie main 8ea14899e (#2166) wobec jego rodzica i podaj, ile mutacji, ile przeżyło, ile z przeżywających jest równoważnych (nic nie zmieniają). Jeśli równoważnych jest ponad 1/4, zawęź mutatory.
- `--help`, `docs/agenci-kroki/dowod.md`, spis `pnpm -s narzedzia --zapisz`; krótki dopisek w `docs/agenci-zasady.md` nie jest potrzebny (zrobi orkiestrator).

## B. Czasy testów do podziału w CI odświeżają się same
Powód: 9 z 33 nieudanych przebiegów PR to limit 20 min części testów albo kontrola czasu; plik bez zapisanego czasu trafia na medianę.
- Bez commitów robota na main i bez nowych uprawnień zapisu. Kierunek: job przygotowujący w ci.yml bierze czasy z artefaktów `unit-times-*` najnowszych zielonych przebiegów main (jest `reference.ts`, `refresh.ts`, `artifacts.ts`) i przekazuje jeden wspólny plik wszystkim częściom; wszystkie części MUSZĄ dostać identyczny plik, inaczej jakiś test zginie. Gdy pobranie się nie uda, wszystkie używają pliku z repo. Oceń, czy job przygotowujący nie wydłuża CI o więcej niż ok. 30 s; może istnieje już job, od którego części zależą.
- Plik testu nowy albo zmieniony w PR: gdy wcześniejszy przebieg tego samego PR ma jego czas, użyj go; gdy nie ma czasu nigdzie, oszacuj z liczby przypadków lub rozmiaru, a nie medianą, i sprawdź na danych, że to lepiej niż mediana (błąd na plikach z file-times.json).
- Test, który pilnuje: każdy plik trafia dokładnie do jednej części przy brakujących, usuniętych i nowych czasach.
- Limitów czasu ani liczby części nie zmieniasz. Podaj symulację: najdłuższa część przed i po na czasach z 3 ostatnich przebiegów main oraz na przypadku `arm-clip.test.ts` sprzed podziału (492 s bez czasu; commit przed 283d15506).
- `traffic-junction-drive.test.ts` (460-661 s) jest następnym kandydatem do podziału: jeśli przypadki są niezależne, podziel go na dwa pliki bez zmiany treści i liczby przypadków (osobny commit `test:`), w innym razie napisz dlaczego nie.

Opis PR: /tmp/claude-0/s/999399459739/scratchpad/pr-tempo.md. Kolizje: gałęzie innych agentów nie ruszają tools/dowod ani tools/test-time.

## Dopisek 29.12, 00:30 (z CI PR #2169)
Job „Unit test time” porównuje z „median of 5 runs” main, a wśród ostatnich 100 przebiegów main tylko 5 ma czasy, najnowszy ed805b2 (#2150): późniejsze przebiegi main nie liczą testów od nowa (biorą wynik PR-a) i nie zostawiają `unit-times-*`. Skutek: test z PR-ów scalonych od tego czasu dalej uchodzi za „nowy” i ma próg 50%, więc przypadek z #2162 (10,1 s przy progu 10 s) zatrzymał obcy PR. W punkcie B znajdź, skąd wziąć świeże czasy main: np. przebieg PR-a, którego drzewo weszło na main (artefakt z tego samego przebiegu, z którego main bierze wynik), i użyj ich i do podziału części, i do porównania. Progów nie zmieniasz.
