# Brief: ADR-0121 E2, sonda kontekstu `tools/kontekst`

Rola: feature-builder, pakiet tools (Infra). Gałąź `docs/adr0121-e2-kontekst` od `origin/main`. Raport (do 2,5 tys. znaków) do orkiestratora, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0121-e2-raport.md`.

## Cel
Narzędzie `tools/kontekst/` (Python, tylko biblioteka standardowa, uruchamiane `python3 -I`), które czyta transkrypt jednego agenta tej sesji i drukuje zwięzły raport. Specyfikacja: `docs/adr/0121-kontekst-agentow-i-sesji.md`, sekcja „(e) Sonda kontekstu jako narzędzie” (ok. linie 264-276) i wiersz „E2 (e)” w „Etapach”. Reszty ADR-u nie czytaj.

Wyjście dla jednego agenta (`python3 -I tools/kontekst/kontekst.py <agentId albo ścieżka .jsonl>`):
- typ agenta (z `<id>.meta.json`, pole `agentType`), liczba tur, tokeny przetworzone (input + cache_creation + cache_read + output) i po wagach (podaj wagi w README; przyjmij wagi z `tokeny/analiza.py` albo `opt.py`, jeśli tam są);
- czytane na starcie: kontekst w chwili pierwszej edycji pliku w repo, pierwszego testu albo bramki, albo pierwszej sondy, minus kontekst pierwszej tury (definicja w ADR, sekcja „Skąd kontekst agentów”, ok. linie 47-90; reguły rozpoznania kroku są w `tokeny/zbior.py` i `tokeny/start.py`);
- 5 największych źródeł kosztu skumulowanego (tokeny wyniku razy liczba późniejszych tur do końca albo do kompakcji), z nazwą pliku albo polecenia;
- tury czekania (`sleep`, pętle `until/while`, `sleep; tail/cat`), wyniki narzędzi ponad 10 tys. tokenów (przelicznik znaków na tokeny z ADR: wyniki poleceń ok. 2,0);
- linia „Kontekst: …” z flagami, gdy zajdzie którykolwiek z czterech progów z ADR: start ponad budżet roli (20 tys. change-verifier, topography-curator, source-scout; 30 tys. glitch-fixer, feature-builder, glitch-hunter; 40 tys. lublin-rozrost; budżety są w sekcji „Wejścia” w `.claude/agents/<typ>.md`, czytaj je stamtąd, a gdy brak, pomiń flagę), wynik ponad 10 tys., ponad 5 tur czekania, ten sam plik przeczytany w całości więcej niż 2 razy. Bez progów: „Kontekst: w normie”.
- Tryb zbiorczy `--ostatnie N` (N ostatnich zakończonych agentów, mediany na typ), potrzebny do miary E1 po ok. 20 agentach.

Domyślny katalog transkryptów: `/root/.claude/projects/-home-user/<sesja>/subagents`. Nie wpisuj na sztywno identyfikatora sesji: przyjmij `--katalog` i zmienną środowiskową, a domyślnie najnowszy katalog `subagents` w `~/.claude/projects/*/*/`.

## Wejścia
- Wczytaj: wskazane sekcje ADR-0121; skrypty pomiaru poza repo `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/tokeny/zbior.py`, `start.py`, `analiza.py`, `opt.py` (to z nich składasz narzędzie; nie czytaj `agenci.json`, `glowna.json`, `wyniki.txt`, bo są duże); jeden mały transkrypt jako przykład formatu (wybierz najmniejszy `agent-*.jsonl` z katalogu `subagents`, `ls -S | tail`); `docs/agenci-kroki/kontekst.md` (tu dopisujesz instrukcję użycia).
- Wzór testu narzędzia w Pythonie wołanego z vitest: testy narzędzi to `tools/*/test/**/*.test.ts` (projekt „shared” w `vitest.config.ts`); znajdź istniejący test, który woła `python3` przez `execFileSync`, albo napisz taki.
- Nie wczytuj: całych transkryptów większych niż 200 KB (do testów użyj `head`, `jq -c` na wybranych liniach), plików JSON w `tokeny/`, reszty ADR-0121, rejestrów.

## Wzorzec
Sonda telemetryczna nad logiem (profilowanie po fakcie, jak `pnpm car:probe` i `pnpm tiles:measure` z OPT-2 i OPT-3): czyta zapis i liczy, nie ingeruje w pracę. Różnica: źródłem jest transkrypt harnessu, a jego format nie jest publicznym kontraktem, więc test idzie na małym pliku wzorcowym.

## Wymagania
- Plik wzorcowy testu w `tools/kontekst/test/fixtures/`: syntetyczny albo przycięty i zanonimizowany (bez ścieżek do danych użytkownika, bez treści briefów, bez adresu e-mail; zamień treść na krótkie stuby, zostaw strukturę i liczby `usage`). Do 30 KB.
- Test vitest (`tools/kontekst/test/kontekst.test.ts`) woła narzędzie na pliku wzorcowym i sprawdza liczby (tury, czytane na starcie, top źródło, flagi). Dodaj drugi przypadek, w którym każdy z czterech progów się zapala, i sprawdź, że przy wartości tuż pod progiem flaga nie występuje (zasada progów z 12.12: test pada przy poszerzeniu progu i przy usunięciu strażnika).
- `tools/kontekst/README.md`: użycie, definicje (tury, po wagach, czytane na starcie, koszt skumulowany), przelicznik i jego niepewność, co robić, gdy format transkryptu się zmieni.
- Skrypt `pnpm kontekst` w `package.json` (`python3 -I tools/kontekst/kontekst.py`).
- Plik do 500 linii, funkcja do 120 (ADR-0031 dotyczy też tools). Bez zależności spoza stdlib.
- Uruchom narzędzie na 3 prawdziwych agentach z katalogu sesji (jednym z każdego budżetu) i wklej wynik do pliku raportu. Porównaj liczbę tur i tokeny jednego z nich z `tokeny/wyniki.txt` (grep po agentId), różnica powinna być zerowa albo wyjaśniona.
- W `docs/agenci-kroki/kontekst.md` krótka instrukcja dla orkiestratora: kiedy uruchamia sondę (po każdym hand-backu) i jak czyta flagi. W ADR-0121 dopisz w „Etapach” pod E2 akapit „Zrobione (12.12): …” jak przy E1.

## Zasady
- Tylko nowe commity, bez amend i reset. Conventional Commits po polsku ze stopką z `docs/agenci-zasady.md`. Nie pushujesz.
- Bez npx, używaj `pnpm exec`. Testy uruchamiaj z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0121-e2-gates --pkgs tools` (zajrzyj do `docs/agenci-kroki/bramki.md`, jeśli `--pkgs tools` nie istnieje, i dobierz właściwe), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Limit zakresu ok. 25 plików.
- Zmiana nie jest widoczna dla gracza: bez `changelog.d`.
