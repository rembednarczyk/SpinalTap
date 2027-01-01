S=/tmp/claude-0/s/999399459739/scratchpad; C=/home/user/SpinalTap/.claude/worktrees/przewrot/packages/engine/src/renderer
v() { f=$C/$2; cp $f $S/przewrot-var-bak; sed -i "$3" $f; echo "== $1 $(cmp -s $f $S/przewrot-var-bak && echo NIEZMIENIONE)"; bash $S/przewrot-run.sh przewrot-v.txt probe | grep -v Tests; cp $S/przewrot-var-bak $f; }
v base clips/full-feet.ts ''
v 115 clips/full-feet.ts 's/last !== undefined \&\& last > ROLL_TIME - 0.1/last !== undefined/'
v 142 clips/full-feet.ts 's/ || rollAt(rig) === null || rig.dying/ || rig.dying/'
v 161 clips/full-feet.ts 's/rollAt(rig) !== null || calmLeft(rig) > 0/rollAt(rig) !== null/'
f=$C/ragdoll/ragdolls.ts; cp $f $S/przewrot-var-bak; sed -i '/this.caught.delete(rig);/d' $f; echo "== 178"; N=14 bash $S/przewrot-t.sh packages/engine/test/struck-cover.test.ts; cp $S/przewrot-var-bak $f
echo "== czysto"; N=8 bash $S/przewrot-t.sh packages/engine/test/struck-cover.test.ts
