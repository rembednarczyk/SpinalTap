# Paczka glitchy: scena uliczna przerwana ostrzałem (G-1979, G-1980)
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/scena, gałąź fix/przerwana-scena z origin/main 57d5fa88a. Praca LEKKA: tylko symulacja, bez przeglądarki, jeden proces vitest naraz.

- **G-1979 (S3):** `threaten` (`packages/sim/src/systems/combat-system.ts`) zamyka rozmowę, ale nie kończy sceny ulicznej: `street2.encounter` zostaje i blokuje następne sceny oraz drobne zdarzenia do najbliższego `end-dialogue`, którego aplikacja po przerwaniu nie wysyła.
- **G-1980 (S4):** `threaten` nie czyści `talkingTo`, a scena uliczna i mail z terminala otwierają się bez wskazania rozmówcy, więc poprzedni gra animację rozmowy.

Szukaj wspólnej przyczyny: przerwanie powinno kończyć rozmowę tą samą drogą co jej zwykły koniec (`endDialogue` w `world/story-commands.ts`), a nie osobną listą pól do czyszczenia. Sprawdź jednak, co zwykły koniec robi poza sprzątaniem (nagrody, flagi, zapamiętanie sceny jako obejrzanej, zdarzenia dla aplikacji): przerwana scena nie może ich dać, jeśli dziś ich nie daje. Ustal z kodu i ADR-ów, czy przerwana scena ma prawo wrócić później, i opisz wybór. Przejrzyj wszystkie inne drogi zamknięcia rozmowy bez `end-dialogue` (śmierć, aresztowanie, wejście do auta, odejście rozmówcy, podróż, wczytanie zapisu, śmierć rozmówcy) i napisz tabelę: droga, co zostaje dziś, co po zmianie. Osobny błąd innej przyczyny idzie do raportu, nie do poprawki.

## Dowód i warunki
1. Osobny commit na glitch, najpierw test, który pada (prawdziwa scena z gry, ostrzał w trakcie, potem następna scena i drobne zdarzenie rzeczywiście ruszają; mail z terminala i scena po przerwanej rozmowie nie mają rozmówcy). Testy z drugiej strony: zwykły koniec rozmowy bez zmian, ostrzał bez rozmowy nic nie zmienia.
2. Mutacje w docs/mutacje/przerwana-scena.json, `--ci` (S/mutacje-ci.md).
3. Zapis: czy `encounter` i `talkingTo` są w zapisie; zapis zrobiony tuż po przerwaniu wczytuje się bez zawieszonej sceny. Schemat zapisu bez zmian; gdyby musiał się zmienić, zatrzymaj się i opisz.
4. `determinism`, `police-unit-golden`, `traffic-golden` bez zmian.
5. Bramki: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`, raz, na końcu; do tego testy scen, rozmów, mikrozdarzeń i zapisu, które dotykają zmienionych plików (bramki biorą tylko 40 najbliższych).
6. Opis PR: S/pr-scena.md, bez nagłówka z tytułem, pierwszy wiersz „Naprawia: …”, stopka jak w S/pr-wsiadanie.md; plik w changelog.d.

## Kolizje
Otwarte PR-y: #2115 (car-boarding, takedown, on-foot), #2114 (ręce, engine), radiowóz (police-driver). Jeśli dotykasz `world/on-foot.ts` albo `takedown.ts`, napisz to. Rejestru nie edytujesz; znaleziska poboczne w raporcie. Maszyna ma mało wolnej pamięci: nie puszczaj równolegle typecheck i testów.
