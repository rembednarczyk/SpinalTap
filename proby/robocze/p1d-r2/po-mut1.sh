S=/tmp/claude-0/s/999399459739/scratchpad
until grep -q "^kod" $S/p1d-r2/out/mut1.log 2>/dev/null; do sleep 2; done
kill $1 2>/dev/null
cd /home/user/SpinalTap/.claude/worktrees/farba
VITEST_MAX_WORKERS=2 node tools/dowod/src/mutate.ts --auto-progi --base origin/main --max 60 --out $S/p1d-r2/mut-auto > $S/p1d-r2/out/auto.log 2>&1; echo "kod $?" >> $S/p1d-r2/out/auto.log
