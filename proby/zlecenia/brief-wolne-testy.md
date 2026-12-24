# Brief: rozbicie dwóch wolnych testów sim (glitch-fixer, QA)

Gałąź: test/wolne-testy-raid-police. Tylko nowe commity, bez amend/reset. Nie pushuj. Testy z korzenia worktree, `pnpm exec` (bez npx). Nie zmieniaj gałęzi w innych worktree. Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”. Raport do 2000 znaków.

## Problem
W CI (1-5× wolniej niż lokalnie) dwa testy podchodzą pod limit 20 s i dają czerwone joby niezwiązane z PR-ami:
- `packages/sim/test/contract-raid.test.ts:117`, przypadek raid_east (`it.each` po raid_north i raid_east): 20,5 s na #1711;
- `packages/sim/test/police-call.test.ts:137` „the patrol nearest drives there…” (pętla po ziarnach [3, 5, 9]): 15-18 s na main.

## Cel
Rozbij jak w #1712 (`hover-lublin`, G-1158: `it.each` po przypadkach, każdy z osobna mieści się w ≤ 50% limitu w tempie main). Ta sama treść asercji, te same ziarna, zero luzowania testów, bez podnoszenia limitów i bez wyjątków `tools/test-time`. Jeśli przypadek ma wspólny kosztowny start (np. `runs` w Map dzielone między `it`), zachowaj poprawność przy uruchomieniu pojedynczego przypadku (`-t`).

## Dowód
- Czasy przed i po (lokalnie, kilka biegów), każdy przypadek ≤ 50% limitu przy CI ok. 2,5× wolniejszym od lokalnego.
- Złoty hash bez zmian. `pnpm gates --pkgs sim --skip test:rerun`.
- Mutacja: zmiana oczekiwanego etapu albo ziarna w jednym przypadku nadal pada.
