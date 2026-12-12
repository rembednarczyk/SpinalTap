# Krok: zrzuty i zmiana wyglądu

Sekcja kroku zasad agentów (rdzeń: `docs/agenci-zasady.md`). Czytasz ją, gdy zmieniasz wygląd albo robisz zrzuty z gry.

- Zmiana wyglądu: najpierw zrzut jednego kadru (sprawdza ścieżki, port i ustawienia), dopiero potem pełny przebieg.
- Zmiana wyglądu: zrzuty przed i po, które oglądasz (spec `e2e/glitch-shots.spec.ts`, `SHOTS`, `GLITCH_SPOTS` jako `[[nazwa,x,z,yaw,pitch]]`, `SHOT_HOUR=13`). Zrzuty, które trafią do użytkownika, rób z modelami postaci (`SHOT_MODELS=on`, także przez `pnpm shots:compare`); bez modeli (`models=off`) Seki i ludzie są proceduralnymi bryłami, a gra wygląda inaczej niż u gracza. Bez modeli zostają tylko pomiary i migawki testów. Zmiana NPR: migawka `--update-snapshots=all`, nową oglądasz przed commitem.
- `pnpm shots:compare <ref-przed> <ref-po> <punkty.json> [--hour 13|--night] --work /tmp/claude-0/-home-user-SpinalTap/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad` daje pary zrzutów, siatkę i liczby (zmienione piksele, przepalenie).
- Po scaleniu #580 `shots:compare` bierze zrzuty zatwierdzonego refa (np. `origin/main`) z pamięci w `<work>/cache`, więc w kolejnej rundzie podawaj to samo `--work`.
- `shots:compare` i `pnpm e2e` to ciężkie zadania: idą przez `seki-heavy` (`docs/agenci-kroki/bramki.md`).
