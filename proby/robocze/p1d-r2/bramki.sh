S=/tmp/claude-0/s/999399459739/scratchpad/p1d-r2
until grep -q "werdykt\|^dowód" $S/out/dowod.log || ! ps -eo args | grep -q "[d]owod.ts packages/engine/test/paint-pass"; do sleep 3; done
cd /home/user/SpinalTap/.claude/worktrees/farba
VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 timeout 7000 pnpm gates --keep-dist > $S/out/gates.log 2>&1; echo "kod $?" >> $S/out/gates.log
