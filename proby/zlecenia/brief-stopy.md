# Paczka stóp i przejść: G-2061, G-2057, G-2058, G-2059, G-2060, G-2062, G-2063, G-2065
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Wpisy: python3 -I tools/rejestry/rej.py show G-NNN (na gałęzi rejestr-1374: git show origin/rejestr-1374:docs/glitches.md).
Gałąź fix/stopy-na-ziemi, worktree /home/user/SpinalTap/.claude/worktrees/stopy od origin/main (ma #2057). Najpierw pnpm install --offline --frozen-lockfile.
Jeden commit, test i dowód na glitch. Kolejność: G-2061 (gracz widzi go stale), G-2057, G-2058, G-2062, G-2059, G-2060, G-2063, G-2065.
## G-2061, najważniejszy
Po #2057 klipy stania mężczyzn stoją na kostce, a sztywny przód buta wchodzi pod podłogę do 9,1 cm (Tetsu z karty E3c), z bronią do 7,9 (ganger), Seki z karabinem 5,3. `levelToes` (toes-up.ts) działa tylko za niską osłoną. Rozciągnij to na stanie, celowanie, postawę pięści, chód i bieg tam, gdzie stopa stoi; w kroku pięta i palce mają nadal pracować.
Cel mierzony na siatce buta, nie na kostce: w staniu najniższy punkt od -1,0 do +0,5 cm od podłogi dla całej obsady z manifestu i 7 klipów postoju, bez broni, z pistoletem i karabinem, z celowaniem i bez. Podeszwa w pliku modelu może być inna niż stała w kodzie: policz ją z siatki przy wczytaniu, tanio, raz na model. Poza nogami postać się nie zmienia (kolana mogą do 1 cm).
Ruch bez skoków: staw najwyżej 15 cm na klatkę, stopa w podporze nie ślizga się bardziej niż dziś.
Koszt: telefon ogranicza procesor (ADR-0079), więc bez nowych przejść po siatce na klatkę i bez alokacji; podaj czas pozowania przed i po (mediana par), najwyżej +2%.
## Pozostałe
Miary i granice weź z wpisów. Cele: stopa w podporze -1 do +1,5 cm, przejście bez skoku ponad 15 cm na klatkę, głowa strzelca za wysoką osłoną do 20 stopni od celu, pochylenie głowy za niską z progiem w obie strony.
Jeśli któryś okaże się nieodtwarzalny albo zahacza o decyzję o wyglądzie, opisz to w raporcie i idź dalej.
## Bramki i wynik
pnpm dowod dla paczki, mutacje w docs/mutacje/stopy.json w obie strony, raz pnpm gates. Migawki e2e, które się zmienią (w3-cover i inne z postaciami), obejrzyj i odśwież, próg bez zmian; najwyżej jeden spec e2e naraz. Złoty hash, zapis i symulacja bez zmian.
Arkusze przed i po w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopy/ (zbliżenia butów z linią podłogi: ganger, kaito, mori, civilian, base-female, Seki; stanie, broń, chód; osobno przejścia). changelog.d po polsku. PR: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-stopy.md, pierwsza linia „Naprawia: …” tylko z naprawionymi ID. Raport do 1500 znaków.
## Kolizje
W toku: osiłek i zaczepka „Taunt” (osilek: fist-clips.ts, melee-clips.ts, hebi_thug), cień (odch-cien: npr/moon-shadow.ts, shadow-maps.ts), spring-bones.ts (PR #2061), tools/blender/characters (PR #2059). W plikach walki rób zmiany małe.
