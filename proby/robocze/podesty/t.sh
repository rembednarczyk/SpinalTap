cd /home/user/SpinalTap/.claude/worktrees/podesty
V="pnpm exec vitest run packages/engine/test/steps-norm.test.ts"
export VITEST_MAX_WORKERS=2
$V 2>&1 | grep -v "✓" | tail -30
F=packages/engine/src/renderer/mapcity/steps-flight.ts; cp $F /tmp/claude-0/s/999399459739/scratchpad/podesty/sf.bak
for s in 's/(fills ? evenly(osm,/(fills ? evenly(0,/' 's/split ?? evenly(osm,/split ?? evenly(0,/'; do sed -i "$s" $F; git diff --stat -- $F; $V 2>&1 | grep -E "×|Tests"; cp /tmp/claude-0/s/999399459739/scratchpad/podesty/sf.bak $F; done
git status --short
