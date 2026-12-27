cd /home/user/SpinalTap/.claude/worktrees/radiowoz2; T="pnpm exec vitest run packages/sim/test/police-keep-line.test.ts"; F=packages/sim/src/world/police-beside.ts; cp $F /tmp/claude-0/s/999399459739/scratchpad/rad3-beside.bak
$T 2>&1 | grep -E "×|Tests"
sed -i 's/SOON = \[0, 0.5, 1\]/SOON = [0.5, 1]/' $F; $T 2>&1 | grep -E "×|Tests"; cp /tmp/claude-0/s/999399459739/scratchpad/rad3-beside.bak $F
sed -i 's/side + turned \* half.z - aside/side - aside/' $F; $T 2>&1 | grep -E "×|Tests"; cp /tmp/claude-0/s/999399459739/scratchpad/rad3-beside.bak $F
