## Co
Strażniki po wtopach z 20.12 (G domknięte za wcześnie przy #1932, cztery glitche zostawione „w PR #1903” na 11 h, tablica nieodświeżana w nocy przez 6,5 h).
- `after-merge` bierze numery G tylko z nawiasu na końcu tytułu i z linii „Naprawia:” w opisie; samo wspomnienie G w treści nie archiwizuje wpisu.
- Po archiwizacji `after-merge` szuka wpisów ze statusem „w PR #N” scalonego PR-a, które zostały w rejestrze: wypisuje je na stderr i kończy się kodem 11.
- `round` pokazuje sekcję „zaległe »w PR«” (statusy wskazujące zamknięte PR-y), najwyżej 5 linii na stdout, całość w `--out`.
- W trybie nocnym `night.sh` dopisuje krok tablicy, a `after-merge` z `--registry` sam włącza `--board`; nowa flaga `--no-board`.
- Dokumentacja: `orkiestracja.md`, lekcja „20.12, after-merge i tablica” z nazwą strażnika, pomoc skrócona.

## Dowód
- Każdy nowy test pada bez swojej zmiany i przechodzi z nią (kod 11, tylko nawias i „Naprawia:”, sekcja zaległych w `round`, auto `--board` w nocy).
- Mutacje: 12 z 12 padają (m.in. limit linii ×0,5 i ×3, brak kodu 11, brak auto `--board`).
- `pnpm gates`: OK. Nowe testy trwają do 1,9 s.

## Poza zakresem
`refresh-board.py` i `abandoned.sh` nadal biorą G z tytułu i pierwszej sekcji opisu.

Zmiana tylko w `tools/orkiestracja` i dokumentacji, bez weryfikatora (zasada dla zmian narzędzi).
