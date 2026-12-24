## Co
Podział god objectów, krok H9a (`docs/plany/god-object-hunt-22-12.md`, kolejność zatwierdzona przez użytkownika 22.12). Bez zmiany zachowania.

To, na co Seki patrzy, i otwartą rozmowę zmieniało w symulacji dziewięć plików, każdy po swojemu. Teraz robi to w 15 miejscach `packages/sim/src/world/focus.ts` (opis commita c8e87e0f podaje omyłkowo 17): `setFocus`, `clearFocus`, `openTalk`, `closeTalk`. Test w `tools/code-health` nie pozwala pisać tych pól gdzie indziej. Jeden opisany wyjątek to `threaten`; zniknie w etapie 3 ADR-0136.

## Sprawdzone
- Test stanu czterech pól i zdarzeń HUD powstał na kodzie sprzed zmiany i przechodzi bez zmian po niej.
- Mutacje 15/15, złote hashe bez zmian, `pnpm gates` 7/7 przed scaleniem main.
- Po scaleniu z #2006 (trzy konflikty w kinie i metrze): typy oraz 44 testy, w tym strażnik i złoty hash.

## Niesprawdzone
- Pełne testy pakietów i e2e; sprawdza je CI.
- Aplikacja dalej pisze te pola w dwóch miejscach (budzenie i pętla sesji). To następny krok.
- Dwa starsze błędy przerwanej rozmowy (G-1979, G-1980) zostają bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
