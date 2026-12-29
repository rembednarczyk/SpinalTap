cd /tmp/claude-0/s/999399459739/scratchpad/pm/patronka/..
for d in po przed; do /home/user/bin/seki-heavy timeout 900 node zdj.mjs patronka/dist-$d patronka/f/full-$d "weather=rain&look=full&crowd=off&traffic=off" 22 m10 patronka/kadry.json; done
cd /home/user/SpinalTap/.claude/worktrees/patronka/packages/engine
/home/user/bin/seki-heavy timeout 800 pnpm exec tsc --noEmit -p . ; echo "tsc $?"
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run facade2077 wall lantern city-look toon dusk paint 2>&1 | grep -vE '^ *(✓|·)' | tail -30
echo KONIEC
