# bash k.sh plik.vrm wyjscie zestaw...
cd /home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/character-preview/src
cp /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/kadry.ts ./e6-kadry.tmp.ts
for z in "${@:3}"; do /home/user/bin/seki-heavy timeout 300 node e6-kadry.tmp.ts $1 $2-$z.png $z 2>&1 | tail -3; done
rm -f ./e6-kadry.tmp.ts
