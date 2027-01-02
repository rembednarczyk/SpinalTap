export VITEST_MAX_WORKERS=2
while kill -0 19146 2>/dev/null; do sleep 2; done
cd /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-wt
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-lampiony-swiatla.txt /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/v-swiatla.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-swiatla.log 2>&1
echo swiatla >> /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-dowod.done
cd /tmp/claude-0/s/999399459739/scratchpad
/home/user/bin/seki-heavy timeout 900 node v-lampiony-zdj.mjs pm/kucanie/dist-po v-lampiony-przed "weather=rain&look=full,elewacje&crowd=off&traffic=off" 22 ry22,ry50,kr22,bok22,dep60,sciana > v-lampiony-zdj-przed.log 2>&1
echo zdj-przed >> /tmp/claude-0/s/999399459739/scratchpad/v-lampiony-dowod.done
