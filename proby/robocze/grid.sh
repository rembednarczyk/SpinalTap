cd /home/user/SpinalTap/.claude/worktrees/ciala
# grid.sh name CASTS [env...]  one process per cast
n=$1; casts=$2; shift 2; rm -f $SP/g-$n-*
for c in $casts; do env "$@" OUT=$SP/g-$n-$c CASTS=$c timeout 3000 pnpm exec vitest run packages/engine/test/zz-ciala-hands.test.ts >$SP/g-$n-$c.log 2>&1 & done; wait; cat $SP/g-$n-*[a-z] | grep -v log
