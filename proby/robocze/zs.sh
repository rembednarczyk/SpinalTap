S=/tmp/claude-0/s/999399459739/scratchpad; W=/home/user/SpinalTap/.claude/worktrees
for w in "$@"; do ( cp $S/zs.test.ts $W/$w/packages/engine/test/zs-sonda.test.ts; cd $W/$w; VITEST_MAX_WORKERS=1 SEKI_COVERAGE=off timeout 90 node_modules/.bin/vitest run packages/engine/test/zs-sonda.test.ts > $S/zs-$w.log 2>&1; unlink packages/engine/test/zs-sonda.test.ts ) & done; wait
for w in "$@"; do echo "== $w"; grep -a "^v \|TypeError" $S/zs-$w.log | head -8; done
