cd /home/user/SpinalTap/.claude/worktrees/ciala
# tr.sh "PAD=.. SIDE=.. SW=.." ...
i=0; fs=
for v in "$@"; do f=$SP/tr$i; rm -f $f; fs="$fs $f"; env $v OUT=$f CASES=$CASES timeout 280 pnpm exec vitest run packages/engine/test/zz-ciala-trace.test.ts >$f.log 2>&1 & i=$((i+1)); done; wait
paste -d'|' $fs
