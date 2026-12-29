# G-2195, G-2194, G-2193: reszta po ciałach (#2172)
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/ciala2, gałąź fix/ciala-reszta z origin/main (z #2172 w środku). Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2195` (tylko odczyt). Wzory sond: S/ciala3, S/v3-ciala (nie w repo). Kod: `packages/engine/src/renderer/{character-deaths,death-reach,wall-probe,character-views}.ts`, `clips/{death-clips,death-feet,knockdown-clips,ground}.ts`; zwłoki w symulacji w `packages/sim`. Praca LEKKA.

## Osobny commit i test na wpis, w tej kolejności; najpierw odtwórz na bazie
1. **G-2195 (S3)** NPC zabity w skoku albo na drabinie: rysunek spada na ziemię (G-481), byt w symulacji zostaje w powietrzu, więc przeszukanie, podniesienie, ukrycie i zauważenie ciała liczą od złego miejsca. Ciało ma opaść na najbliższe podłoże pod sobą (dach, pomost, piętro, nie zawsze ulica) i tam zostać, także po zapisie i wczytaniu oraz po powrocie kafla. Bez zmiany schematu zapisu; gdy bez niej się nie da, przerwij i opisz. Obraz i symulacja mają się zgadzać do 0,1 m.
2. **G-2194 (S3)** Śmierć leżącego albo wstającego po powaleniu nie omija ścian: ta sama sonda co w G-1152, bez drugiej kopii reguły.
3. **G-2193 (S3)** Skóra leżącego na twarzy do 8,8 cm w ziemi (Mori, Tetsu), 10,8 (Kurosawa), 15 (spódnica Hany). Cel: skóra najwyżej 3 cm w ziemi, a nic nie wisi wyżej niż 3 cm; leżący zabity i leżący ogłuszony. Upadku nie przeprojektowujesz: poprawiasz tylko położenie leżącego. Spódnica: zmierz osobno; gdy nie wyjdzie prostą zmianą, zostaw z pomiarem.

## Warunki
Ruchu rąk nie zmieniasz (wymaga zgody użytkownika). Upadki z #2172 zostają: dłonie do 0,25 s i odstęp nóg nie gorsze o więcej niż 5 mm. Trzymania stóp w upadku (G-1153) nie próbuj, odpadło w #2172. Złote ślady zmieniasz ręcznie tylko przez G-2195, z przyczyną w commicie. Uwaga na zdarzenia nazwane w ponad 20 plikach testów. Każdy test do 50 % limitu, pętle jako `it.each`.

## Dowód
Test każdego wpisu pada bez poprawki. Pomiar przed i po na co najmniej 8 postaciach w tabeli. Mutacje docs/mutacje/ciala-reszta.json razem z `--auto-linie` i `--auto-progi`, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-ciala2.md: pierwszy wiersz „Naprawia: G-…” tylko domknięte (częściowe w osobnym akapicie „Część G-…”); plik w changelog.d nie obiecuje więcej, niż zmierzono. Podglądu użyj z areny (S/podglad-zywo.md), nie z pełnej serii zdjęć.

## Kolizje
`kraweznik` (#2175) zmienia policję w `packages/sim/src/world`; `plecak` (#2174) i `koi` nie ruszają śmierci. Rejestru nie edytujesz; znaleziska poboczne w raporcie.
