# Arena mechanik, krok 3: osłona, auto, panel i link na telefon
S=/tmp/claude-0/s/999399459739/scratchpad. Zasady: S/brief-rules.md. Plan: S/plan-sandbox-razem.md, ADR-0144. Baza: origin/main po PR #2108 (krok 2). Worktree /home/user/SpinalTap/.claude/worktrees/arena3, gałąź feat/arena-3.
## Zakres
1. Sytuacje `oslona` (Seki i wróg za niską osłoną, wychylenie, strzał, trafienie) i `oslona-ranny` (wróg trafiony za osłoną), potem `auto` (wsiadanie, ruszenie, hamowanie, wysiadanie). `hebi_ganger` nie zauważa Seki bez flagi `met_fixer`: ustaw ją w danych sytuacji.
2. Prosty panel na stronie `?arena`: wybór sytuacji, godzina, zwolnione tempo, krok po klatce, dwie kamery. Teksty z i18n PL i EN albo wyłącznie identyfikatory, dotyk działa na telefonie 800x360. Pole `situations` w `ArenaApi` użyj w panelu albo usuń.
3. Adres do otwarcia na telefonie z zasadą, że gra zwykła strony nie ładuje.
4. Kadr `cios`: Hebi cały w każdej klatce (dziś ucięty w 0,90 s z boku i 1,15 s z przodu).
## Dowód
Paski nowych sytuacji obejrzane, test zgodności wywołań z sesją gry jak w kroku 2, rozmiar gry przed i po, mutacje na GitHubie, bramki raz, opis PR S/pr-arena-3.md. Budżetów nie podnoś.
Paski w S/arena3/. Pułapka z kroku 2: obraz nie jest powtarzalny co do piksela (oczy, sylwetka Hebi, pasy błysku), nie obiecuj tego w dokumentach.
