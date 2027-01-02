cd /home/user/SpinalTap/.claude/worktrees/e14b; W=/root/wzor-seki/e14b/po-poprawkach
for n in "$@"; do /home/user/bin/seki-heavy timeout 400 node tools/character-preview/src/podglad.ts $W/$n.vrm --out $W/orto-$n --arkusze orto --skala 1.04 --bez-raportu 2>&1 | tail -2; done
echo KONIEC
