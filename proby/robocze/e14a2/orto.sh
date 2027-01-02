cd /home/user/SpinalTap/.claude/worktrees/rysunek; W=/root/wzor-seki/e14a2
for n in "$@"; do /home/user/bin/seki-heavy timeout 400 node tools/character-preview/src/podglad-tmp.ts $W/$n.vrm --out $W/orto-$n --arkusze orto --skala 1.04 --bez-raportu 2>&1 | tail -3; done
