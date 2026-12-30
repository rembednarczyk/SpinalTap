S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/narzedzia-mut
for w in z bez z bez; do
  if [ $w = bez ]; then export NARZMUT_X=--fsModuleCache=false; else export NARZMUT_X=--fsModuleCache=true; fi
  node tools/dowod/src/mutate.ts $S/narzmut-koszt.json --out $S/narzmut-koszt-$w > $S/narzmut-koszt-$w.log 2>&1; echo "$w $(grep -E '^czas|^\| [0-9]' $S/narzmut-koszt-$w.log | awk -F'|' '{printf "%s ", $8?$8:$0}')"
done
