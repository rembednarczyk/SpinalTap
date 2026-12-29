# Pościg Tessen widzi zaparkowane auta, radiowóz nie pcha stojącej Seki: G-2225, G-2235
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/poscig, gałąź fix/poscig-parkujace z origin/main (cabd4013f). Praca LEKKA, bez przeglądarki.
Wpisy: w /home/user/SpinalTap/.claude/worktrees/rejestr-1374 `python3 -I tools/rejestry/rej.py show G-2225`, `show G-2235` (tylko czytasz).
Poprzednie prace: #2165, #2175, #2181, zlecenia S/brief-radiowoz{3,4,5}.md, narzędzia pomiaru S/rad7/pomiar.sh i mt.sh. Kod: `packages/sim/src/world/police-*.ts` (omijanie w police-beside.ts: goBy, besideSpeed, gapRound). VehicleHit w testach tylko przez `hitsOf(sim)` z `packages/sim/test/crash-pace-scene.ts`.

## Zrób, każde osobnym commitem z własnym testem
1. **G-2225.** Wpis powstał bez pomiaru, więc najpierw zmierz: pościg aut Tessena na ulicach z zaparkowanymi autami, co najmniej 10 miejsc i 3 ziarna: ile uderzeń w stojące auta, z jaką energią, ile pościgów staje. Gdy błąd się nie potwierdzi, oddaj liczby i nic nie zmieniaj. Gdy się potwierdzi, użyj omijania radiowozu (wspólny moduł, bez kopii). Pościg ma zostać tak samo groźny: czas dojścia do Seki nie gorszy niż dziś ponad rozrzut.
2. **G-2235.** Seki staje 1,5-2 m od punktu zawracania, gdy radiowóz już tam jest: wóz ma się zatrzymać i poczekać albo zawrócić obok, nie pchać. Cel: pchnięcie ponad 0,3 m najwyżej w 10 z 104 ustawień (dziś 55), dojazdów nie mniej niż dziś. Te same ustawienia co w kontroli #2181.
Po dwóch nieudanych podejściach do punktu oddaj to, co działa, i liczby. Nie rozszerzaj zakresu na G-2203, G-2224, G-2232-2234.

## Dowód i bramki
Pomiar przed i po na tych samych ziarnach, tabela w opisie. `police-unit-golden.test.ts`, `traffic-golden.test.ts` i złoty hash: zmiana ruchu radiowozu może je przesunąć; zmieniaj tylko ręcznie, z przyczyną w commicie, i wypisz to w raporcie. Czas kroku symulacji bez pogorszenia ponad 2 %. Testy do 5 s lokalnie. `pnpm dowod`, mutacje z `--auto-linie --base origin/main`, `pnpm gates` raz przez /home/user/bin/seki-heavy. Nie kończ, dopóki każda bramka nie da wyniku. Opis S/pr-poscig.md do 1500 znaków, linia „Naprawia: …” tylko dla domkniętych, reszta jako „część G-…”. Wpis w changelog.d.
## Kolizje
`klatki` (#2201: packages/sim/src/presentation/arrivals.ts, render-sync.ts), `alchemia`, `ruch`, `malunek-nadbudow`, `kreska-lod`: tych plików nie ruszaj.
