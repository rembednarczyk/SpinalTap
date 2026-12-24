## Co
Strażnik main-check (polecenie użytkownika 20.12): po scaleniu PR-a uruchamia testy powiązane na nowym main dla plików pakietów zmienionych przez ten PR. Ma łapać konflikty znaczeniowe dwóch zielonych PR-ów, takie jak #1963 i #1970, przez które main był czerwony.
- `pnpm main-check [--dry-run] <sha>`: pliki `packages/**` z commita scalenia, `test:related` w osobnym worktree odłączonym na sha (`MAIN_CHECK_DIR`, nigdy katalog orkiestratora), jedna linia wyniku.
  - Kody: 0 zielone albo pominięte, 1 przygotowanie, 2 zły argument, 12 czerwone, 13 przekroczony czas (limit 1200 s).
- `after-merge`: krok 7 po tablicy, sha z linii merge-pr. `--no-main-check` wyłącza krok, `--dry-run` tylko wypisuje komendę. Kod 12 ma pierwszeństwo przed 11.
- Lekcja orkiestratora i ściąga narzędzi (`pnpm narzedzia --zapisz`).

## Dowód
- `main-check.test.ts`: 9 testów padają bez zmiany i przechodzą z nią.
- Mutacje 12/12 (robotnicy, limit, długość sha, kod 124, filtr `packages/`, kolejność 11 i 12, krok domyślnie wyłączony).
- Prawdziwy przebieg na 76b64148: zielone w 59 s. Commit samej dokumentacji: „pominięto”.
- Bramki 7/7.
- Nie sprawdzone: czerwony wynik na prawdziwym repo. Ryzyko: after-merge czeka na testy do 20 min.
