## Co się zmienia
- **„Zacznij w W-3” na ekranie nowej gry znowu działa (G-2317).** Przycisk kończył się komunikatem „Nie udało się zapisać”: zapis startowy powstaje na ekranie tytułowym i czytał wysokość gruntu na nabrzeżu, zanim wczytały się jego kafle. Teraz nie czyta mapy wcale, a na kafle czeka wczytanie, za ekranem ładowania, z ponowieniem. Zapis jest co do znaku taki sam jak nad całym miastem.
- **Kiosk metra mówi, że mapa przy stacji się nie wczytała.** Dotąd był sam dźwięk odmowy. Nowy tekst do zgody: „Mapa przy tej stacji się nie wczytała. Spróbuj jeszcze raz.” / “The map at that station did not load. Try again.”
- `__seki.teleport` w miejsce bez kafli przesuwa Seki od razu, gra stoi do ich przyjścia i dopiero wtedy stawia ją na gruncie. Dotąd rzucał błąd i nikt o kafle nie prosił.

## Dowód
`tiles-jump-session.test.ts` pada bez zmiany i przechodzi z nią (`pnpm dowod`). Start z ekranu tytułowego sprawdzony nad kaflami kliniki, nad kaflami nabrzeża i z kaflem, który nie przyszedł. Lista mutacji: `docs/mutacje/kafle-niewczytane.json`.

Schemat zapisu 70 i system kafli bez zmian.

## Czego nie sprawdzono
Przeglądarki i prawdziwego wolnego łącza: testy idą bez renderera, z kaflami z dysku.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
