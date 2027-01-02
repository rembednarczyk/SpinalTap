cd /home/user/SpinalTap/.claude/worktrees/e14a; W=/root/wzor-seki/e14a
for n in stroj-przed stroj-po pod-po pod-przed; do
/home/user/bin/seki-heavy timeout 400 node tools/character-preview/src/podglad.ts $W/$n.vrm --out $W/orto-$n --arkusze orto --skala 1.04 --bez-raportu; echo "$n kod $?"; done
echo KONIEC
