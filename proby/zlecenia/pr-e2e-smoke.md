## Co

Naprawa regresji czasu e2e po #1736 (dialog kwestiami). Test smoke „title → new game → dialogue → quicksave” trwał w medianie 60 s zamiast 31 s przy limicie 90 s i padał w około co trzecim jobie grupy 2.

- `e2e/helpers.ts`: `sayAll` czekał po każdym kliknięciu „Dalej” na klatkę. W SwiftShaderze klatka Lublina trwa 1–2 s. Teraz helper klika w jednym zadaniu, z mikrozadaniem między kliknięciami. Liczba kliknięć jest bez zmian.
- `packages/ui/src/glitch/ui-glitch.ts`: błąd gry odsłonięty przez szybkie kliknięcia. `glitch()` dokładał nowy błysk do trwającego (`composite: "add"`). Przy 8 pominięciach w jednej klatce warstwa rozmowy dostawała 16 cieni, a dwie klatki trwały po 133 s. Teraz nowy błysk zastępuje trwający. Może to trafić także gracza, który szybko stuka na słabym telefonie. Test jest w `packages/ui/test/ui-glitch.test.tsx`.
- `playwright.config.ts`: wait-window przechodzi do grupy 1, żeby grupa 2 miała zapas także z ponowieniem testu. `--list` daje 18, 7, 15 i 15 testów, razem 55.
- Wpis w dzienniku zmian: `changelog.d/2026-12-14-glitch-bez-nakladania.md`.

## Sprawdzone

- `pnpm dowod`: test glitcha pada bez poprawki i przechodzi z nią.
- `pnpm gates`: zielone, 7/7. Złote hashe, migawka i budżety bez zmian.
- Lokalnie suma `sayAll` w smoke spadła z 43,0 s do 25–27 s, a w klinice z 31,4 s do 21,2 s.

## Czego nie sprawdzono

- Czasów grup na CI.
- Speców touch, dialogue-fit i ui-scale lokalnie.
