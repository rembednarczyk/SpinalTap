# Brief OPT-2: `pnpm car:probe` (sondy fizyki aut jako narzędzie)
Gałąź `chore/car-probe`. Najpierw przeczytaj /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-opt-wspolne.md.

Każdy naprawiacz fizyki aut (G-1232, G-1235, G-1255, G-1225) pisał od nowa te same sondy. Zrób z nich narzędzie (tools/car-probes albo rozszerzenie tools/review-probes, wybierz i uzasadnij), uruchamiane na worktree i porównujące z ref (`--ref origin/main`, jak reach:equal):
- `dip` / `ditch` / `hump`: sonda 1440 przebiegów x 9 ziaren (modele, głębokość, szerokość, prędkość, lekki skos startu) z liczbami: przewrotki na bok, przez maskę, pary lustrzane z różnicą przechyłu > 0,4; źródło: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1235/probes/g1235-dipx.probe.test.ts (i jego wyniki d-main-*.txt jako wzorzec), g1235-mirror.probe.test.ts, oraz sondy z g1232 (scratchpad/g1232*).
- `mirror`: para lustrzanych startów, największa różnica stanu po N s, pierwszy podkrok poza 1e-12.
- `save`: zapis i wczytanie w każdej chwili przejazdu (np. zjazd z uskoku), rozjazd toru po wczytaniu.
- `field`: pole bloczków G-1209 r2 (9 przesunięć, 6 modeli): obroty, największy skok pozycji w jednym kroku, głębokość podłogi w bloku (sondy weryfikatora v1644: scratchpad/v1644-probes/, w tym metryka skoku 17,74 m).
- `ledge`: zjazd i zrzut z uskoku 1,5 i 3 m: vy, wysokość odbicia, wywrotki.
Każda rodzina drukuje krótką tabelę main/HEAD i listę przebiegów, które się zmieniły (do ok. 20 linii), pełne dane do pliku JSON. Czas: rodzina 1440 x 9 w rozsądnym czasie przy 2 wątkach (podaj); opcja `--quick` z mniejszą próbą do pętli autora. Deterministycznie (bez Math.random, czas symulacji krokiem). Test narzędzia (mała próba, stałe liczby z main) w jego katalogu. README: kiedy narzędzie, kiedy własna sonda (nowa hipoteza).
Wzorzec: golden master / characterization testing (Feathers, „Working Effectively with Legacy Code”) i różnicowe porównanie z ref jak reach:equal; opisz różnice.
Nie edytuj .claude/agents/*.md ani docs/agenci-zasady.md (robi to OPT-1); w raporcie podaj jedno zdanie do tych plików.
Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/opt2-raport.md. Pomiar: odtwórz narzędziem liczby G-1235 z main (niecka 26, rów 134 na bok, 16 przez maskę) i porównaj tury i znaki wyniku z sondą ręczną agenta G-1235.
