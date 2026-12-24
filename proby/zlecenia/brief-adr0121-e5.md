# Brief: ADR-0121 E5, generowany indeks rejestrów `rej.py index`

Rola: feature-builder (narzędzie `tools/rejestry` + dokumentacja). Gałąź `docs/adr0121-e5-indeks` od `origin/main`. Raport do orkiestratora do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0121-e5-raport.md`.

## Cel
`python3 -I tools/rejestry/rej.py index` zapisuje `docs/rejestry-indeks.md` (nagłówek „generowany, nie edytuj”) z sekcją „Teraz” na górze, statusy glitchy pochodzą ze zbioru zamkniętego, a każde polecenie zapisu `rej.py` przelicza indeks w tym samym commicie.

## Wejścia
- `docs/adr/0121-kontekst-agentow-i-sesji.md`: sekcja „(a) Generowany indeks rejestrów” (ok. linie 204-216), pytania 1 i 2 (ok. 315-326) i wiersz E5 w „Etapach”. Decyzje użytkownika: 1 (a), 2 (b) historia wpisów bez limitu. Reszty ADR-u nie czytaj.
- `tools/rejestry/rej.py` w całości (284 linie; opis poleceń w nagłówku).
- Formaty rejestrów: pierwsze ok. 60 linii i kilka wpisów grepem z `docs/glitches.md`, `docs/backlog.md` (sekcja „Następne”), `docs/decyzje.md`, `docs/topografia.md`. Rozkład statusów licz skryptem (np. `grep -o` pola statusu, `sort | uniq -c`), nie czytaj rejestrów w całości.
- Wzór testu narzędzia w Pythonie wołanego z vitest: testy narzędzi to `tools/*/test/**/*.test.ts` (projekt „shared” w `vitest.config.ts`).
- Nie wczytuj: archiwów (`*-archiwum.md`), całych rejestrów, innych ADR-ów.

## Zakres
1. `rej.py index`: jedna linia na pozycję. Glitch `G-NNNN · S3 · status · pakiet · tytuł` (tytuł do 80 znaków); backlog: pozycje „Następne”; decyzje: data i pogrubiony początek wpisu; topografia `T-NNN · gdzie · status`. Sekcja „Teraz”: glitche „w naprawie” i „w PR”, S1–S2 zgłoszone, „Następne” z backlogu, decyzje z ostatnich 7 dni (data odniesienia z argumentu albo z najnowszej daty w rejestrach, nie z zegara, żeby wynik był powtarzalny w teście).
2. Zbiór zamknięty statusów (np. zgłoszone, potwierdzone, w naprawie, w PR #N, częściowo, później, odłożone; dobierz na podstawie rozkładu). `g-status` odrzuca inne wartości z komunikatem, jakie są dozwolone.
3. Normalizacja ok. 486 wpisów jako idempotentne polecenie `rej.py normalize` w osobnym commicie, w którym jest tylko wynik tego polecenia. Powód: inni agenci dopisują teraz do rejestrów i przy konflikcie orkiestrator weźmie wersję z main i puści `normalize` jeszcze raz. Normalizacja zmienia tylko pierwsze słowo statusu, nie treść ani historię wpisu (decyzja 2 (b): historia bez limitu). Tabela odmian → status ze zbioru z liczbami w pliku raportu; wpisy, których nie da się jednoznacznie przypisać, zostaw i wypisz (nie zgaduj).
4. Każde polecenie zapisu (`g-new`, `g-status`, `g-note`, `t-new`, `t-append` i inne) przelicza indeks.
5. Test vitest w `tools/rejestry/test/`: na małych rejestrach wzorcowych sprawdza indeks i „Teraz”; `g-status` z wartością spoza zbioru pada; `normalize` jest idempotentne; test aktualności: `docs/rejestry-indeks.md` w repo równy wynikowi `rej.py index` na bieżących rejestrach.
6. `docs/agenci-kroki/rejestry.md`: zdanie o indeksie (generowany, nie edytuj, czytaj „Teraz”). W ADR-0121 w „Etapach” pod E5 dopisz „Zrobione (12.12): …” z liczbą wpisów znormalizowanych i rozmiarem „Teraz” (linie i ok. tokeny, 1,6 znaku na token).

## Uwagi
- Wzorzec: ICM, „indeksy generowane skryptem, nigdy ręcznie” (Van Clief, McDermott, arXiv:2603.16021). Różnica: indeks jest jednym plikiem nad istniejącymi rejestrami, a nie biblioteką plik-na-wpis (pytanie 1 (c) odrzucone).
- `CLAUDE.md` przepisuje teraz agent E4 („Start nowej sesji” z grepem do czasu E5). Nie zmieniaj `CLAUDE.md`. W raporcie podaj gotową linię, którą orkiestrator wstawi po scaleniu obu etapów (start sesji czyta „Teraz” z `docs/rejestry-indeks.md`).
- Inni agenci równolegle: E2 i E3 dopisują jedną linię do `docs/agenci-kroki/kontekst.md` i skrypty do `package.json`; E4 zmienia `CLAUDE.md`, `docs/agenci-zasady.md`, `orchestrator.md`, `tools/code-health`. Tych plików nie zmieniaj. Jeśli potrzebujesz skryptu `pnpm`, opisz go w raporcie zamiast dopisywać do `package.json`.
- Zmiennej `SEKI_HEAVY_MERGE` nie ustawiaj.

## Zasady
- Tylko nowe commity, bez amend i reset. Conventional Commits po polsku ze stopką z `docs/agenci-zasady.md`. Nie pushujesz.
- Bez npx, używaj `pnpm exec`. Testy uruchamiaj z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0121-e5-gates` z pakietami dobranymi według `docs/agenci-kroki/bramki.md` (zmiana w tools i docs), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Plik do 500 linii, funkcja do 120: jeśli `rej.py` przekroczy 500, wydziel indeks do osobnego modułu w `tools/rejestry/`.
- Limit zakresu ok. 25 plików. Kod gry bez zmian. Bez `changelog.d`.
