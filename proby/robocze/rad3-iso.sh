cd /home/user/SpinalTap/.claude/worktrees/radiowoz2
t () 
{ 
    pnpm exec vitest run packages/sim/test/{police-corner,police-keep-line}.test.ts 2>&1 | grep -E "×|Tests"
}
echo "== most wraca"; sed -i 's/const call = !hunt \&\& u.aside === 0;/const call = !hunt \&\& u.aside === 0 \&\& most > 2;/' packages/sim/src/systems/police-stages.ts; t; cp /tmp/claude-0/s/999399459739/scratchpad/rad3-p.cur packages/sim/src/systems/police-stages.ts
for f in 1 1.5; do echo "== podloga $f"; sed -i "s/Math.max(PASS_SPEED, still/Math.max($f, still/" packages/sim/src/world/police-driver.ts; t; cp /tmp/claude-0/s/999399459739/scratchpad/rad3-d.cur packages/sim/src/world/police-driver.ts; done
