# Skoki ciała w osłonie i przy przerwanym przewrocie: G-2273, G-1387, G-1388
Zasady: S/brief-rules.md (S=/tmp/claude-0/s/999399459739/scratchpad). Baza origin/main. Treść: `awk "/^### G-2273 /{f=1;print;next} /^### /{f=0} f" docs/glitches.md` (tak samo G-1387 i G-1388).

Kolejność: najpierw ustal, co gracz dziś może zobaczyć. Wpisy G-1387 i G-1388 są z 17.12, gdy nic nie ustawiało `cover`; dziś osłona działa (arena `?arena=oslona`), a po drodze weszły pełny ruch (#2211) i ruch obsady (#2232). Jeżeli któregoś skoku już nie ma, pokaż to pomiarem i dodaj test, który go pilnuje, bez zmiany kodu.
1. **G-2273 (S3):** przewrót skończony przed czasem bez trafienia: głowa skacze ok. 1,05 m. Wypisz wszystkie drogi przerwania z kodu gry (auto, drabina, okno, skok, upadek z krawędzi, scena, wczytanie zapisu) i zmierz każdą. Daj krótkie przejście do następnej pozy (ok. 0,15-0,25 s). Wczytanie zapisu i teleport mają zostać natychmiastowe.
2. **G-1387 (S3):** zawrót `amount` w trakcie wejścia i wyjścia z osłony.
3. **G-1388 (S3):** zniknięcie `cover` przy `amount` 1.
Cel: biodra i głowa najwyżej 0,1 m na klatkę ponad ruch samej postaci, przy 30 i 60 kl./s, dla Seki, gangera i policjanta, pełny ruch i `?ruch=dawny`.

**Granice:** nie zmieniasz ułożenia rąk i dłoni w pozach ani wyglądu samych klipów osłony i przewrotu (na to potrzebna jest zgoda użytkownika); wolno tylko łagodzić przejścia. Bez zmian w sim, złotych śladach i zapisie. Dłonie i broń w przejściu nie wchodzą w ciało głębiej niż dziś.
**Dowód:** test, który pada na main, dla każdego glitcha osobny commit. Do tego krótki film z podglądu przed i po (przewrót przerwany, zawrót w osłonie) w S/pm/oslona-ruch/, bo ruch ocenia się na filmie.
**Kolizje:** seki-gra (tools/blender/characters/seki, renderer/loadout, spring-bones), graffiti (mapcity/decal-*), dostawy (sim, vehicle-models, vehicle-variants), cieniowanie (npr/toon-*). Nie ruszaj tych plików.
**Opis PR** do S/pr-oslona-ruch.md (ok. 1500 znaków), wpis w changelog.d/, mutacje docs/mutacje/oslona-ruch.json z `--auto-linie`.
