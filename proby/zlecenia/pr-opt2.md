Decyzja użytkownika z 12.12 („Wdrażaj wszystkie 4 punkty”, OPT-2). Każdy naprawiacz fizyki aut (G-1232, G-1235, G-1255, G-1225) i weryfikator v1644 pisał od nowa te same sondy. Agent G-1235 wydał na sondę niecek 25 ze 133 wywołań (25,6 tys. znaków wyników), weryfikator v1644 35 z 48 na sondy pola i uskoków.

**Zmiana**
- Nowy pakiet `tools/car-probes` i skrypt `pnpm car:probe <rodziny> [--ref origin/main | --no-ref] [--quick] [--threads 2] [--work] [--out] [--list 20] [--no-cache]`. Kod gry bez zmian.
- Rodziny: `dip`, `ditch`, `hump` (480 układów x 9 ziaren na rodzaj: przewrotki na bok i przez maskę, układy z medianą przewrotki, pary lustrzane z różnicą przechyłu > 0,4), `mirror` (para lustrzana: różnica pełnego stanu po 2 s, pierwszy podkrok > 1e-12), `save` (zapis i wczytanie przez `carsSnapshot` i `restoreCars` co 5 kroków, także w trakcie przewrotki i zakrętu), `field` (pole bloczków G-1209 r2: obroty, skok pozycji w kroku, wypchnięcia, podłoga w bloku), `ledge` (zrzut i zjazd z uskoku 1,5 i 3 m: vy, odbicie, wywrotki).
- Ta sama sonda liczy HEAD i ref (worktree usuwany po pomiarze), każde drzewo własnym Vitestem na `--threads` procesach. Na rodzinę krótka tabela ref | HEAD i do 20 przebiegów, które się zmieniły (najpierw zmieniony wynik), pełne dane w `--out`. Wynik zatwierdzonego drzewa w pamięci `<work>/cache/car-probe`.
- Osobny pakiet zamiast rozszerzenia `tools/review-probes`: inna dziedzina i inni użytkownicy; wspólne części (worktree refu, pamięć) z `tools/shots`, jak w review-probes.

**Wzorzec.** Test charakteryzacyjny (golden master, Feathers) w wersji różnicowej (McKeeman 1998), jak `reach:equal`: wzorcem jest przebieg tej samej sondy na refie. Różnica: dwa poziomy porównania, co do bitu i co do wyniku, bo zmiana fizyki zmienia bity wszędzie. `mirror` to relacja metamorficzna (Chen, Cheung, Yiu 1998).

**Pomiar.** Na main narzędzie odtwarza liczby G-1235: niecka 26 przewrotek na bok, rów 134 na bok i 16 przez maskę, 0 par lustrzanych. Wszystkie 12960 wierszy są równe plikom sondy ręcznej. `pnpm car:probe dips` to jedno wywołanie, 1293 znaki wyniku i 256 s przy 2 wątkach (HEAD 128 s, ref 105 s). Druga runda trwa 1 s, bo czyta z pamięci. `--quick` zajmuje ok. 20 s na drzewo. Zmianę G-1232 widać wstecz (`dip,mirror --quick --ref c181d77d^`): pary lustrzane 4 -> 0, pierwszy podkrok lustra 0 -> 201.

**Testy.** `tools/car-probes/test/car-probes.test.ts`, 7 przypadków, ok. 2,5 s. Mutacje progów (0,5, 0,4, 5 cm), szukania podkroku i wczytania bez kątów znoszenia opon dają czerwony test. Bramki zielone lokalnie: typecheck, lint, depcheck, code-health, test:related, build.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
