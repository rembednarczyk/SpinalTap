while kill -0 24945 2>/dev/null; do sleep 3; done
cd /tmp/claude-0/s/999399459739/scratchpad/pm
/home/user/bin/seki-heavy timeout 900 node zdj.mjs p3b2/dist-r5 /tmp/claude-0/s/999399459739/scratchpad/v5-p3b2/po "weather=clear&look=full,elewacje" 13 klinA,wodA,szczytA /tmp/claude-0/s/999399459739/scratchpad/v5-p3b2/k.json > /tmp/claude-0/s/999399459739/scratchpad/v5-p3b2/run2.log 2>&1
cd /home/user/SpinalTap/.claude/worktrees/glebia
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 bash -c "(cd /tmp/claude-0/s/999399459739/scratchpad/v5-p3b2/wt; timeout 400 pnpm exec vitest run packages/engine/test/v5-sonda.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v5-p3b2/sonda.log 2>&1); pnpm mutate /tmp/claude-0/s/999399459739/scratchpad/v5-p3b2/mut1.json --no-baseline --no-lock --out /tmp/claude-0/s/999399459739/scratchpad/v5-p3b2/mo1 > /tmp/claude-0/s/999399459739/scratchpad/v5-p3b2/mut1.log 2>&1"
echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/v5-p3b2/dalej.done
