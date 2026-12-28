# G-2180, G-2182, G-2181: wyjątek w klatce nie zatrzymuje gry, dwa okna bez strzałek, auto z fizyką i cienka ściana
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/petla, gałąź fix/petla-klatki z origin/main (9ceb5c5f6). Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2180` (tylko odczyt). Praca LEKKA.

## Osobny commit i test na wpis; najpierw odtwórz błąd na bazie
1. **G-2180 (S2, najważniejsze).** `packages/app/src/main.tsx` (runRenderLoop na końcu) woła `loop.frame()`; wyjątek kończy pętlę Babylona na stałe, a `crash-watch.ts` pokazuje toast „Gra działa dalej”. Zachowanie docelowe:
   - pojedynczy wyjątek: klatka przepada, następna rysuje się i kroki idą dalej, gracz widzi dzisiejszy toast (najwyżej raz na 10 s), błąd idzie do konsoli z pełnym śladem;
   - wyjątek klatka po klatce (np. 30 kolejnych albo 2 s bez dobrej klatki; dobierz i uzasadnij): okno z i18n en/pl mówi prawdę, że gra się zatrzymała, i daje przeładowanie strony. Okno działa na klawiaturze, padzie i dotyku drogą wspólną z #2163. Bez zalewania konsoli i bez grzania procesora próbami co klatkę;
   - zapis: automatyczny zapis nie może nadpisać dobrego stanu stanem po nieudanym kroku symulacji. Ustal, gdzie wyjątek przerywa krok w połowie, i opisz wybór. Ręcznego zapisu z okna awarii nie proponuj, jeśli stan może być popsuty;
   - Nowa gra i Wczytaj po pojedynczym wyjątku działają, ekran ładowania się kończy;
   - te same reguły w arenie (`arena-main.ts`) tylko, jeśli to ta sama jedna funkcja; tryb reference i `restPeriod` bez zmian; utrata kontekstu WebGL zostaje osobno.
   Wydziel małą funkcję z testem bez przeglądarki; główny plik ma ją tylko podłączać, a podłączenie ma mieć test. Dowód w prawdziwej przeglądarce raz: wyjątek w jednej klatce i wyjątek w każdej.
2. **G-2182** Okno Przeładuj po zmianie mapy i karta rozliczenia: strzałki i pad wspólną drogą (`use-screen-nav.ts`, `data-pad-nav`, wzór #2163). Uzupełnij `packages/app/test/panel-keys-ui.test.tsx`.
3. **G-2181** `push-player.ts` (`partFrom`) sprawdza tylko koniec drogi: sprawdzaj całą, tak jak `pushPlayerOut` po #2163 (użyj tej samej funkcji, bez kopii). Przy okazji `slides` w `beside-car.ts`: Seki przesunięta obok końca cienkiej ściany, gdy środek mija go o 2,5 cm (1 z 238 układów kontroli). Gdy poprawka wymaga ruszenia reguł ruchu, opisz i zostaw.
4. **Luka testu** z #2161: `soundscape-clock.ts`, rzadkie kroki w karcie w tle nie mają testu. Sam test.

## Warunki
Złoty hash bez zmian; jeśli drgnie przez G-2181, wykaż powód i podmień ręcznie z regułą w commicie. Tekst gracza tylko w `i18n/{en,pl}`. Limitów i testów nie luzujesz. Każdy test do 50 % limitu.

## Dowód
Test każdego wpisu pada bez poprawki. Mutacje docs/mutacje/petla-klatki.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates` i wszystkie testy packages/app oraz packages/ui (bramki wybierają 40 najbliższych plików). Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-petla.md: pierwszy wiersz „Naprawia: G-…” tylko domknięte, zakończenie (stopka) jak w S/pr-pauza.md; plik w changelog.d.

## Kolizje
`pas` zmienia dane mapy i `packages/sim/src/content`; `tulow`, `malunek` i `koi` zmieniają `packages/engine`: nie ruszaj ich. Rejestru nie edytujesz; znaleziska poboczne w raporcie.
