## Co
Oszczędność tokenów po nocy 19/20.12 (decyzja użytkownika 20.12, „Tak wykonaj”).
- `pnpm mutate --auto-progi [--lista] [--max N] [--testy …] [--base …]`: mutacje ×0,5 i ×3 każdej stałej liczbowej dodanej albo zmienionej w diffie i stałej użytej w zmienionej linii (próg, któremu zmiana podmienia wejście). Plik mutacji opcjonalny; mutacja automatyczna, która przechodzi, daje kod 1 i linię „próg NAZWA (plik) bez testu z jednej strony”. 6 z 9 odrzuceń weryfikatora tej nocy to progi sprawdzone z jednej strony.
- `pnpm round`: na stdout tylko porzucone gałęzie z ostatnim commitem < 24 h (`ORKIESTRACJA_SWIEZE_H`) i glitche, reszta liczbą, pełna lista w `--out`.
- Raport agenta do orkiestratora najwyżej 1,5 tys. znaków (było 2,5 tys.): definicje ról, rdzeń, `brief.py`.
- Drobna poprawka po NIE PRZYJĘTE idzie do nowego agenta z wąskim briefem (wznowienia kosztowały 100–175 tys. tokenów); `brief.py` odmawia briefu autora bez pola `kolizje` (`git merge-tree` z otwartymi PR-ami) i dokłada regułę osobnej sekcji „Wykonanie” w ADR-ze. Lekcja ze strażnikami w `lekcje-orkiestratora.md`.

## Dowód
- `tools/dowod`: 32 testy (było 22), fixture z dwoma commitami: stała dodana, stała niezmieniona użyta w zmienionej linii, stała nieużyta, stała już w pliku mutacji, plik testu; wartości ×0,5 i ×3 dla całkowitej, ułamkowej, ujemnej, ±1 i 0. Narzędzie puszczone na własnej zmianie: `AUTO_MAX_DEFAULT` 2/2 padają.
- `tools/orkiestracja/test/round.test.ts`: gałęzie 3, 20 i 48 h; mutacje progu 24 → 12 i 72 padają.
- `tools/brief`: brief autora bez `kolizje` odrzucony, sekcja „Kolizje z otwartymi PR-ami” i reguła „Wykonanie” w briefie.
- `pnpm gates --pkgs tools`: 7/7.

## Uwagi
- PR narzędzi orkiestracji ponad limit 5 otwartych PR-ów, jak PR skryptów 19.12; zmiana tylko w `tools/`, `docs/` i `.claude/agents/`.
