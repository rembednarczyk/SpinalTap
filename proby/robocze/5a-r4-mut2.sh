cd /home/user/SpinalTap/.claude/worktrees/kucanie
for l in runda3:5a-r4-m3 runda2:5a-r4-m2; do pnpm mutate docs/mutacje/adr0145-5a-${l%%:*}.json --ci --out /tmp/claude-0/s/999399459739/scratchpad/${l##*:} > /tmp/claude-0/s/999399459739/scratchpad/${l##*:}.log 2>&1; done
pnpm mutate docs/mutacje/adr0145-5a.json --ci --out /tmp/claude-0/s/999399459739/scratchpad/5a-r4-m1 > /tmp/claude-0/s/999399459739/scratchpad/5a-r4-m1.log 2>&1; echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/5a-r4-mut2.ok
