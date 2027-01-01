cd /home/user/SpinalTap/.claude/worktrees/ladowanie
export SEKI_COVERAGE=off VITEST_MAX_WORKERS=1
for f in 60 30; do OUTP=/tmp/claude-0/s/999399459739/scratchpad/kop/v$f.txt FULL=true FPS=$f timeout 900 node_modules/.bin/vitest run packages/engine/test/zz-kop.test.ts --testTimeout 1500000 > /tmp/claude-0/s/999399459739/scratchpad/kop/v$f.log 2>&1 & done
VITEST_MAX_WORKERS=2 timeout 900 node_modules/.bin/vitest run packages/engine/test/{roll-landing,blow-changes,blow-cut,fist-clips,fists-stance,full-motion-cuts,ground-cut,npc-blows,roll-arms,roll-blow,roll-clips,roll-cut,roll-end,stagger-again,gait-changes,full-motion,cover-turned,move-clips}.test.ts tools/code-health/test/god-measures.test.ts > /tmp/claude-0/s/999399459739/scratchpad/kop/testy2.log 2>&1
wait
python3 -I /tmp/claude-0/s/999399459739/scratchpad/kop/por.py v60.txt v30.txt > /tmp/claude-0/s/999399459739/scratchpad/kop/por2.txt
grep -aE "Tests|Files|FAIL|×|Assertion" /tmp/claude-0/s/999399459739/scratchpad/kop/testy2.log | cut -c1-220
echo "przypadków: $(wc -l < /tmp/claude-0/s/999399459739/scratchpad/kop/por2.txt)"; grep GORZEJ /tmp/claude-0/s/999399459739/scratchpad/kop/por2.txt
