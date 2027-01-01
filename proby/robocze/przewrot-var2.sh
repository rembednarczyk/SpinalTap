S=/tmp/claude-0/s/999399459739/scratchpad; C=/home/user/SpinalTap/.claude/worktrees/przewrot/packages/engine/src/renderer/clips
v() { f=$C/$2; cp $f $S/przewrot-var-bak; sed -i "$3" $f; echo "== $1 $(cmp -s $f $S/przewrot-var-bak && echo NIEZMIENIONE)"; bash $S/przewrot-run.sh przewrot-v.txt probe | grep -v Tests; cp $S/przewrot-var-bak $f; }
v base cut-blow.ts ''
v bezswung cut-blow.ts 's/const calm = swung ? Infinity : /const calm = /'
