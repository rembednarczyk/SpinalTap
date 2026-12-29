# Blask Neon Koi i szyldów: G-2244, G-2245, G-2246
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/blask, gałąź fix/blask-koi z origin/main. Praca LEKKA: obok trwają pomiary klatek, więc bez długich biegów, najwyżej jedna przeglądarka naraz, ciężkie polecenia przez seki-heavy.
Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2244` (tak samo 2245, 2246), rejestru nie edytuj.

## Zrób, każdy glitch osobnym commitem z testem, który pada bez poprawki
1. **G-2246:** `PropViews.despawn` zdejmuje siatkę z listy warstwy blasku (`removeIncludedOnlyMesh`), dla wszystkich szyldów i karpia. Test: pięć cykli `clear()` i odtworzenia, długość listy stała.
2. **G-2244:** rurki karpia nie świecą przez sufit baru. `updateGlow()` ma oceniać zasłonięcie także dla karpia (jak dla szyldu, klasa G-100). Z ulicy i z deptaka blask bez zmian. Kadr z wnętrza baru i z ulicy, przed i po, z `?look=full`.
3. **G-2245:** po przeskoku zegara (przycięta klatka, powrót z ponad 170 m) łuski dostają właściwy kolor od razu: `wave()` maluje blachę także przy wejściu prosto w lot. Test: skok z trwającej fali w środek lotu.
4. Przy okazji: test „goes through no house” w `koi-carp-flight.test.ts` mierzy prawdziwy odstęp ryby od ścian i okapów (dziś 1,06 m), tak żeby padał, gdy tor wejdzie w dom.

## Granice
Przelotu karpia nie zmieniaj (G-2241 zmienia prędkość przyjętą przez użytkownika i czeka na film). Bez `?look=full` obraz jak na main.
## Bramki i oddanie
Mutacje z `--auto-linie --base origin/main`, `pnpm gates` raz. Nie kończ, dopóki każda bramka nie da wyniku. Opis S/pr-blask-koi.md do 1500 znaków z linią „Naprawia: G-2244, G-2245, G-2246”. Wpis w changelog.d (gracz widzi pkt 2 i 3).
## Kolizje
`malunek-nadbudow` (ściany nadbudów, npr/*), `klatki` (flota aut, postacie, menu, meble ulic), `mori-gra`, `ruch`: ich plików nie ruszaj. PR #2198 zmienia npr/line-art, painted-ink, gpu-pacer.

## Stan na 29.12, 17:50 (najpierw to)
Poprzedni agent został zatrzymany, żeby zwolnić miejsce, nie z powodu błędu. W worktree są jego trzy commity (ae9723b0d G-2246, 4de744018 G-2244, bd54dfc12 G-2245) i niezapisane zmiany w packages/engine/test/{koi-carp-flight.test.ts,superstructure-load.ts} do punktu 4. Nie zaczynaj od nowa: obejrzyj je, dokończ punkt 4, potem dowód, mutacje, bramki i opis.
