S=/tmp/claude-0/s/999399459739/scratchpad
for v in wt base; do cd $S/v2-pas-$v
 V_OUT=$S/v2-pas-jazda-$v.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/sim/test/v2-pas-jazda.test.ts > $S/v2-pas-jazda-$v.log 2>&1
 V_OUT=$S/v2-pas-ruch-$v.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/sim/test/v2-pas-ruch.test.ts > $S/v2-pas-ruch-$v.log 2>&1
 V_OUT=$S/v-pas-dump-$v.json /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/sim/test/v-pas-dump.test.ts > $S/v2-pas-dump-$v.log 2>&1
done; echo KONIEC
