# Brief: ADR-0119 „Zasada śmierci postaci i ciał” (plan E1–E6, projekt E1)

Repo: /home/user/SpinalTap, własny worktree, gałąź `docs/adr-0119-smierc-i-ciala` od origin/main. Tylko dokumentacja (ADR i ewentualnie link w README ADR-ów i backlogu). Kodu nie zmieniasz. Nie pushujesz. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr-smierci-raport.md.

## Źródła
- `docs/decyzje.md` pozycja „Zasada śmierci postaci i ciał (6.12, zmienia ADR-0075 decyzja 3)”: sześć punktów użytkownika i odczytanie. To jest wymaganie; nie zmieniaj liczb użytkownika (45 m, ok. 10 ciał walki ulicznej, 24–32 w puli rejonu).
- `docs/backlog.md` „Następne” pozycja 6: stan dziś i proponowane etapy E1–E6.
- ADR-0065, ADR-0075 (zwłoki, ragdoll, decyzja 3, §4–§5 limity renderera), ADR-0118 (potrącenia, `fatal`), ADR-0114/0115 (chunk/kafel, `dormant`, zapis per kafel), ADR-0046 (testy), ADR-0031 (rozmiary).
- Kod (tylko czytasz): `packages/sim` `death-system`, `corpseOf`, `dropLoot`, `LOOT_LIFETIME_SECONDS`, przechowywanie `dormant`, zapis (`packages/persistence`, `SAVE_SCHEMA_VERSION`, `migrations.ts`), renderer ciał `packages/engine/src/renderer/character-deaths.ts`.

## Co ma być w ADR
1. Kontekst: stan dziś z odnośnikami do plików i liczb (zmierz w kodzie, nie przepisuj z backlogu bez sprawdzenia).
2. Decyzja: model ciała w symulacji (byt zwłok i jego komponenty, przyczyna śmierci, flaga „ogłuszony”, przeszukany, wyjątek fabularny/wystrój), gdzie żyje (chunk/kafel, zapis per kafel), relacja do renderera (limity renderera spójne z limitami sim).
3. Wzorce z nazwą i źródłem: Object Pool z wypieraniem najstarszych (Game Programming Patterns), limity ciał w grach z otwartym światem (np. Cyberpunk 2077 i podobne, jeśli umiesz podać źródło; inaczej napisz wprost, że to praktyka bez źródła), trwałość per chunk jak `dormant`, Dirty Flag/Event Queue jeśli używane. Czym się różnimy i dlaczego.
4. Plan etapów E1–E6 w tabeli: pakiety, zakres, test (pada bez), wpływ na zapis i złoty hash, zależności, ryzyka. Każda zmiana sim/zapisu to osobny PR z change-verifier.
5. E1 szczegółowo, gotowe do zlecenia jednemu agentowi: ciało w symulacji po każdej śmierci (walka, potrącenie z ADR-0118 `fatal`, upadek, eksplozja jeśli istnieją), w tym zmiana `death-system` (dziś usuwa byt), co z `corpseOf` dziś; zapis: nowe pola, `SAVE_SCHEMA_VERSION` + migracja z testem; złoty hash podłogi testowej (czy zmieni się i dlaczego); świadkowie/straż znajdują ciało (czy to E1 czy później); budżet: ile ciał może narosnąć przed E2 (limit tymczasowy, żeby E1 sam nie psuł wydajności); testy sesji bez renderera.
6. Otwarte pytania do użytkownika (tylko te, których nie da się rozstrzygnąć z decyzji): krótko, z proponowaną odpowiedzią.

Format jak inne ADR-y w `docs/adr/` (sprawdź numer: następny wolny po 0118; jeśli zajęty, weź kolejny), po polsku, wprost, bez myślników em, bez antytezy kontrastowej. Dodaj wiersz w `docs/adr/README.md`, jeśli ADR-y są tam wymienione. W backlogu pozycja 6: dopisek „ADR-0119 (#PR), dalej E1”.

## Commity
Conventional Commits po polsku (`docs(adr): …`); stopka:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push, gołe `git stash`. Nie pushuj.

## Raport
Gałąź, SHA, streszczenie ADR (etapy w punktach), pytania do użytkownika, czego nie sprawdzono.
