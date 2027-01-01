S=/tmp/claude-0/s/999399459739/scratchpad; C=/home/user/SpinalTap/.claude/worktrees/przewrot/packages/engine/src/renderer/clips
v() { f=$C/$2; cp $f $S/przewrot-var-bak; sed -i "$3" $f; echo "== $1 $(cmp -s $f $S/przewrot-var-bak && echo NIEZMIENIONE)"; bash $S/przewrot-run.sh przewrot-v.txt probe | grep -v Tests; cp $S/przewrot-var-bak $f; }
v base full-feet.ts ''
v head05 full-feet.ts 's/^const HEAD = 0.045/const HEAD = 0.0225/'
v head3 full-feet.ts 's/^const HEAD = 0.045/const HEAD = 0.135/'
v 214true full-lean.ts 's/else if (fullClears(rig)) headOff/else headOff/'
v 212true full-lean.ts 's/const body = inLandingRoll(rig) ? /const body = true ? /'
v 87true air-clips.ts 's/return roll === null ? rollCrouch/return true ? rollCrouch/'
