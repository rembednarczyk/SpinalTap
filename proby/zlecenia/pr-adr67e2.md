## Co
ADR-0067 etap 2, życie panoramy (bez nowych siatek i materiałów):
- spody 116 kładek (88 `near`, 28 `docks`) niosą w alfie koloru metry wzdłuż kładki; shader wież puszcza po nich dwa strumienie podów w przeciwnych kierunkach; ziarno z końców i wysokości kładki, bez nowych losowań (tabela układu bez zmian);
- 169 dodatkowych reklam megawież co 7–12 s bierze następny z trzech wzorów reklam panoramy (ADR-0063) i kolor z puli neonów; przed zmianą migają 2,5 Hz, przy ograniczeniu błysków nie migają (test na shaderze);
- telefon (`low`) bez zmian (pusty układ);
- `skyline-life.ts`, test `skyline-life.test.ts`, sekcja „Etap 2” w ADR-0067, `changelog.d/`.

## Sprawdzone
- `pnpm gates` 7/7; e2e `npr-perf` 14/14 lokalnie, migawka NPR bez zmian, draw calls w budżetach (`reference` 197/279, `krakowskie` 353/541, `phone-low` 208/239).
- Weryfikator: PRZYJĘTE (alfa koloru wcześniej nieużywana, bez blendingu; dowód 2/4 testów pada na starym `skyline.ts`; zrzuty bez artefaktów).

## Niesprawdzone
- Ruch w czasie (zrzuty to klatki), prawdziwe GPU i telefon, wygląd w dzień.
