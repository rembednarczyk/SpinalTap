# Brief: G-1211 (glitch-fixer)

Wpis w `docs/glitches.md` (### G-1211, S3): po zapisie i wczytaniu w trakcie wezwania policji daleko od gracza radiowozy po 120 krokach stoją gdzie indziej niż w grze ciągłej (ziarna 3 i 404). Tak samo na main przed B3c5c4. Znaleziono w weryfikacji #1564: raport `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1564-raport.md`, sonda i wyniki w katalogu `v1564/` tamże (użyj jej jako punktu wyjścia).

Najpierw ustal przyczynę: które pole stanu wezwania albo radiowozu nie trafia do zapisu albo jest odtwarzane inaczej (np. trasa A* liczona od nowa z innego punktu, licznik/plan w pamięci podręcznej, kolejność jednostek, stan `police-call-system`, `TrafficRing`/duchy kafli po wczytaniu). Jeśli rozbieżność jest zamierzona (np. radiowóz poza pierścieniem odtwarzany z planu), udowodnij to i opisz w raporcie; wtedy zamiast poprawki proponujesz zamknięcie wpisu z uzasadnieniem.

Wzorzec: zapis stanu jako Memento z pełnym stanem kontynuacji (wszystko, co wpływa na przyszłe kroki, jest w zapisie albo deterministycznie z niego odtwarzalne); test „save mid-run = continuous run” jak w istniejących testach `save-load-*` (G-185, G-208). Opisz, czym się różnimy.

Zasady:
- Pakiet sim (i persistence, jeśli trzeba pola w zapisie: zmiana schematu wymaga podbicia `SAVE_SCHEMA_VERSION` i migracji z testem; zgłoś przed dodaniem pola, opisz w raporcie dlaczego). Bieżąca wersja zapisu może być 58, jeśli #1569 zostanie scalony w trakcie twojej pracy: przed dodaniem migracji `git fetch origin main` i sprawdź.
- Najpierw test, który pada na main: wezwanie policji daleko od gracza, zapis i wczytanie w kroku wezwania: hash jednostek i pozycje radiowozów po 120 i 600 krokach równe grze ciągłej, ziarna 3, 404 i trzecie. Test poniżej 50% limitu czasu (ADR-0083; jeśli buduje miasto, `beforeAll(buildCity, CITY_BUILD_MS)`).
- Złoty hash w `determinism.test.ts`: nie aktualizuj, zgłoś liczbę i powód, jeśli się zmienia.
- Bramki z worktree: `pnpm test:related`, `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:rerun sim` (i persistence, jeśli dotykasz) przez /home/user/bin/seki-heavy z wystarczającym limitem czasu, code-health. Plik w `changelog.d`, jeśli widoczne dla gracza.
- Tylko nowe commity, bez amend/reset. Nie pushujesz. Nie kończ, dopóki każda bramka nie da wyniku.
- Gałąź `fix/g1211-zapis-wezwania` od origin/main. Raport: `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1211-raport.md` (przyczyna, dowód pada/przechodzi, wzorzec i różnice, skutki uboczne, polecenia rejestru). Odpowiedź krótko po polsku, bez myślników em.
