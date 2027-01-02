export VITEST_MAX_WORKERS=2
while kill -0 6817 2>/dev/null; do sleep 2; done
cd /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-wt
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-lampiony-kable.txt /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/v-kable.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-kable.log 2>&1
echo kable >> /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-dowod.done
cd /tmp/claude-0/s/999399459739/scratchpad
/home/user/bin/seki-heavy timeout 900 node v-lampiony-zdj.mjs pm/lampiony/dist-po v-lampiony-po "weather=rain&look=full,elewacje&crowd=off&traffic=off" 22 ry22,ry50,kr22,bok22,dep60,sciana > v-lampiony-zdj-po.log 2>&1
echo zdj-po >> /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-dowod.done
cd /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-wt
/home/user/bin/seki-heavy timeout 900 pnpm mutate /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-mut > /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-mut.log 2>&1
echo mut >> /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-dowod.done
