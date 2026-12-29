# w.sh plik.vrm prefiks zestawy...
R=/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2
cd /home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/character-preview/src; cp $R/widok.ts r2-widok.tmp.ts
for z in "${@:3}"; do /home/user/bin/seki-heavy timeout 400 node r2-widok.tmp.ts $1 $R/$2-$z.png $z 2>&1 | tail -3; done; rm -f r2-widok.tmp.ts
