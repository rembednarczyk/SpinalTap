# Strój Seki dopasowany do ciała i stójka kurtki (ADR-0132 E14b2, G-2405), PR #2288
Najpierw `brief-rules.md` (ten sam katalog). Autor: orkiestrator, bez agentów, na prośbę użytkownika. Worktree `ubranie-do-ciala`, gałąź feat/adr0132-ubranie-do-ciala.
Opis, liczby i przyczyny: `docs/plany/seki-wzor-29-12.md`, sekcja „Strój dopasowany do ciała”; PR: `pr-stroj.md`.
## Przyjęte przez użytkownika
Krój („Nowa wersja tej Seki jest super”). Nie oceniać gustu. Kołnierz: życzenie „rozważmy dodanie stojącego? lub inaczej zaprojektowanego kołnierza tej kurtki który będzie się dobrze układał”; obraz przed/po wysłany, bez odpowiedzi.
## Zmiana
- `tools/blender/characters/seki/closer.py` (nowy krok budowy), `jacket.py` (`cut`, `settled`, `collared`, usunięte `hidden`), `garments/standcollar.py`.
- `packages/engine/src/renderer/cloth-room.ts`: `offCollar`, tkanina przy szyi nie ugina się pod ręką. Dotyczy WSZYSTKICH postaci i kurtek zakładanych na ubranie.
- Plik gry `seki.vrm`, KTX2, arkusz `podglad:postac --arkusze kolnierz`.
## Kolizje
#2286 (npr), #2279 (kucanie), upadki: inne pliki. Nie pushować.
